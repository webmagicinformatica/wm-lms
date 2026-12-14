# Lab: Build a kind cluster and enforce Pod Security restricted

**Goal**

You build a small Kubernetes cluster inside a Codespace, find your signed image and its signer, and turn on **Pod Security Admission** for the `app` namespace, so only pods that meet the **restricted** profile can run. A bare pod with no security settings is refused.

**Where and cost**

- Environment: a GitHub Codespace on your public fork of the course sample app, running a kind cluster. kind runs Kubernetes nodes as Docker containers.
- Time: about 14 minutes.
- Cost: nothing, if you stay within the free monthly Codespaces usage for personal accounts. Check the current quota on the GitHub Codespaces billing page. A 2-core machine is enough. A running Codespace keeps using your quota, so stop it when you finish. No cloud account is needed.

**Before you start**

- Finish the **SBOM, signature and provenance** labs first. You need the image they pushed to GitHub Container Registry (GHCR), signed keylessly by your build workflow on the `main` branch.
- Your fork may already contain the lab files (a kind config, a deployment and a Kyverno policy). These labs create their own copies in a `lab-k8s/` folder, so your output matches the text. If your fork's lab README pins tool versions, use those versions where the steps mention them.

## Open a Codespace and create the cluster

1. On GitHub, open your fork of the sample app.
2. Select the green **Code** button, then the **Codespaces** tab, then **Create codespace on main**.
   To choose a machine size, select **...** (next to the plus sign), then **New with options...**, then **Machine type: 2-core**, then **Create codespace**.
3. Wait for the editor to load. If no terminal is open, open one with **Terminal > New Terminal**.
4. Check that Docker, kubectl and Helm are available:

   ```bash
   docker info --format '{{.ServerVersion}}'
   kubectl version --client
   helm version
   kind version
   ```

   Each command should print a version. If `docker info` fails, your Codespace has no Docker. Open the fork's `.devcontainer/devcontainer.json`, check that it includes the Docker-in-Docker feature, and rebuild the container (**Command Palette > Codespaces: Rebuild Container**).

   If `kind` is missing, install it. Use the version your lab README pins in place of `latest` if it gives one:

   ```bash
   go install sigs.k8s.io/kind@latest
   export PATH="$PATH:$(go env GOPATH)/bin"
   kind version
   ```

   If `helm` is missing, install it with the official script:

   ```bash
   curl -fsSL https://raw.githubusercontent.com/helm/helm/main/scripts/get-helm-3 | bash
   helm version
   ```

5. Create the kind config and the cluster. Leave the cluster name as the default (`kind`) so that the clean-up command works as written.

   ```bash
   mkdir -p lab-k8s
   cat > lab-k8s/kind-config.yaml <<'EOF'
   kind: Cluster
   apiVersion: kind.x-k8s.io/v1alpha4
   nodes:
     - role: control-plane
   EOF

   kind create cluster --config lab-k8s/kind-config.yaml --wait 120s
   kubectl get nodes
   ```

   You should see `Creating cluster "kind" ...` followed by several steps with ticks, then `Set kubectl context to "kind-kind"`. `kubectl get nodes` lists one node, `kind-control-plane`, with status `Ready`.

## Find your signed image and its signer

Kyverno needs two values: the exact image to trust, and the identity that signed it.

6. Find the image name and digest in the GitHub UI:
   - Select your profile picture (top right), then **Your profile**, then the **Packages** tab.
   - Open the package your build workflow pushed. Its name usually matches your repository.
   - Copy the image name from the `docker pull` command shown on the page, for example `ghcr.io/my-org/octo-app`. Leave out the tag.
   - Open the most recent version that your signing workflow pushed, and copy its digest. The digest starts with `sha256:`.
7. Make the package public, so the kind node and Kyverno can read the image and its signature without a token:
   - On the package page, select **Package settings** at the bottom of the right-hand sidebar.
   - In **Danger Zone**, select **Change visibility**, then **Public**. Type the package name to confirm, then select the confirm button.

   Note: GitHub does not let you make a public package private again. This is a lab image from a public repository, so that is acceptable here. Never do this for an image that holds anything private.

8. Find the signing workflow's file name. In your fork, open the **Code** tab, then the `.github/workflows` folder. Note the name of the workflow that runs `cosign sign`, for example `build.yml`. You can also list the folder in the terminal:

   ```bash
   ls .github/workflows
   echo "$GITHUB_REPOSITORY"
   ```

   The second command prints your repository as `owner/repo`, exactly as GitHub shows it.

9. Save the values in a small file so that every later command can use them. Create the file:

   ```bash
   cat > lab-k8s/env.sh <<'EOF'
   # Your repository exactly as GitHub shows it (owner/repo)
   export REPO_FULL="my-org/octo-app"
   # File name of the workflow that signed your image
   export WORKFLOW_FILE="build.yml"
   # Image name from your package page, without tag or digest
   export IMAGE_NAME="ghcr.io/my-org/octo-app"
   # Digest of the signed version
   export IMAGE_DIGEST="sha256:replace-with-your-digest"

   export IMAGE="${IMAGE_NAME}@${IMAGE_DIGEST}"
   export SIGNER="https://github.com/${REPO_FULL}/.github/workflows/${WORKFLOW_FILE}@refs/heads/main"
   EOF
   code lab-k8s/env.sh
   ```

   In the editor, replace the four example values with your own, then save the file. Load the values and check them:

   ```bash
   source lab-k8s/env.sh
   echo "$IMAGE"
   echo "$SIGNER"
   ```

   You should see your image with its digest, and a URL that ends in `.github/workflows/<your file>@refs/heads/main`. If your signing workflow ran on a different branch or on a tag, change `refs/heads/main` to match.

   If you open a new terminal later, run `source lab-k8s/env.sh` again.

10. Optional: if `cosign` is still installed from the supply chain lab, confirm that the signer value is right before Kyverno relies on it:

    ```bash
    cosign verify "$IMAGE" \
      --certificate-identity "$SIGNER" \
      --certificate-oidc-issuer https://token.actions.githubusercontent.com > /dev/null \
      && echo "signer OK"
    ```

    You should see cosign's list of checks that were performed, then `signer OK`. If verification fails, fix `env.sh` now, because Kyverno performs the same check.

## Turn on Pod Security for the app namespace

11. Create the `app` namespace and label it. The `enforce` label rejects pods that break the restricted profile. The `warn` label also shows warnings when you apply a Deployment, which makes problems visible straight away.

    ```bash
    kubectl create namespace app
    kubectl label namespace app \
      pod-security.kubernetes.io/enforce=restricted \
      pod-security.kubernetes.io/warn=restricted
    kubectl get namespace app --show-labels
    ```

    The labels column shows both `pod-security.kubernetes.io/enforce=restricted` and `pod-security.kubernetes.io/warn=restricted`.

12. Prove the label works with a bare pod:

    ```bash
    kubectl -n app run pss-test --image="$IMAGE" --restart=Never
    ```

    You should see `Error from server (Forbidden): pods "pss-test" is forbidden: violates PodSecurity "restricted:latest": ...`. The message lists every missing setting.

**Check your work**

You are done when all of these are true:

- `kubectl get nodes` lists `kind-control-plane` as `Ready`.
- `echo "$IMAGE"` and `echo "$SIGNER"` print your image digest and your signing workflow's URL.
- `kubectl get namespace app --show-labels` shows `pod-security.kubernetes.io/enforce=restricted`, and the `pss-test` pod was refused.

**Clean up**

Keep the Codespace, the kind cluster and the `lab-k8s/` folder: the next lab uses them. It is best to do the next lab soon. If you stop the Codespace in between, check `kubectl get nodes` when you come back; if the node is not `Ready`, run `kind delete cluster` and repeat the cluster and namespace steps from **Lab: Build a kind cluster and enforce Pod Security restricted**.
