# Lab: Admit only signed, restricted workloads with Kyverno

**Goal**

You apply a deployment with no security settings and read how Pod Security blocks its pods, then fix the manifest to meet the restricted profile. Next you install **Kyverno** with a policy that admits only images signed by *your* build workflow, and watch your signed image run while an unsigned one is rejected.

**Where and cost**

- Environment: a GitHub Codespace on your public fork of the course sample app, running a kind cluster. kind runs Kubernetes nodes as Docker containers.
- Time: about 15 minutes.
- Cost: nothing, if you stay within the free monthly Codespaces usage for personal accounts. Check the current quota on the GitHub Codespaces billing page. A 2-core machine is enough. A running Codespace keeps using your quota, so stop it when you finish. No cloud account is needed.

**Before you start**

Continue in your Codespace from **Lab: Build a kind cluster and enforce Pod Security restricted**. Load your saved values in the terminal:

```bash
source lab-k8s/env.sh
kubectl get nodes
```

The node `kind-control-plane` shows `Ready`.

## Hit the restricted profile, then fix the manifest

1. Create a copy of the original deployment. Like the sample app's manifest, it has no security settings:

    ```bash
    cat > lab-k8s/deployment-original.yaml <<EOF
    apiVersion: apps/v1
    kind: Deployment
    metadata:
      name: octo-app
      namespace: app
      labels:
        app: octo-app
    spec:
      replicas: 1
      selector:
        matchLabels:
          app: octo-app
      template:
        metadata:
          labels:
            app: octo-app
        spec:
          containers:
            - name: api
              image: ${IMAGE}
    EOF

    kubectl apply -f lab-k8s/deployment-original.yaml
    ```

    Kubernetes accepts the Deployment object, but prints a `Warning: would violate PodSecurity "restricted:latest"` line. It names four problems:

    - `allowPrivilegeEscalation != false`
    - `unrestricted capabilities`
    - `runAsNonRoot != true`
    - `seccompProfile`

2. Read the real rejection. Pod Security Admission blocks the pods that the Deployment tries to create, not the Deployment itself:

    ```bash
    kubectl -n app get deployment octo-app
    kubectl -n app get events --field-selector reason=FailedCreate
    ```

    The Deployment shows `READY 0/1`. The events show `Error creating: pods "octo-app-..." is forbidden: violates PodSecurity "restricted:latest": ...` from the ReplicaSet.

3. Write the fixed manifest. It adds exactly what the restricted profile requires:

    - non-root
    - no privilege escalation
    - all capabilities dropped
    - the `RuntimeDefault` seccomp profile

    The user ID `65532` is the non-root user in distroless images. Setting it as a number lets the kubelet confirm that the container is non-root.

    ```bash
    cat > lab-k8s/deployment.yaml <<EOF
    apiVersion: apps/v1
    kind: Deployment
    metadata:
      name: octo-app
      namespace: app
      labels:
        app: octo-app
    spec:
      replicas: 1
      selector:
        matchLabels:
          app: octo-app
      template:
        metadata:
          labels:
            app: octo-app
        spec:
          automountServiceAccountToken: false
          securityContext:
            runAsNonRoot: true
            runAsUser: 65532
            runAsGroup: 65532
            seccompProfile:
              type: RuntimeDefault
          containers:
            - name: api
              image: ${IMAGE}
              securityContext:
                allowPrivilegeEscalation: false
                capabilities:
                  drop:
                    - ALL
    EOF

    diff lab-k8s/deployment-original.yaml lab-k8s/deployment.yaml
    kubectl apply -f lab-k8s/deployment.yaml
    kubectl -n app rollout status deployment/octo-app --timeout=120s
    kubectl -n app get pods -l app=octo-app
    ```

    `diff` shows only the added security lines. The apply prints no Pod Security warning. The rollout ends with `deployment "octo-app" successfully rolled out`, and the pod shows `Running`.

    If the pod shows `CrashLoopBackOff`, run `kubectl -n app logs deploy/octo-app` to read the app's own error.

4. Bring the fix into your fork. Open the sample app's deployment manifest in the fork's Kubernetes folder. Add the same `securityContext` blocks and `automountServiceAccountToken: false`, and keep its existing image line. Then commit and push from the **Source Control** view (the branch icon in the left bar):

    - **Message:** `Meet Pod Security restricted profile`
    - Then **Commit**, then **Sync Changes**.

## Install Kyverno and the image verification policy

5. Install Kyverno with Helm. If your lab README pins a chart version, add `--version <that version>` to the install command.

    ```bash
    helm repo add kyverno https://kyverno.github.io/kyverno/
    helm repo update
    helm install kyverno kyverno/kyverno --namespace kyverno --create-namespace
    kubectl wait --for=condition=Ready pods --all -n kyverno --timeout=300s
    ```

    Helm prints `STATUS: deployed`. After a minute or two, `kubectl wait` reports each Kyverno pod as `condition met`.

6. Create the policy, filled in with your signer identity. It covers every image in the `app` namespace (`"*"`), so an image from anywhere else is also rejected unless your workflow signed it.

    ```bash
    cat > lab-k8s/verify-image-policy.yaml <<EOF
    apiVersion: kyverno.io/v1
    kind: ClusterPolicy
    metadata:
      name: verify-image-signature
    spec:
      background: false
      webhookTimeoutSeconds: 30
      rules:
        - name: signed-by-our-build-workflow
          match:
            any:
              - resources:
                  kinds:
                    - Pod
                  namespaces:
                    - app
          verifyImages:
            - imageReferences:
                - "*"
              failureAction: Enforce
              mutateDigest: true
              verifyDigest: true
              required: true
              attestors:
                - entries:
                    - keyless:
                        subject: "${SIGNER}"
                        issuer: "https://token.actions.githubusercontent.com"
                        rekor:
                          url: "https://rekor.sigstore.dev"
    EOF

    grep -n "subject:" lab-k8s/verify-image-policy.yaml
    kubectl apply -f lab-k8s/verify-image-policy.yaml
    kubectl get clusterpolicy verify-image-signature
    ```

    `grep` shows your real workflow URL, not a placeholder. After a few seconds, the `READY` column shows `True`. Run the last command again if it is not ready yet.

    Kyverno also creates matching rules for Deployments and other pod controllers. This is why a bad Deployment is rejected as soon as you apply it.

    If `kubectl apply` reports an unknown field such as `failureAction`, your Kyverno version does not match this file. Use the policy file in your fork, which matches the version the lab pins. Kyverno's policy formats change between releases. Newer releases also offer dedicated image validation policy kinds, so check the Kyverno documentation for your version.

## Admit the signed image, reject an unsigned one

7. Deploy your signed image again, so that it passes through Kyverno:

    ```bash
    kubectl -n app delete deployment octo-app
    kubectl apply -f lab-k8s/deployment.yaml
    kubectl -n app rollout status deployment/octo-app --timeout=120s
    kubectl -n app get pods -l app=octo-app
    ```

    The apply can take a few seconds while Kyverno checks the signature with the registry and the public Rekor log. Then it prints `deployment.apps/octo-app created`, the rollout succeeds, and the pod is `Running`.

8. Try an image your workflow did not sign. Use a public image:

    ```bash
    kubectl -n app create deployment unsigned-test --image=docker.io/library/nginx:stable
    ```

    The command fails with `Error from server` and a message that Kyverno's admission webhook denied the request. The message names the policy `verify-image-signature` and the rule `signed-by-our-build-workflow`, and says that the image could not be verified because no matching signature was found. You may also see Pod Security warnings. The Kyverno denial is the line that matters.

    Look-alike option: your package may still have a version pushed before you added the signing step, or a look-alike tag from the supply chain lab. If so, copy that version's digest from the package page and try it instead. The result is the same denial:

    ```bash
    kubectl -n app create deployment lookalike-test --image="${IMAGE_NAME}@sha256:paste-the-unsigned-digest"
    ```

9. Confirm that nothing unsigned got in:

    ```bash
    kubectl -n app get deployments
    ```

    Only `octo-app` is listed.

**Check your work**

You are done when all of these are true:

- The `octo-app` pod is `Running` in the `app` namespace with your GHCR image, and the apply printed no Pod Security warning.
- `kubectl get clusterpolicy verify-image-signature` shows `READY` as `True`.
- Creating `unsigned-test` is denied by the `verify-image-signature` policy, and `kubectl -n app get deployments` lists only `octo-app`.

**Clean up**

Keep the Codespace, the kind cluster and the `lab-k8s/` folder: the next lab uses them. It is best to do the next lab soon. If you stop the Codespace in between, check `kubectl get nodes` when you come back; if the node is not `Ready`, run `kind delete cluster` and repeat the cluster and namespace steps from **Lab: Build a kind cluster and enforce Pod Security restricted**, then the steps of this lab.
