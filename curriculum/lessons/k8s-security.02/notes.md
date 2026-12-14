# Admission policies with Kyverno: enforce rules and verify image signatures

Someone pushes an image to your registry with the same name as your release image. It was built on a laptop, not by your pipeline. The registry accepts it, and a deployment could pull it. Signing an image only helps if something checks the signature before the container starts. In Kubernetes, that check belongs in **admission control**, and Kyverno is a common way to do it.

## What admission control is

Every change to a cluster, such as creating a pod, arrives as a request to the API server. The request passes through these steps in order:

1. **Authentication**: who are you?
2. **Authorization**: are you allowed to do this? This is usually RBAC.
3. **Mutating admission**: the object may be changed, for example by adding a label or a default setting.
4. **Validating admission**: the object is accepted or rejected.
5. **Storage in etcd**: only an accepted object is stored, and only then is a pod scheduled to run.

Think of admission as a bouncer at the door. Your badge got you into the building, but the bouncer still checks the guest list and a valid stamp before you go in.

Some admission controllers are built into the API server, such as Pod Security Admission. Others are **dynamic admission webhooks**: the API server calls an outside service and waits for its answer. Kyverno is one of those services. It registers mutating and validating webhooks and answers them using your policies.

## Kyverno policies and rule types

Kyverno is a policy engine built for Kubernetes. Its policies are Kubernetes resources written in YAML, so there is no new language to learn.

- A `Policy` applies to one namespace.
- A `ClusterPolicy` applies to the whole cluster.

Each policy holds rules. Each rule matches resources (with `match` and an optional `exclude`) and does one job:

| Rule type | What it does | Example |
|---|---|---|
| validate | Accepts or rejects a resource | Reject pods with no `team` label |
| mutate | Changes the resource on the way in | Add a default label |
| generate | Creates related resources | A default network policy in each new namespace |
| verifyImages | Checks image signatures and attestations | Admit only images signed by your release workflow |

When you write a rule for pods, Kyverno also applies it to deployments, jobs and other resources that create pods. This is called auto-generation.

Recent Kyverno releases also add newer policy kinds based on the Common Expression Language (CEL), including one for image validation. The `ClusterPolicy` form shown here is still widely used. Check the Kyverno documentation for the kinds your version supports.

A simple validate rule looks like this:

```yaml
apiVersion: kyverno.io/v1
kind: ClusterPolicy
metadata:
  name: require-team-label
spec:
  rules:
    - name: check-team-label
      match:
        any:
          - resources:
              kinds: ["Pod"]
      validate:
        failureAction: Audit
        message: "Pods must have a team label."
        pattern:
          metadata:
            labels:
              team: "?*"
```

The pattern `?*` means the label must exist and hold at least one character.

## Verifying image signatures

A `verifyImages` rule checks each container image before the pod is admitted. With keyless signing (Sigstore cosign), there is no public key to manage. Instead you name the identity that must have signed the image:

```yaml
apiVersion: kyverno.io/v1
kind: ClusterPolicy
metadata:
  name: verify-image-signature
spec:
  rules:
    - name: check-signature
      match:
        any:
          - resources:
              kinds: ["Pod"]
      verifyImages:
        - imageReferences: ["ghcr.io/my-org/*"]
          failureAction: Enforce
          attestors:
            - entries:
                - keyless:
                    subject: "https://github.com/my-org/octo-app/.github/workflows/release.yml@refs/heads/main"
                    issuer: "https://token.actions.githubusercontent.com"
```

- `imageReferences` says which images the rule checks: here, anything under `ghcr.io/my-org`.
- `failureAction: Enforce` means a failed check rejects the pod.
- `subject` names the workflow that signed the image. It must match the identity in the signing certificate.
- `issuer` is GitHub's OIDC token service, which vouched for that identity.

Kyverno also checks the public transparency log (Rekor) for the signature. By default it rewrites the image tag in the pod to the digest it verified, so the pod runs exactly the image that was checked.

A `verifyImages` rule can also require **attestations**, such as build provenance or an SBOM, signed by the same identity, and check conditions on their content. See the `attestations` field in the Kyverno documentation.

### Worked example

Two images carry the same name. The release image was signed by your pipeline's release workflow, so the subject and issuer match. Kyverno admits the pod and the container starts. The look-alike from the laptop has no signature from that workflow: it has no signature at all, or one made by a different identity. Either way, the API server rejects the request, and the error names the policy and rule that failed.

## Audit vs enforce, and policy reports

Each rule has a failure action:

| | Audit | Enforce |
|---|---|---|
| Breaking request | Allowed | Rejected |
| Where you see it | A policy report | An error returned to the user |
| When to use | First, to find violations | Once violations are fixed |

Violations in Audit mode are written to `PolicyReport` resources (per namespace) and `ClusterPolicyReport` resources (cluster-wide):

```bash
kubectl get policyreport -A
kubectl get clusterpolicyreport
```

Roll out in Audit mode first, read the reports, fix what breaks, and then switch to Enforce. Older policies set `spec.validationFailureAction` for the whole policy instead of `failureAction` per rule; check the documentation for your Kyverno version.

Also decide what happens if Kyverno itself cannot answer. A policy's `failurePolicy` of `Fail` rejects requests, which is safer; `Ignore` lets them through.

## Kyverno vs OPA Gatekeeper

OPA Gatekeeper does the same admission job, with policies written in Rego, the language of Open Policy Agent.

| | Kyverno | OPA Gatekeeper |
|---|---|---|
| Policy language | YAML | Rego |
| Rule types | Validate, mutate, generate | Validate and mutate |
| Image signatures | Built in | Through an external data provider |

If your team already writes Rego, Gatekeeper is a natural fit. If you want policies in plain YAML, Kyverno is.

## Try it

You need Docker, kind, kubectl and Helm, for example in a Codespace.

1. Create a cluster: `kind create cluster --name kyverno-lab`
2. Install Kyverno:
   ```bash
   helm repo add kyverno https://kyverno.github.io/kyverno/
   helm repo update
   helm install kyverno kyverno/kyverno -n kyverno --create-namespace
   ```
   Wait until `kubectl get pods -n kyverno` shows every pod as `Running`.
3. Save the `require-team-label` policy above as `require-team-label.yaml` and run `kubectl apply -f require-team-label.yaml`.
4. Run `kubectl run no-label --image=nginx:stable`. The pod is created, because the rule is in Audit mode.
5. Run `kubectl get policyreport -A`. After a few seconds you should see a report in the `default` namespace with a failed result.
6. Change `failureAction: Audit` to `failureAction: Enforce`, apply the file again, and run `kubectl run no-label-2 --image=nginx:stable`. The request is rejected with the message "Pods must have a team label."
7. Run `kubectl run with-label --image=nginx:stable --labels=team=web`. This pod is admitted.
8. Clean up: `kind delete cluster --name kyverno-lab`

## Common mistakes

- Switching straight to Enforce on a busy cluster, so working deployments start failing. Audit first.
- A `subject` with a wildcard broad enough to match any repository, so anyone's workflow can sign an image that passes.
- Checking only some image paths in `imageReferences` and leaving others unverified.
- Forgetting Kyverno's own availability: with `Ignore`, requests pass unchecked when Kyverno is down.
- Writing an image policy but never reading the policy reports it produces.

## Key terms

- **Admission controller**: code that can change or reject a request after authorization and before storage.
- **Admission webhook**: an outside service the API server calls during admission.
- **ClusterPolicy**: a Kyverno policy that applies to the whole cluster.
- **verifyImages**: a Kyverno rule that checks image signatures and attestations.
- **Keyless signing**: signing with a short-lived certificate tied to an identity, not a stored key.
- **Policy report**: a resource where Kyverno records policy results.
- **Failure action**: Audit (allow and record) or Enforce (reject).
