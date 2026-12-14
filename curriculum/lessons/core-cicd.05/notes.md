# Deployment strategies: rolling, blue/green, canary and feature flags

Your tests pass and the new build is ready. Now it has to reach your users. The simplest approach is to stop every server, copy the new version and start it again. While it restarts, users see errors. If the new version has a bug, every user meets that bug at the same moment.

A **deployment strategy** is your plan for how a new version replaces the old one. It also covers how you return to the old version if something goes wrong. Going back is called a **rollback**.

## What a strategy decides

Every strategy answers three questions:

- **Exposure:** how many users see the new version first?
- **Overlap:** how long do the old and new versions run side by side?
- **Recovery:** how fast can you roll back?

Answer these before you deploy, not in the middle of an incident.

## Rolling update

A rolling update replaces the running copies (instances) of your app a few at a time. Suppose four copies sit behind a **load balancer**, which spreads requests across them. The platform starts one new copy and waits until its **health check** passes. A health check is a small test, often a URL, that says whether a copy is ready to serve. Then the platform removes one old copy, and repeats until all four run the new version.

- You need no spare environment, so it costs little.
- For a while, old and new versions serve users together, so they must work with each other.
- To roll back, you roll again in the other direction. That takes about as long as the rollout did.

## Blue/green deployment

Blue/green keeps two full environments. **Blue** runs the current version and takes all the traffic. You deploy the new version to **green**, which no users reach yet, and you test it there with the real configuration. When you are happy, you switch the router or load balancer so all traffic goes to green, in one step.

- Blue stays running, untouched. If green misbehaves, you switch back, and that takes about as long as the first switch.
- The cost is two full environments for a while, and both must share any database safely.

## Canary release

A canary release sends a small share of real traffic to the new version first. The name comes from the canary birds that miners once used as an early warning.

For example, your router sends 5 percent of requests to the new version and the rest to the old one. You watch the numbers you agreed on before the release: the error rate, the response time (latency) and failed health checks. If they stay normal, you raise the share in steps, for example to 25 percent, then 50, then all traffic. If they get worse, you send all traffic back to the old version. Only that small share of users ever saw the problem.

A canary needs a router that can split traffic by percentage, and monitoring you trust. Many platforms support this; check the documentation for the one you use.

## Feature flags

The first three strategies move a new version of the code. A **feature flag** works differently. It is a switch inside the code that turns a feature on or off while the app runs.

- You deploy the code with the new feature switched off. **Deploying** (putting code on servers) and **releasing** (letting users use a feature) become two separate steps.
- Later you turn the feature on for your team, then for some users, then for everyone, without another deployment.
- If the feature causes trouble, you turn the flag off. This is often the fastest rollback of all, because nothing is redeployed.
- The cost is extra code paths to test, and old flags you must remove once a feature is fully released.

Flags combine well with the other strategies: you can roll out code with a rolling update and release the feature later with a flag.

## Comparing the strategies

| Strategy | Who sees the new version first | Extra infrastructure | Rollback |
|---|---|---|---|
| Rolling | Users of the first replaced copies | None | Roll again backwards, as slow as the rollout |
| Blue/green | Everyone, at the switch | A second full environment | Switch back in one step |
| Canary | A small share of traffic | Traffic splitting and monitoring | Send all traffic to the old version |
| Feature flag | Whoever you choose | A flag check in the code | Turn the flag off |

## Plan the rollback first

Whichever strategy you choose, write the rollback plan before you deploy.

1. **Define bad as numbers**, such as an error rate you will not accept.
2. **Decide who or what makes the call**: a person on call, or an automated check that stops the rollout.
3. **Keep the previous version ready to run.** If it is a container image or build artifact, keep it and know its exact tag.
4. **Be careful with databases.** Code is easy to roll back; data changes are not. Make schema changes in steps so the old and new versions both work with them. This is often called **expand and contract**: add the new column first, move the code over, and remove the old column only in a later release.
5. **Practise the rollback** before you need it.

## Worked example: a rolling update in Kubernetes

Kubernetes uses a rolling update by default for a Deployment. You can control its pace:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
spec:
  replicas: 4
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1
      maxUnavailable: 0
  selector:
    matchLabels:
      app: web
  template:
    metadata:
      labels:
        app: web
    spec:
      containers:
        - name: web
          image: nginx:stable
```

`maxSurge: 1` allows one extra copy above the four you asked for. `maxUnavailable: 0` means the number of ready copies never drops below four. So Kubernetes adds one new copy, waits for it to be ready, removes one old copy, and repeats.

```bash
kubectl apply -f deployment.yaml
kubectl set image deployment/web web=nginx:stable-alpine
kubectl rollout status deployment/web
kubectl rollout undo deployment/web
```

`rollout status` waits and reports progress until the rollout finishes. `rollout undo` is the rollback: another rolling update, back to the previous version.

## Try it

You can see the core idea of blue/green with two folders and a symbolic link (a pointer to a folder) on Linux, macOS or WSL. Switching the link is one step, like switching a router.

1. Create two releases:
   ```bash
   mkdir -p ~/bg-demo/releases/blue ~/bg-demo/releases/green && cd ~/bg-demo
   echo "version 1" > releases/blue/index.html
   echo "version 2" > releases/green/index.html
   ```
2. Point `current` at blue and read it: `ln -sfn releases/blue current && cat current/index.html`. You see `version 1`.
3. Switch to green: `ln -sfn releases/green current && cat current/index.html`. You see `version 2`.
4. Roll back: `ln -sfn releases/blue current && cat current/index.html`. You see `version 1` again, and green is still there.
5. Clean up: `cd ~ && rm -rf ~/bg-demo`.

## Common mistakes

- Deploying with no written rollback plan, then arguing about it during an incident.
- Running a canary without agreed metrics, so nobody knows when to stop.
- Shipping a database change that the previous version cannot read, which makes rollback impossible.
- Assuming old and new versions never run together during a rolling update.
- Leaving old feature flags in the code long after the feature is fully released.

## Key terms

- **Deployment strategy:** how a new version replaces the old one.
- **Rollback:** returning to the last version that worked.
- **Rolling update:** replacing copies a few at a time.
- **Blue/green:** two full environments with a one-step traffic switch.
- **Canary release:** sending a small share of traffic to the new version first.
- **Feature flag:** a run-time switch that turns a feature on or off.
- **Expand and contract:** changing a database schema in backward-compatible steps.
