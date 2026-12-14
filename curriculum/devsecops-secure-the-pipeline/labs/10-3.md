# Lab: Limit a deployer service account with RBAC

**Goal**

You create a **deployer service account** for your deploy pipeline that can change workloads in `app` and nothing else, and prove it with `kubectl auth can-i`. Then you check all three cluster controls together and remove the cluster.

**Where and cost**

- Environment: a GitHub Codespace on your public fork of the course sample app, running a kind cluster. kind runs Kubernetes nodes as Docker containers.
- Time: about 10 minutes.
- Cost: nothing, if you stay within the free monthly Codespaces usage for personal accounts. Check the current quota on the GitHub Codespaces billing page. A 2-core machine is enough. A running Codespace keeps using your quota, so stop it when you finish. No cloud account is needed.

**Before you start**

Continue in your Codespace from **Lab: Admit only signed, restricted workloads with Kyverno**. Load your saved values in the terminal:

```bash
source lab-k8s/env.sh
kubectl get nodes
```

The node `kind-control-plane` shows `Ready`.

## A least-privilege deployer

1. Create a service account for your deploy pipeline. Give it a Role that can manage Deployments and Services in `app` and read pods there. It gets no Secrets, no other namespaces and no cluster-wide rights.

    ```bash
    cat > lab-k8s/deployer-rbac.yaml <<'EOF'
    apiVersion: v1
    kind: ServiceAccount
    metadata:
      name: deployer
      namespace: app
    ---
    apiVersion: rbac.authorization.k8s.io/v1
    kind: Role
    metadata:
      name: deployer
      namespace: app
    rules:
      - apiGroups: ["apps"]
        resources: ["deployments"]
        verbs: ["get", "list", "watch", "create", "update", "patch"]
      - apiGroups: [""]
        resources: ["services"]
        verbs: ["get", "list", "watch", "create", "update", "patch"]
      - apiGroups: [""]
        resources: ["pods"]
        verbs: ["get", "list", "watch"]
    ---
    apiVersion: rbac.authorization.k8s.io/v1
    kind: RoleBinding
    metadata:
      name: deployer
      namespace: app
    subjects:
      - kind: ServiceAccount
        name: deployer
        namespace: app
    roleRef:
      apiGroup: rbac.authorization.k8s.io
      kind: Role
      name: deployer
    EOF

    kubectl apply -f lab-k8s/deployer-rbac.yaml
    ```

    You should see three lines ending in `created`.

2. Test the access with `kubectl auth can-i`. The `--as` flag asks the API server to check the request as if the service account made it.

    ```bash
    SA=system:serviceaccount:app:deployer
    kubectl auth can-i create deployments -n app --as=$SA
    kubectl auth can-i patch services -n app --as=$SA
    kubectl auth can-i create deployments -n default --as=$SA
    kubectl auth can-i get pods -n kube-system --as=$SA
    kubectl auth can-i get secrets -n app --as=$SA
    kubectl auth can-i create clusterroles --as=$SA
    ```

    The first two print `yes`. The last four print `no`.

    To see everything the account may do in `app`, run:

    ```bash
    kubectl auth can-i --list -n app --as=$SA
    ```

**Check your work**

You are done when all three of these hold:

1. **The signed image runs in the restricted namespace.**

   ```bash
   kubectl get namespace app --show-labels
   kubectl -n app get pods -l app=octo-app
   ```

   The namespace has `pod-security.kubernetes.io/enforce=restricted`, and the `octo-app` pod is `Running` with your GHCR image.

2. **The unsigned image is rejected by Kyverno.** Run the `unsigned-test` command from the previous lab again. It is still denied by the `verify-image-signature` policy.

3. **The deployer cannot touch other namespaces.**

   ```bash
   kubectl auth can-i create deployments -n default --as=system:serviceaccount:app:deployer
   kubectl auth can-i get pods -n kube-system --as=system:serviceaccount:app:deployer
   ```

   Both print `no`, and the same check for `-n app` prints `yes`.

**Clean up**

1. Delete the kind cluster. This also removes Kyverno, the policy, the deployments and the service account.

   ```bash
   kind delete cluster
   kubectl config get-contexts
   ```

   You should see `Deleting cluster "kind" ...`, and the `kind-kind` context is no longer listed.

2. Remove the lab working folder unless you want to keep it. It holds no secrets.

   ```bash
   rm -rf lab-k8s
   ```

3. Stop the Codespace:
   - From inside the Codespace: **Command Palette > Codespaces: Stop Current Codespace**.
   - Or go to `https://github.com/codespaces`, select **...** next to your codespace, then **Stop codespace**.

   If you have no more labs to do in it, choose **Delete** on the same page instead. This also frees its storage.

4. This lab created no tokens or cloud resources. Your GHCR package stays public; keep it, because the capstone lab deploys the same signed image.
