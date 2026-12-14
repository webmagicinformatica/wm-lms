# RBAC least privilege for people, pipelines and service accounts

Your deploy pipeline needs to update one application in one namespace. Yet many pipelines connect with a kubeconfig that could delete every namespace in the cluster. If that pipeline is ever compromised, the attacker gets the same power. This includes any action or script the pipeline runs.

Least privilege means each identity gets only the actions it needs, only where it needs them, and only for as long as it needs them. In Kubernetes, you set this up with RBAC.

## How Kubernetes RBAC works

The Kubernetes API server checks every request with role-based access control (RBAC). A request has four parts:

- a subject: who is asking
- a verb: the action, such as `get`, `list`, `create`, `patch` or `delete`
- a resource: such as `deployments` or `secrets`
- usually a namespace

RBAC uses four objects:

| Object | Scope | What it does |
|---|---|---|
| Role | One namespace | Lists rules: API groups, resources and verbs |
| ClusterRole | Whole cluster | Same kind of rules, but can cover cluster-wide resources (such as nodes) or be reused in many namespaces |
| RoleBinding | One namespace | Grants a Role or a ClusterRole to subjects, inside its own namespace only |
| ClusterRoleBinding | Whole cluster | Grants a ClusterRole to subjects in every namespace |

Points to remember:

- A role on its own grants nothing. A subject gets its rules only through a binding.
- A RoleBinding can point to a ClusterRole. It still grants only inside the RoleBinding's own namespace. This lets you reuse one set of rules in many namespaces.
- Rules only add up. There are no deny rules, so anything you don't grant is refused.
- Subjects are users, groups or service accounts. A service account is an identity for software, not for a person.

## Least privilege for each kind of subject

**People.** Bind groups from your identity provider, not individual users. Access then follows team membership. Kubernetes ships user-facing ClusterRoles called `view`, `edit`, `admin` and `cluster-admin`. Grant them with a RoleBinding in a namespace. `view` can read most objects but not secrets. `edit` can change most objects, and it can also read and write secrets, so give it with care.

**Pipelines.** Create one service account for each pipeline and each target namespace. Give it a Role that lists only the resources and verbs the deploy uses. A deploy that applies manifests usually needs `get`, `list`, `watch`, `create`, `update` and `patch` on a few resource types. It rarely needs `delete`, and it almost never needs `secrets`.

**Workloads.** Run each application with its own service account, not the namespace's `default` one. Some pods never call the Kubernetes API. For those, set `automountServiceAccountToken: false` so that no token is placed in the container.

## Short-lived tokens

Older clusters stored long-lived service account tokens in Secrets. A leaked token kept working until someone deleted the Secret. Current Kubernetes versions no longer create these tokens automatically. Instead, pods receive a projected token that expires and is refreshed for them.

When a pipeline needs a token, request one with an expiry:

```bash
kubectl create token deployer -n app --duration=10m
```

The command prints the token. It does not store the token in the cluster. The API server can limit the lifetime it actually issues, so check the expiry rather than assuming it.

On managed clusters, the cloud provider's identity integration can map a pipeline's OIDC identity to a Kubernetes user or group. You then bind that user or group with a RoleBinding, and no cluster token is stored anywhere. Check your provider's documentation for the current setup.

## Worked example: a deployer for one namespace

This file creates a `deployer` service account in the `app` namespace. The account can manage deployments, services and config maps in that namespace, and nothing else.

```yaml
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
  resources: ["services", "configmaps"]
  verbs: ["get", "list", "watch", "create", "update", "patch"]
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
  kind: Role
  name: deployer
  apiGroup: rbac.authorization.k8s.io
```

This Role has no `delete` verb and no access to secrets. Because it is a Role and not a ClusterRole, it grants nothing in any other namespace.

Now prove the limits with `kubectl auth can-i`. The `--as` flag asks the question on behalf of another subject. It works because your own admin account is allowed to impersonate.

```bash
kubectl auth can-i create deployments -n app --as=system:serviceaccount:app:deployer
kubectl auth can-i get secrets -n app --as=system:serviceaccount:app:deployer
kubectl auth can-i create deployments -n default --as=system:serviceaccount:app:deployer
kubectl auth can-i --list -n app --as=system:serviceaccount:app:deployer
```

What each command prints:

- The first prints `yes`.
- The second and third print `no`.
- The last prints a table of every resource and verb the account has in `app`.

Keep checks like these in a script. Run them after every RBAC change, including the checks that must say `no`.

## Try it

You need a test cluster where you are an administrator. A local kind cluster works and costs nothing.

1. Create a cluster: `kind create cluster --name rbac-lab`.
2. Create the namespace: `kubectl create namespace app`.
3. Save the worked example as `deployer-rbac.yaml` and run `kubectl apply -f deployer-rbac.yaml`. You should see three objects created.
4. Run the three `kubectl auth can-i` checks above. Confirm one `yes` and two `no` answers.
5. Run the `--list` check and read which verbs the account has.
6. Run `kubectl create token deployer -n app --duration=10m`. It prints a long token. Don't paste it anywhere.
7. Clean up: `kind delete cluster --name rbac-lab`. On a shared cluster, run `kubectl delete namespace app` instead, which removes the service account, Role and RoleBinding with it.

## Common mistakes

- Binding `cluster-admin` to a pipeline just to make it work.
- Using `"*"` in verbs or resources. A wildcard also matches resource types added to the cluster later, such as custom resources.
- Using a ClusterRoleBinding where a RoleBinding in the target namespace would do.
- Forgetting that the right to create workloads in a namespace is powerful. It lets you run a pod as any service account in that namespace and mount any secret there. Keep powerful service accounts and secrets out of the namespaces that pipelines deploy to.
- Granting the `bind`, `escalate` or `impersonate` verbs. These let a subject give itself more rights.
- Storing a long-lived cluster token as a CI secret instead of using short-lived tokens.

## Key terms

- **RBAC**: role-based access control, the system that decides whether each API request is allowed.
- **Role / ClusterRole**: a list of allowed verbs on resources, for one namespace or for the whole cluster.
- **RoleBinding / ClusterRoleBinding**: grants a role to subjects, in one namespace or across the cluster.
- **Service account**: a Kubernetes identity for software, such as a pipeline or a pod.
- **`kubectl auth can-i`**: asks the API server whether a subject may perform an action.
- **Projected token**: a short-lived, automatically refreshed service account token mounted into a pod.
