# Pod Security Standards and Pod Security Admission

A teammate needs to debug a network problem, so they deploy a pod with `privileged: true`. It works. It also means that container can now reach almost everything on its node: devices, kernel features and other containers' files. Kubernetes has a built-in way to stop that pod before it starts. It does not need an extra install, and you can turn it on one namespace at a time.

## What it is and why it matters

There are two parts with similar names:

- **Pod Security Standards** are three profiles, written by the Kubernetes project, that describe how much a pod may do on its node.
- **Pod Security Admission** is the built-in admission controller that checks pods against those profiles. An admission controller is a check the API server runs on each request before it stores the object. Pod Security Admission is enabled by default in current Kubernetes versions. It replaced the older PodSecurityPolicy feature, which has been removed.

This matters because a pod's security settings decide how much damage a compromised container can do. A privileged container, or one that shares the host's network, is only a small step from the whole node.

## The three profiles

| Profile | What it allows | Typical use |
|---|---|---|
| **Privileged** | Everything. No restrictions. | Trusted system workloads such as networking or storage agents |
| **Baseline** | Blocks known privilege escalations: no privileged containers, no host network, process or IPC namespaces, no `hostPath` volumes, limited capabilities | A safe minimum for most workloads |
| **Restricted** | Baseline plus current hardening practice | Ordinary application pods |

Each level includes the rules of the level below it. Anything that passes restricted also passes baseline.

## How the namespace labels work

You turn on Pod Security Admission with labels on a namespace:

```yaml
pod-security.kubernetes.io/<mode>: <level>
pod-security.kubernetes.io/<mode>-version: <version>
```

The level is `privileged`, `baseline` or `restricted`. The optional version label is `latest` or a specific Kubernetes minor version. Pinning it keeps the rules stable when you upgrade the cluster.

| Mode | What happens to a pod that breaks the profile |
|---|---|
| `enforce` | The pod is rejected |
| `audit` | The pod is allowed, and the violation is recorded in the cluster's audit log |
| `warn` | The pod is allowed, and the user sees a warning |

Points to remember:

- You can set all three modes on one namespace, each with a different level.
- Adding a label never removes pods that are already running. Only new pods are checked.
- `enforce` checks **pods**, not workload resources. A Deployment that breaks the rules is still created, but the pods its ReplicaSet tries to create are rejected. `warn` and `audit` also check the pod template in workload resources, so you see the problem earlier.
- Cluster-wide defaults and exemptions (for example for certain namespaces or users) are set in the admission configuration file. Check the current Kubernetes documentation for the format.

## What restricted requires

On top of everything baseline forbids, restricted expects:

- **Run as non-root**: `runAsNonRoot: true`, and no user ID of 0.
- **No privilege escalation**: `allowPrivilegeEscalation: false`, so a process cannot gain more rights than its parent.
- **Dropped capabilities**: `capabilities.drop: ["ALL"]`. Capabilities are small slices of root power. Only `NET_BIND_SERVICE`, which allows binding low network ports, may be added back.
- **A seccomp profile**: `seccompProfile.type` set to `RuntimeDefault` or `Localhost`. Seccomp filters which system calls a container may make.
- **Limited volume types**: for example `configMap`, `secret`, `emptyDir`, `persistentVolumeClaim` and `projected`. See the official Pod Security Standards page for the full list.

## Worked example

Label a namespace to enforce restricted:

```bash
kubectl create namespace demo
kubectl label namespace demo pod-security.kubernetes.io/enforce=restricted
```

Now try the debug pod, saved as `debug-pod.yaml`:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: debug
spec:
  containers:
  - name: debug
    image: busybox:1.36
    command: ["sleep", "3600"]
    securityContext:
      privileged: true
```

```bash
kubectl apply -n demo -f debug-pod.yaml
```

The API server returns `Error from server (Forbidden)`. The message says the pod `violates PodSecurity "restricted:latest"` and lists each rule it breaks: `privileged`, `allowPrivilegeEscalation != false`, `unrestricted capabilities`, `runAsNonRoot != true` and `seccompProfile`. Treat that list as your to-do list.

The fixed pod, saved as `app-pod.yaml`:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: app
spec:
  containers:
  - name: app
    image: busybox:1.36
    command: ["sleep", "3600"]
    securityContext:
      runAsNonRoot: true
      runAsUser: 1000
      allowPrivilegeEscalation: false
      capabilities:
        drop: ["ALL"]
      seccompProfile:
        type: RuntimeDefault
```

`runAsUser: 1000` is there because this image runs as root by default. Without a non-zero user, admission would pass but the container would fail to start.

## Rolling out safely

Turning on `enforce` for a busy namespace in one step can stop new pods from starting. A safer order:

1. Set `warn` and `audit` to `restricted`, and keep `enforce` at `baseline` or unset.
2. Read the warnings developers see and the audit log entries.
3. Test the running pods with a server-side dry run. It changes nothing and prints a warning for each existing pod that would break the new level:

```bash
kubectl label --dry-run=server --overwrite namespace demo pod-security.kubernetes.io/enforce=restricted
```

4. Fix the manifests.
5. Raise `enforce` to `restricted`, and pin `enforce-version` if you want upgrades to stay predictable.

## Try it

You need Docker and kind, for example in a Codespace.

1. Create a cluster: `kind create cluster --name pss-demo`.
2. Run the two `kubectl` commands from the worked example to create and label the `demo` namespace.
3. Save `debug-pod.yaml` and apply it to `demo`. Read the Forbidden message and match each item to a setting.
4. Save `app-pod.yaml` and apply it with `kubectl apply -n demo -f app-pod.yaml`. Run `kubectl get pods -n demo` and check that `app` is `Running`.
5. Create a second namespace, `kubectl create namespace trial`, label it with `pod-security.kubernetes.io/warn=restricted`, and apply `debug-pod.yaml` there. The pod is created and you see a warning instead.
6. Clean up: `kind delete cluster --name pss-demo`.

## Common mistakes

- Setting `enforce=restricted` on a busy namespace without first using `warn`, `audit` or a server-side dry run.
- Expecting a rejected Deployment. The Deployment is created, and the pod rejections only appear in the ReplicaSet events.
- Setting `runAsNonRoot: true` on an image that runs as root, without a non-zero `runAsUser`. Admission passes, but the container does not start.
- Assuming labels remove running pods. Only new pods are checked.
- Giving application namespaces the privileged level because one system agent needs it. Keep privileged for the namespaces that really need it.

## Key terms

- **Pod Security Standards**: the three profiles privileged, baseline and restricted.
- **Pod Security Admission**: the built-in admission controller that applies those profiles per namespace.
- **Admission controller**: a check the API server runs on a request before the object is stored.
- **Enforce, audit, warn**: reject the pod, record the violation in the audit log, or show the user a warning.
- **Capability**: a slice of root power, such as binding low ports, that can be granted or dropped.
- **Seccomp**: a kernel filter that limits which system calls a process may make.
