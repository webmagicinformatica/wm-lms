"""Creates (or updates in place) the "Kubernetes Essentials for CKA and CKAD" course.

A free, self-paced, written prep course shared by two certifications. It has
one section per official exam domain of the CKA and of the CKAD (the same names
as data/mock_tests/kubernetes-cka.json and kubernetes-ckad.json; "Services and
Networking" is shared by both exams, so it appears once), written lessons with
real kubectl and YAML examples, a five-question quiz per section and a closing
"Check your readiness" lesson. Linked to the certifications "kubernetes-cka"
and "kubernetes-ckad".

Safe to re-run: the course, sections, lessons and quizzes are matched by slug
or title and updated in place; nothing is duplicated.

Usage: docker compose exec backend python -m app.scripts.create_kubernetes_essentials_cka_ckad
"""

import asyncio

from app.scripts._prep_course import L, Q, build_course

SLUG = "kubernetes-essentials-cka-ckad"
CERT_SLUGS = ["kubernetes-cka", "kubernetes-ckad"]

COPY = {
    "description": (
        "<p>A free, self-paced course that prepares you for the <strong>Certified Kubernetes Administrator (CKA)</strong> and the "
        "<strong>Certified Kubernetes Application Developer (CKAD)</strong> exams in one place. The two exams share a lot of ground, so the "
        "course covers the official domains of both: cluster architecture and installation, workloads and scheduling, services and networking, "
        "storage and troubleshooting for the CKA, and application design, deployment, observability, configuration and security for the CKAD.</p>"
        "<p>Both exams are hands-on and timed, so every lesson is built around real <code>kubectl</code> commands and YAML you could type in the exam, "
        "with exam tips and the traps that cost marks. Each domain ends with a five-question quiz with explained answers, and the course closes "
        "with exam-day technique and a free readiness check.</p>"
    ),
    "highlights": [
        "Covers the official domains of both the CKA and the CKAD",
        "Real kubectl commands and YAML in every lesson, the way you will use them in the exam",
        "Exam-day technique: aliases, dry-run templates, contexts and time management",
        "A five-question quiz with explained answers after every domain",
        "Finishes with a free readiness check and full practice exams for each certification",
    ],
    "who_this_is_for": [
        "Engineers preparing for the CKA, the CKAD or both",
        "Developers and DevOps beginners who want to run applications on Kubernetes with confidence",
        "Administrators who need a structured refresher on cluster operations and troubleshooting",
    ],
    "prerequisites": [
        "Comfort with the Linux command line and a text editor such as vim or nano",
        "Basic knowledge of containers (what an image and a container are)",
        "A practice cluster such as kind, minikube or a free cloud sandbox helps you try every example",
    ],
    "learning_outcomes": [
        "Describe the control plane and node components, and build and upgrade a cluster with kubeadm",
        "Back up and restore etcd, and secure access with RBAC",
        "Deploy, scale, update and roll back workloads, and control where Pods run",
        "Expose applications with Services, Ingress and the Gateway API, and restrict traffic with NetworkPolicies",
        "Provision storage with PersistentVolumes, PersistentVolumeClaims and StorageClasses",
        "Troubleshoot Pods, nodes, the control plane and networking methodically",
        "Build multi-container Pods, Jobs and CronJobs, and deploy with Helm and Kustomize",
        "Add probes, read logs and metrics, and handle API deprecations",
        "Configure applications with ConfigMaps and Secrets, and secure them with ServiceAccounts and security contexts",
    ],
    "seo_title": "Kubernetes Essentials for CKA and CKAD | Free Prep Course",
    "seo_description": (
        "Free Kubernetes prep course for the CKA and CKAD exams: every official domain explained with kubectl and YAML "
        "examples, exam tips, quizzes and a free readiness check."
    ),
    "tools": ["Kubernetes", "kubectl", "kubeadm", "Helm", "Kustomize", "etcd"],
}

CA = "Cluster Architecture, Installation and Configuration"
WS = "Workloads and Scheduling"
SN = "Services and Networking"
ST = "Storage"
TR = "Troubleshooting"
AD = "Application Design and Build"
AP = "Application Deployment"
AO = "Application Observability and Maintenance"
AE = "Application Environment, Configuration and Security"

SECTIONS = [
    # ================================================================ CKA
    {"title": CA, "lessons": [
        L("Control plane and node components", 8, """
<p>A Kubernetes cluster is a <strong>control plane</strong> that makes decisions and <strong>worker nodes</strong> that run your Pods.</p>
<table>
<thead><tr><th>Component</th><th>Where</th><th>Job</th></tr></thead>
<tbody>
<tr><td><code>kube-apiserver</code></td><td>Control plane</td><td>The front door: every request (kubectl, kubelets, controllers) goes through its REST API</td></tr>
<tr><td><code>etcd</code></td><td>Control plane</td><td>Consistent key-value store holding all cluster state</td></tr>
<tr><td><code>kube-scheduler</code></td><td>Control plane</td><td>Picks a node for each unscheduled Pod</td></tr>
<tr><td><code>kube-controller-manager</code></td><td>Control plane</td><td>Runs controllers (Deployment, Node, Job...) that drive actual state towards desired state</td></tr>
<tr><td><code>cloud-controller-manager</code></td><td>Control plane (cloud only)</td><td>Talks to the cloud for load balancers, routes and node lifecycle</td></tr>
<tr><td><code>kubelet</code></td><td>Every node</td><td>Starts and watches the containers of Pods assigned to its node, via the container runtime</td></tr>
<tr><td><code>kube-proxy</code></td><td>Every node</td><td>Programs the node's rules so Service virtual IPs reach Pods</td></tr>
<tr><td>Container runtime</td><td>Every node</td><td>Runs containers through the CRI, for example <code>containerd</code> or CRI-O</td></tr>
</tbody></table>
<p>Only the API server talks to etcd. Everything else watches the API server. In a kubeadm cluster the control plane components run as <strong>static Pods</strong>:
the kubelet reads manifests from <code>/etc/kubernetes/manifests</code> and keeps those Pods running with no API server needed.</p>
<pre><code>$ kubectl get pods -n kube-system
etcd-cp1                       1/1  Running
kube-apiserver-cp1             1/1  Running
kube-controller-manager-cp1    1/1  Running
kube-scheduler-cp1             1/1  Running
$ ls /etc/kubernetes/manifests</code></pre>
<p><strong>Exam tip:</strong> to change an API server flag in a kubeadm cluster, edit its manifest in <code>/etc/kubernetes/manifests</code>; the kubelet restarts it automatically.
The Docker engine is no longer a supported runtime (dockershim was removed in Kubernetes 1.24); containerd and CRI-O are the standard choices.</p>
"""),
        L("Building a cluster with kubeadm", 8, """
<p><code>kubeadm</code> bootstraps a conformant cluster on machines you provide. The flow on a fresh Linux node:</p>
<ol>
<li>Prepare every node: disable swap (or configure the kubelet for it), load kernel modules and sysctls for container networking, install a container runtime such as containerd, then install <code>kubeadm</code>, <code>kubelet</code> and <code>kubectl</code>.</li>
<li>On the first control plane node run <code>kubeadm init</code>.</li>
<li>Copy the admin kubeconfig so <code>kubectl</code> works.</li>
<li>Install a <strong>CNI network plugin</strong> (Pods stay <code>Pending</code> and nodes <code>NotReady</code> until you do).</li>
<li>Join workers with the command that <code>init</code> printed.</li>
</ol>
<pre><code>sudo kubeadm init --pod-network-cidr=10.244.0.0/16 --apiserver-advertise-address=192.168.1.10

mkdir -p $HOME/.kube
sudo cp /etc/kubernetes/admin.conf $HOME/.kube/config
sudo chown $(id -u):$(id -g) $HOME/.kube/config

# on a worker
sudo kubeadm join 192.168.1.10:6443 --token abcdef.0123456789abcdef \\
     --discovery-token-ca-cert-hash sha256:&lt;hash&gt;

# lost the join command? regenerate it on the control plane
kubeadm token create --print-join-command</code></pre>
<p>Join tokens expire after 24 hours by default. Make the cluster highly available by running three or more control plane nodes behind a load balancer and passing <code>--control-plane-endpoint</code> to <code>init</code>.</p>
<p>Pick the Pod CIDR to match the CNI you install (for example the one that plugin's manifest expects).</p>
<p><strong>Common trap:</strong> after <code>kubeadm init</code> the node shows <code>NotReady</code> until a CNI plugin is installed. That is expected, not a failure.</p>
"""),
        L("Upgrading a kubeadm cluster", 8, """
<p>Kubernetes releases a new minor version (1.N) several times a year. Rules for upgrades:</p>
<ul>
<li>Upgrade <strong>one minor version at a time</strong> (1.N to 1.N+1); never skip a minor.</li>
<li>Upgrade the <strong>control plane first</strong>, then the workers, one node at a time.</li>
<li>Kubelets may be up to a few minor versions older than the API server; <code>kubectl</code> may differ by one minor either way.</li>
</ul>
<p>The sequence on the first control plane node (shown with placeholders; use the version in your task):</p>
<pre><code># 0. the pkgs.k8s.io apt repository is per minor version: point it at the new one
sudo sed -i 's/v1.OLD/v1.N/' /etc/apt/sources.list.d/kubernetes.list    # for example v1.33 to v1.34

# 1. upgrade the kubeadm tool
sudo apt-mark unhold kubeadm
sudo apt-get update &amp;&amp; sudo apt-get install -y kubeadm='1.N.x-*'
sudo apt-mark hold kubeadm

# 2. see and apply the plan
sudo kubeadm upgrade plan
sudo kubeadm upgrade apply v1.N.x

# 3. drain, upgrade kubelet and kubectl, restart, uncordon
kubectl drain cp1 --ignore-daemonsets
sudo apt-get install -y kubelet='1.N.x-*' kubectl='1.N.x-*'
sudo systemctl daemon-reload &amp;&amp; sudo systemctl restart kubelet
kubectl uncordon cp1</code></pre>
<p>On each worker: drain it from the control plane, then on the worker upgrade <code>kubeadm</code>, run <code>sudo kubeadm upgrade node</code> (not <code>apply</code>), upgrade and restart the kubelet, and uncordon.</p>
<table>
<thead><tr><th>Command</th><th>Effect</th></tr></thead>
<tbody>
<tr><td><code>kubectl cordon NODE</code></td><td>Mark unschedulable; running Pods stay</td></tr>
<tr><td><code>kubectl drain NODE --ignore-daemonsets</code></td><td>Cordon and evict Pods (add <code>--delete-emptydir-data</code> if Pods use emptyDir)</td></tr>
<tr><td><code>kubectl uncordon NODE</code></td><td>Allow scheduling again</td></tr>
</tbody></table>
<p><strong>Common trap:</strong> if <code>apt-get install kubeadm='1.N.x-*'</code> says the version is not found, the apt source still points at the old minor's repository; fix <code>/etc/apt/sources.list.d/kubernetes.list</code> first (on every node you upgrade).</p>
<p><strong>Common trap:</strong> <code>kubeadm upgrade apply</code> is for the <em>first</em> control plane node only. Other control plane nodes and workers use <code>kubeadm upgrade node</code>.</p>
"""),
        L("Backing up and restoring etcd", 7, """
<p>etcd holds the whole cluster state, so an etcd snapshot is your cluster backup. etcd is secured with TLS, so the commands need the certificate paths. They are in the etcd static Pod manifest.</p>
<pre><code># find the flags
grep -E "listen-client|cert-file|key-file|trusted-ca|data-dir" /etc/kubernetes/manifests/etcd.yaml

# take a snapshot
ETCDCTL_API=3 etcdctl snapshot save /backup/etcd-snapshot.db \\
  --endpoints=https://127.0.0.1:2379 \\
  --cacert=/etc/kubernetes/pki/etcd/ca.crt \\
  --cert=/etc/kubernetes/pki/etcd/server.crt \\
  --key=/etc/kubernetes/pki/etcd/server.key

# check it
etcdutl snapshot status /backup/etcd-snapshot.db -w table</code></pre>
<p><strong>Restore</strong> writes the snapshot into a <em>new</em> data directory, then you point etcd at it:</p>
<pre><code>etcdutl snapshot restore /backup/etcd-snapshot.db --data-dir /var/lib/etcd-restored

# edit /etc/kubernetes/manifests/etcd.yaml
#   volumes:
#   - hostPath:
#       path: /var/lib/etcd-restored      # was /var/lib/etcd
#     name: etcd-data</code></pre>
<p>The kubelet notices the manifest change and restarts etcd on the restored data. Give it a minute, then check <code>kubectl get nodes</code>.</p>
<p>Notes: <code>etcdctl</code> talks to a running etcd (snapshot save); <code>etcdutl</code> works on files offline (snapshot status and restore). <code>etcdctl snapshot restore</code> and <code>status</code> were deprecated in etcd 3.5 and removed in 3.6, so use <code>etcdutl</code>.
A restore replaces <em>all</em> cluster state with the snapshot's, so objects created after the snapshot are gone.</p>
<p><strong>Exam tip:</strong> you do not need to memorise the certificate paths; read them from the etcd manifest or <code>kubectl -n kube-system describe pod etcd-...</code>.</p>
"""),
        L("RBAC, kubeconfig and cluster extensions", 9, """
<p><strong>Role-based access control (RBAC)</strong> decides what an identity can do. Four objects:</p>
<table>
<thead><tr><th>Object</th><th>Scope</th><th>Meaning</th></tr></thead>
<tbody>
<tr><td><code>Role</code></td><td>One namespace</td><td>A set of allowed verbs on resources</td></tr>
<tr><td><code>ClusterRole</code></td><td>Cluster-wide</td><td>Same, but also for non-namespaced resources (nodes, PVs) or reuse in many namespaces</td></tr>
<tr><td><code>RoleBinding</code></td><td>One namespace</td><td>Grants a Role (or ClusterRole) to users, groups or ServiceAccounts in that namespace</td></tr>
<tr><td><code>ClusterRoleBinding</code></td><td>Cluster-wide</td><td>Grants a ClusterRole everywhere</td></tr>
</tbody></table>
<pre><code>kubectl create role pod-reader --verb=get,list,watch --resource=pods -n dev
kubectl create rolebinding dev-user-reads --role=pod-reader --user=dev-user -n dev

kubectl auth can-i list pods -n dev --as dev-user       # yes
kubectl auth can-i delete pods -n dev --as dev-user     # no</code></pre>
<p>RBAC is purely additive: there are no deny rules. <strong>kubeconfig</strong> files hold clusters, users and <em>contexts</em> (a cluster + user + namespace). In the exam, each task begins with a
<code>kubectl config use-context ...</code> command; run it, or you will change the wrong cluster.</p>
<pre><code>kubectl config get-contexts
kubectl config use-context cluster2
kubectl config set-context --current --namespace=dev</code></pre>
<h3>Extending Kubernetes</h3>
<ul>
<li><strong>Interfaces</strong>: CRI (container runtime), CNI (networking), CSI (storage) let vendors plug in without changing Kubernetes.</li>
<li><strong>CustomResourceDefinitions (CRDs)</strong> add new resource types; an <strong>operator</strong> is a controller that manages them.</li>
<li><strong>Helm</strong> installs packaged applications (charts), and <strong>Kustomize</strong> customises plain YAML. Both appear again in the deployment domain.</li>
</ul>
<p><strong>Common trap:</strong> a RoleBinding can reference a <em>ClusterRole</em>, which grants those permissions only inside the binding's namespace.</p>
"""),
    ], "quiz": [
        Q("In a kubeadm cluster, how do you change a flag on the kube-apiserver?",
          ["Run kubectl edit pod kube-apiserver", "Edit its static Pod manifest in /etc/kubernetes/manifests", "Edit the Deployment in kube-system", "Restart kube-proxy"], 1,
          "The control plane runs as static Pods defined by files the kubelet watches. Editing the manifest makes the kubelet recreate the Pod with the new flags."),
        Q("You are upgrading a cluster. Which order is correct?",
          ["Workers first, then the control plane", "Control plane first, then workers, one minor version at a time", "All nodes at the same moment", "Skip two minor versions at once to save time"], 1,
          "Upgrade the control plane first and then each worker, moving one minor version at a time."),
        Q("What does kubectl drain node01 --ignore-daemonsets do?",
          ["Deletes the node from the cluster", "Cordons the node and evicts its Pods, leaving DaemonSet Pods", "Only marks the node unschedulable", "Reboots the node"], 1,
          "Drain cordons the node and evicts running Pods. DaemonSet Pods cannot be evicted, so the flag tells drain to ignore them."),
        Q("After restoring an etcd snapshot into /var/lib/etcd-restored, what must you change so the cluster uses it?",
          ["The hostPath of the etcd-data volume in the etcd static Pod manifest", "The kubelet config on every worker", "The kube-proxy ConfigMap", "Nothing; etcd detects the new directory"], 0,
          "The etcd Pod still mounts the old data directory until the manifest's hostPath is changed. The kubelet then restarts etcd on the restored data."),
        Q("A RoleBinding in namespace dev references a ClusterRole that allows deleting Pods. Where can the subject delete Pods?",
          ["In every namespace", "Only in dev", "Nowhere, because a RoleBinding cannot reference a ClusterRole", "Only on nodes labelled dev"], 1,
          "A RoleBinding can grant a ClusterRole's permissions, but only within the binding's own namespace."),
    ]},
    {"title": WS, "lessons": [
        L("Deployments, rolling updates and rollbacks", 8, """
<p>A <strong>Deployment</strong> manages a ReplicaSet, which keeps a set of identical Pods running. Changing the Pod template creates a new ReplicaSet and shifts Pods over gradually.</p>
<pre><code>kubectl create deployment web --image=nginx:1.27 --replicas=3 --dry-run=client -o yaml &gt; web.yaml
kubectl apply -f web.yaml

kubectl scale deployment web --replicas=5
kubectl set image deployment/web nginx=nginx:1.28
kubectl rollout status deployment/web
kubectl rollout history deployment/web
kubectl rollout undo deployment/web                 # back one revision
kubectl rollout undo deployment/web --to-revision=1</code></pre>
<p>Rolling update behaviour is controlled by the Deployment strategy:</p>
<pre><code>spec:
  strategy:
    type: RollingUpdate          # default; the other option is Recreate
    rollingUpdate:
      maxSurge: 25%              # extra Pods allowed above replicas
      maxUnavailable: 25%        # Pods allowed to be down during the update</code></pre>
<p><code>Recreate</code> stops all old Pods first, which causes downtime but suits apps that cannot run two versions together.</p>
<table>
<thead><tr><th>Controller</th><th>Use it for</th></tr></thead>
<tbody>
<tr><td>Deployment</td><td>Stateless apps; rolling updates and rollbacks</td></tr>
<tr><td>StatefulSet</td><td>Stable names and per-Pod storage (databases)</td></tr>
<tr><td>DaemonSet</td><td>One Pod per node (log agents, CNI)</td></tr>
<tr><td>Job / CronJob</td><td>Run-to-completion and scheduled tasks</td></tr>
</tbody></table>
<p><strong>Exam tip:</strong> use <code>kubectl create ... --dry-run=client -o yaml</code> to generate a starting manifest instead of writing YAML from scratch.</p>
<p><strong>Common trap:</strong> a rollout is only triggered by a change to the <em>Pod template</em>. Changing <code>replicas</code> does not create a new revision.</p>
"""),
        L("ConfigMaps and Secrets for workloads", 8, """
<p>Keep configuration out of images with <strong>ConfigMaps</strong> (plain settings) and <strong>Secrets</strong> (sensitive values). Create them imperatively:</p>
<pre><code>kubectl create configmap app-config --from-literal=LOG_LEVEL=debug --from-file=app.properties
kubectl create secret generic db-secret --from-literal=password='S3cr3t!'</code></pre>
<p>Use them as environment variables or as files:</p>
<pre><code>spec:
  containers:
  - name: app
    image: myapp:1.0
    env:
    - name: LOG_LEVEL
      valueFrom:
        configMapKeyRef: { name: app-config, key: LOG_LEVEL }
    envFrom:
    - secretRef: { name: db-secret }        # every key becomes an env var
    volumeMounts:
    - name: cfg
      mountPath: /etc/app
  volumes:
  - name: cfg
    configMap: { name: app-config }</code></pre>
<ul>
<li>Values mounted as <strong>files update</strong> eventually when the ConfigMap or Secret changes; <strong>environment variables do not</strong>, until the Pod restarts.</li>
<li>Secret values are only <strong>base64-encoded</strong>, not encrypted. Anyone who can read the Secret can decode it. Restrict access with RBAC and enable encryption at rest for etcd.</li>
<li><code>immutable: true</code> makes a ConfigMap or Secret read-only after creation.</li>
</ul>
<p><strong>Common trap:</strong> a Pod that references a ConfigMap or Secret key that does not exist stays in <code>CreateContainerConfigError</code>.</p>
"""),
        L("Scheduling: selectors, affinity, taints and tolerations", 9, """
<p>The scheduler filters nodes that cannot run the Pod, then scores the rest. You influence the choice with:</p>
<table>
<thead><tr><th>Tool</th><th>Direction</th><th>Meaning</th></tr></thead>
<tbody>
<tr><td><code>nodeSelector</code></td><td>Pod attracted to nodes</td><td>Simple label match</td></tr>
<tr><td>Node affinity</td><td>Pod attracted to nodes</td><td>Richer rules; required or preferred</td></tr>
<tr><td>Pod (anti-)affinity</td><td>Pod attracted to or repelled from other Pods</td><td>Spread or co-locate by label and topology</td></tr>
<tr><td>Taints</td><td>Node repels Pods</td><td>Only Pods with a matching toleration may run there</td></tr>
<tr><td><code>nodeName</code></td><td>Bypass scheduler</td><td>Bind directly to a node</td></tr>
</tbody></table>
<pre><code>kubectl label node node01 disk=ssd
kubectl taint nodes node01 dedicated=batch:NoSchedule
kubectl taint nodes node01 dedicated=batch:NoSchedule-     # trailing dash removes it</code></pre>
<pre><code>spec:
  nodeSelector:
    disk: ssd
  tolerations:
  - key: dedicated
    operator: Equal
    value: batch
    effect: NoSchedule
  affinity:
    nodeAffinity:
      requiredDuringSchedulingIgnoredDuringExecution:
        nodeSelectorTerms:
        - matchExpressions:
          - key: disk
            operator: In
            values: ["ssd", "nvme"]</code></pre>
<p>Taint effects: <code>NoSchedule</code> (new Pods only), <code>PreferNoSchedule</code> (soft), <code>NoExecute</code> (also evicts running Pods without a toleration).</p>
<p><strong>Common trap:</strong> a toleration only <em>allows</em> a Pod onto a tainted node; it does not <em>attract</em> it. To force a Pod onto a node, combine a toleration with a selector or affinity.</p>
<p><strong>Exam tip:</strong> the control plane node carries a <code>node-role.kubernetes.io/control-plane:NoSchedule</code> taint, which is why ordinary Pods avoid it. Static Pods ignore the scheduler entirely.</p>
"""),
        L("Requests, limits, quality of service and autoscaling", 8, """
<p>Containers declare what they need and the most they may use:</p>
<pre><code>resources:
  requests: { cpu: 250m, memory: 128Mi }    # used by the scheduler to place the Pod
  limits:   { cpu: 500m, memory: 256Mi }    # enforced at runtime</code></pre>
<ul>
<li><strong>Requests</strong> guide scheduling: a Pod fits on a node only if the node has enough unrequested capacity.</li>
<li>Exceeding a <strong>CPU limit</strong> throttles the container. Exceeding a <strong>memory limit</strong> gets it killed (<code>OOMKilled</code>).</li>
<li><code>1000m</code> is one CPU core. <code>Mi</code> and <code>Gi</code> are binary megabytes and gigabytes.</li>
</ul>
<p>The QoS class is derived from these settings and decides who is evicted first under pressure: <strong>Guaranteed</strong> (requests equal limits for all containers), <strong>Burstable</strong> (some requests set) and <strong>BestEffort</strong> (none, evicted first).</p>
<p>A <strong>LimitRange</strong> sets per-namespace defaults and bounds; a <strong>ResourceQuota</strong> caps total usage of a namespace.</p>
<h3>Horizontal Pod Autoscaler</h3>
<p>The HPA adjusts replica counts from metrics. It needs the <strong>metrics-server</strong> add-on and CPU or memory <em>requests</em> on the Pods, because utilisation is measured against requests.</p>
<pre><code>apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata: { name: web }
spec:
  scaleTargetRef: { apiVersion: apps/v1, kind: Deployment, name: web }
  minReplicas: 2
  maxReplicas: 10
  metrics:
  - type: Resource
    resource:
      name: cpu
      target: { type: Utilization, averageUtilization: 60 }</code></pre>
<p><strong>Common trap:</strong> an HPA showing <code>&lt;unknown&gt;</code> for its target usually means metrics-server is missing or the Pods have no CPU request.</p>
"""),
    ], "quiz": [
        Q("Which change triggers a new Deployment rollout?",
          ["Changing spec.replicas from 3 to 5", "Changing the container image in the Pod template", "Adding a label to the Deployment's own metadata", "Running kubectl get deployment"], 1,
          "A rollout is created when the Pod template changes. Scaling does not create a new revision."),
        Q("A ConfigMap is mounted as a volume and also injected as an environment variable. After you edit the ConfigMap, what happens in a running Pod?",
          ["Both update immediately", "The mounted files update eventually; the environment variable does not change until the Pod restarts", "The Pod is restarted automatically", "Neither updates until the ConfigMap is deleted"], 1,
          "Volume contents are refreshed by the kubelet after a delay. Environment variables are read only at container start."),
        Q("Node node01 has the taint gpu=true:NoSchedule. Which Pod can be scheduled there?",
          ["Any Pod", "A Pod with a toleration for gpu=true:NoSchedule", "A Pod with nodeSelector gpu=true and no toleration", "Only DaemonSet Pods without tolerations"], 1,
          "A Pod must tolerate the taint to be scheduled. A selector alone cannot override a taint."),
        Q("A container exceeds its memory limit. What happens?",
          ["It is throttled", "It is killed with an OOMKilled reason and may be restarted", "The node is cordoned", "The limit is raised automatically"], 1,
          "Memory is incompressible, so exceeding the limit causes the container to be OOM-killed. Exceeding CPU only throttles."),
        Q("A Pod's containers all have requests equal to limits. Which QoS class does it get?",
          ["BestEffort", "Burstable", "Guaranteed", "Critical"], 2,
          "When every container's requests equal its limits for CPU and memory, the Pod is Guaranteed and is the last to be evicted."),
    ]},
    {"title": SN, "lessons": [
        L("Pod networking, CNI and cluster DNS", 8, """
<p>Kubernetes networking follows a few rules:</p>
<ul>
<li>Every Pod gets its own IP address.</li>
<li>Any Pod can reach any other Pod by IP, without NAT, across nodes.</li>
<li>Agents on a node can reach all Pods on that node.</li>
</ul>
<p>Kubernetes does not implement this itself. A <strong>CNI plugin</strong> (Calico, Cilium, Flannel and others) does, and it must be installed after <code>kubeadm init</code>. Some plugins, such as Calico and Cilium, also enforce <strong>NetworkPolicies</strong>; a plugin that does not (plain Flannel) silently ignores them.</p>
<p><strong>CoreDNS</strong> provides cluster DNS. Services get names like:</p>
<pre><code>&lt;service&gt;.&lt;namespace&gt;.svc.cluster.local
web.shop.svc.cluster.local      # full name
web                             # short name works from the same namespace
web.shop                        # works from other namespaces

# Pods: dashed IP form
10-244-1-7.shop.pod.cluster.local</code></pre>
<p>Each Pod's <code>/etc/resolv.conf</code> points to the CoreDNS Service IP and has search domains, which is why short names work. CoreDNS runs as a Deployment in <code>kube-system</code> and is configured by the <code>coredns</code> ConfigMap.</p>
<pre><code>kubectl run dns-test --image=busybox:1.36 --rm -it --restart=Never -- nslookup web.shop
kubectl -n kube-system get pods -l k8s-app=kube-dns
kubectl -n kube-system get configmap coredns -o yaml</code></pre>
<p><strong>Exam tip:</strong> three IP ranges exist: the Pod CIDR, the Service CIDR and the node network. They must not overlap.</p>
"""),
        L("Services: ClusterIP, NodePort, LoadBalancer and headless", 9, """
<p>Pods come and go and their IPs change, so a <strong>Service</strong> gives a set of Pods a stable virtual IP and DNS name. It selects Pods by label.</p>
<pre><code>kubectl expose deployment web --port=80 --target-port=8080 --name=web-svc
kubectl get svc web-svc
kubectl get endpointslices -l kubernetes.io/service-name=web-svc</code></pre>
<pre><code>apiVersion: v1
kind: Service
metadata: { name: web-svc }
spec:
  type: ClusterIP
  selector: { app: web }
  ports:
  - port: 80            # the Service's port
    targetPort: 8080    # the container's port
    protocol: TCP</code></pre>
<table>
<thead><tr><th>Type</th><th>Reachable from</th><th>Notes</th></tr></thead>
<tbody>
<tr><td><code>ClusterIP</code> (default)</td><td>Inside the cluster</td><td>Virtual IP programmed by kube-proxy</td></tr>
<tr><td><code>NodePort</code></td><td>Outside, via any node IP</td><td>Opens a port in 30000 to 32767 on every node; also creates a ClusterIP</td></tr>
<tr><td><code>LoadBalancer</code></td><td>Outside, via a cloud load balancer</td><td>Builds on NodePort; needs a cloud provider or add-on</td></tr>
<tr><td><code>ExternalName</code></td><td>Inside</td><td>DNS CNAME to an external name; no proxying</td></tr>
<tr><td>Headless (<code>clusterIP: None</code>)</td><td>Inside</td><td>No virtual IP; DNS returns the Pod IPs; used by StatefulSets</td></tr>
</tbody></table>
<p>The Service's backends are tracked in <strong>EndpointSlices</strong> (the older Endpoints API is deprecated). A Pod only receives traffic when it is <strong>Ready</strong>, which is controlled by its readiness probe.</p>
<p><strong>Common trap:</strong> if a Service has no endpoints, the selector does not match the Pods' labels, or the Pods are not Ready. Check with <code>kubectl get endpointslices</code> and compare labels.</p>
<p><strong>Common trap:</strong> <code>port</code> is what clients use; <code>targetPort</code> is where the container actually listens. Mixing them up is the classic Service bug.</p>
"""),
        L("Ingress and the Gateway API", 9, """
<p>A Service exposes one app. To route many hostnames and paths through one entry point with HTTP rules, use <strong>Ingress</strong> or the newer <strong>Gateway API</strong>. Both need a controller installed in the cluster to do the work.</p>
<h3>Ingress</h3>
<pre><code>apiVersion: networking.k8s.io/v1
kind: Ingress
metadata: { name: shop }
spec:
  ingressClassName: nginx
  tls:
  - hosts: [shop.example.com]
    secretName: shop-tls
  rules:
  - host: shop.example.com
    http:
      paths:
      - path: /api
        pathType: Prefix
        backend:
          service: { name: api-svc, port: { number: 80 } }
      - path: /
        pathType: Prefix
        backend:
          service: { name: web-svc, port: { number: 80 } }</code></pre>
<p><code>pathType</code> is <code>Exact</code>, <code>Prefix</code> or <code>ImplementationSpecific</code>. Quick creation: <code>kubectl create ingress shop --rule="shop.example.com/api*=api-svc:80" --class=nginx</code>.
The Ingress API is stable but frozen; Kubernetes recommends Gateway API for new work, and the community ingress-nginx controller has been retired, so check which controller your practice cluster uses.</p>
<h3>Gateway API</h3>
<p>Gateway API separates roles: a platform team owns the <code>GatewayClass</code> and <code>Gateway</code>, and app teams attach <code>HTTPRoute</code> objects. Its CRDs are installed separately from Kubernetes itself.</p>
<pre><code>apiVersion: gateway.networking.k8s.io/v1
kind: Gateway
metadata: { name: shared-gw }
spec:
  gatewayClassName: example-class
  listeners:
  - name: http
    protocol: HTTP
    port: 80
---
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata: { name: shop }
spec:
  parentRefs: [{ name: shared-gw }]
  hostnames: ["shop.example.com"]
  rules:
  - matches: [{ path: { type: PathPrefix, value: /api } }]
    backendRefs: [{ name: api-svc, port: 80 }]</code></pre>
<p><strong>Exam tip:</strong> know the object chain: <code>GatewayClass</code> (which implementation) to <code>Gateway</code> (listeners) to <code>HTTPRoute</code> (rules) to Service.</p>
"""),
        L("NetworkPolicies", 9, """
<p>By default every Pod can talk to every other Pod. A <strong>NetworkPolicy</strong> restricts traffic to and from selected Pods at layers 3 and 4. It is enforced by the CNI plugin, not by Kubernetes itself.</p>
<p>Key behaviour:</p>
<ul>
<li>Pods are <strong>non-isolated</strong> until a policy selects them. Once a policy with <code>Ingress</code> in <code>policyTypes</code> selects a Pod, only the traffic the policies allow reaches it (same for egress).</li>
<li>Policies are <strong>additive allow-lists</strong>. There are no deny rules; multiple policies combine.</li>
</ul>
<p>Default deny all ingress in a namespace:</p>
<pre><code>apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: { name: default-deny-ingress, namespace: shop }
spec:
  podSelector: {}          # every Pod in the namespace
  policyTypes: [Ingress]</code></pre>
<p>Then allow only the web tier to reach the database on its port:</p>
<pre><code>apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: { name: db-from-web, namespace: shop }
spec:
  podSelector:
    matchLabels: { app: db }
  policyTypes: [Ingress]
  ingress:
  - from:
    - podSelector:
        matchLabels: { app: web }
    ports:
    - protocol: TCP
      port: 5432</code></pre>
<p><strong>The most tested detail:</strong> inside one <code>from</code> list, items are <strong>OR</strong>, but selectors inside the <em>same</em> item are <strong>AND</strong>.</p>
<pre><code>- from:
  - namespaceSelector: { matchLabels: { team: a } }   # item 1 OR
  - podSelector: { matchLabels: { app: web } }        # item 2 OR (Pods in the policy's own namespace)

- from:
  - namespaceSelector: { matchLabels: { team: a } }   # one item: namespace AND pod
    podSelector: { matchLabels: { app: web } }</code></pre>
<p><strong>Common trap:</strong> a default-deny <em>egress</em> policy also blocks DNS. Add an egress rule allowing UDP and TCP port 53 to CoreDNS, or name lookups fail.</p>
"""),
    ], "quiz": [
        Q("A Service has no endpoints, although the Pods are running. What is the most likely cause?",
          ["The Service type is ClusterIP", "The Service selector does not match the Pods' labels (or the Pods are not Ready)", "CoreDNS is down", "The Service uses port 80"], 1,
          "Endpoints are built from Pods whose labels match the selector and that are Ready. Check labels and readiness."),
        Q("In a Service spec, what is targetPort?",
          ["The port clients call on the Service IP", "The port on the node for external access", "The port the container listens on", "The port of the Ingress"], 2,
          "port is the Service's own port; targetPort is where traffic is forwarded on the Pod."),
        Q("Which resource chain is correct for the Gateway API?",
          ["Ingress to Service to Pod", "GatewayClass, Gateway, HTTPRoute, then a backend Service", "HTTPRoute to Ingress to Gateway", "Service to GatewayClass to Pod"], 1,
          "The Gateway API uses GatewayClass (implementation), Gateway (listeners) and HTTPRoute (routing rules) pointing at backend Services."),
        Q("A NetworkPolicy has one from item with both namespaceSelector and podSelector under it. What does it allow?",
          ["Pods matching either selector", "Only Pods that match both: the right labels in a namespace with the right labels", "All traffic", "Nothing"], 1,
          "Selectors within the same list item are ANDed. Separate items are ORed."),
        Q("You apply a default-deny egress policy and Pods can no longer resolve service names. Why?",
          ["CoreDNS was deleted", "Egress to the cluster DNS on port 53 is now blocked", "Services need a NodePort", "Pods lost their IP addresses"], 1,
          "Once egress is isolated, DNS lookups are blocked too unless you explicitly allow traffic to CoreDNS on port 53."),
    ]},
    {"title": ST, "lessons": [
        L("Volumes, PersistentVolumes and PersistentVolumeClaims", 9, """
<p>Container filesystems vanish with the container. <strong>Volumes</strong> give a Pod storage that outlives container restarts. Common types:</p>
<table>
<thead><tr><th>Volume</th><th>Lifetime</th><th>Typical use</th></tr></thead>
<tbody>
<tr><td><code>emptyDir</code></td><td>Pod</td><td>Scratch space and sharing files between containers</td></tr>
<tr><td><code>hostPath</code></td><td>Node</td><td>Read a node path (avoid for apps; risky)</td></tr>
<tr><td><code>configMap</code> / <code>secret</code></td><td>Pod</td><td>Inject configuration as files</td></tr>
<tr><td><code>persistentVolumeClaim</code></td><td>Independent of the Pod</td><td>Durable data</td></tr>
</tbody></table>
<p>Durable storage uses two objects that separate roles:</p>
<ul>
<li>A <strong>PersistentVolume (PV)</strong> is a piece of storage in the cluster (cluster-scoped), made by an admin or by dynamic provisioning.</li>
<li>A <strong>PersistentVolumeClaim (PVC)</strong> is a namespaced request for storage by size and access mode. Kubernetes <strong>binds</strong> it to a matching PV.</li>
</ul>
<pre><code>apiVersion: v1
kind: PersistentVolume
metadata: { name: pv-data }
spec:
  capacity: { storage: 5Gi }
  accessModes: [ReadWriteOnce]
  persistentVolumeReclaimPolicy: Retain
  hostPath: { path: /mnt/data }       # fine for a lab
---
apiVersion: v1
kind: PersistentVolumeClaim
metadata: { name: data-claim }
spec:
  accessModes: [ReadWriteOnce]
  resources: { requests: { storage: 2Gi } }
---
# in the Pod spec
#   volumes:
#   - name: data
#     persistentVolumeClaim: { claimName: data-claim }
#   containers: [{ ..., volumeMounts: [{ name: data, mountPath: /var/lib/app }] }]</code></pre>
<p><strong>Common trap:</strong> a PVC binds to a PV only if capacity is <em>at least</em> the request, the access modes match and the storageClassName matches. A mismatch leaves the PVC <code>Pending</code>.</p>
"""),
        L("StorageClasses, dynamic provisioning, access modes and reclaim policy", 8, """
<p>Creating PVs by hand does not scale. A <strong>StorageClass</strong> describes a kind of storage and a provisioner. A PVC that names it triggers <strong>dynamic provisioning</strong>: a PV is created on demand.</p>
<pre><code>apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata: { name: fast }
provisioner: ebs.csi.aws.com          # a CSI driver
parameters: { type: gp3 }
reclaimPolicy: Delete
allowVolumeExpansion: true
volumeBindingMode: WaitForFirstConsumer
---
apiVersion: v1
kind: PersistentVolumeClaim
metadata: { name: db-data }
spec:
  storageClassName: fast
  accessModes: [ReadWriteOnce]
  resources: { requests: { storage: 20Gi } }</code></pre>
<p><strong>Access modes</strong>:</p>
<table>
<thead><tr><th>Mode</th><th>Meaning</th></tr></thead>
<tbody>
<tr><td><code>ReadWriteOnce</code> (RWO)</td><td>Read-write by a single node</td></tr>
<tr><td><code>ReadOnlyMany</code> (ROX)</td><td>Read-only by many nodes</td></tr>
<tr><td><code>ReadWriteMany</code> (RWX)</td><td>Read-write by many nodes</td></tr>
<tr><td><code>ReadWriteOncePod</code> (RWOP)</td><td>Read-write by a single Pod</td></tr>
</tbody></table>
<p><strong>Reclaim policy</strong> says what happens to the PV when its claim is deleted: <code>Delete</code> removes the PV and the underlying storage (the default for dynamic classes); <code>Retain</code> keeps the data for manual recovery.</p>
<ul>
<li>One StorageClass can be the <strong>default</strong> (annotation <code>storageclass.kubernetes.io/is-default-class: "true"</code>); a PVC without a class gets it.</li>
<li><code>WaitForFirstConsumer</code> delays binding until a Pod is scheduled, so the volume is created in the right zone.</li>
<li>With <code>allowVolumeExpansion: true</code> you can grow a PVC by editing its size; shrinking is not supported.</li>
</ul>
<p><strong>Exam tip:</strong> <code>storageClassName: ""</code> on a PVC means "no dynamic provisioning, bind only to a PV with no class", which differs from leaving the field out.</p>
"""),
        L("Storage in practice: StatefulSets and fixing a Pending claim", 8, """
<p>A <strong>StatefulSet</strong> gives each Pod a stable name (<code>db-0</code>, <code>db-1</code>) and its own PVC from <code>volumeClaimTemplates</code>. When a Pod is rescheduled it re-attaches to <em>its</em> claim.</p>
<pre><code>apiVersion: apps/v1
kind: StatefulSet
metadata: { name: db }
spec:
  serviceName: db                  # a headless Service
  replicas: 3
  selector: { matchLabels: { app: db } }
  template:
    metadata: { labels: { app: db } }
    spec:
      containers:
      - name: db
        image: postgres:17
        volumeMounts: [{ name: data, mountPath: /var/lib/postgresql/data }]
  volumeClaimTemplates:
  - metadata: { name: data }
    spec:
      accessModes: [ReadWriteOnce]
      resources: { requests: { storage: 5Gi } }</code></pre>
<p>Deleting a StatefulSet does <strong>not</strong> delete its PVCs, so data survives by default.</p>
<h3>A PVC stuck in Pending</h3>
<pre><code>kubectl get pvc,pv
kubectl describe pvc data-claim        # read the Events at the bottom</code></pre>
<table>
<thead><tr><th>Event or symptom</th><th>Likely cause and fix</th></tr></thead>
<tbody>
<tr><td>"no persistent volumes available" and no StorageClass</td><td>No matching PV: create one, or name a StorageClass</td></tr>
<tr><td>"storageclass not found"</td><td>Typo in <code>storageClassName</code></td></tr>
<tr><td>Waiting for first consumer</td><td>Normal with <code>WaitForFirstConsumer</code>; it binds when a Pod uses it</td></tr>
<tr><td>Capacity or access mode mismatch</td><td>Make the PV large enough and the modes compatible</td></tr>
</tbody></table>
<p>You also reach storage through a Pod's <code>volumeMounts</code>: a Pod whose PVC is not bound stays <code>Pending</code> with a "persistentvolumeclaim ... not found" or "unbound" message.</p>
<p><strong>Common trap:</strong> deleting a PVC that is in use by a Pod does not remove it immediately: it shows <code>Terminating</code> until the Pod stops using it.</p>
"""),
    ], "quiz": [
        Q("A PVC requests 10Gi with ReadWriteOnce. Which PV can it bind to?",
          ["A 5Gi RWO volume", "A 20Gi RWO volume with a matching storageClassName", "A 20Gi ReadOnlyMany volume", "Any volume regardless of class"], 1,
          "A PV must be at least as large, support the requested access mode and have a matching storage class."),
        Q("A PVC is deleted and its PV has reclaimPolicy Retain. What happens to the data?",
          ["The underlying storage is deleted", "The PV and its data are kept, for manual recovery", "The PV is bound to the next claim automatically", "The Pod is restarted"], 1,
          "Retain keeps the PV and its data after the claim is released. An admin must clean it up or reuse it."),
        Q("Why use volumeBindingMode: WaitForFirstConsumer?",
          ["To make volumes read-only", "To create the volume only after a Pod is scheduled, so it lands in the right zone", "To allow ReadWriteMany", "To encrypt the volume"], 1,
          "Delaying binding until scheduling lets Kubernetes pick storage in the same topology (for example zone) as the Pod."),
        Q("What does a StatefulSet's volumeClaimTemplates provide?",
          ["One shared PVC for all Pods", "A separate PVC for each Pod, which stays attached to that Pod's identity", "A ConfigMap for each Pod", "A hostPath on each node"], 1,
          "Each replica gets its own PVC (data-db-0, data-db-1...) that is re-attached when that Pod is rescheduled."),
        Q("Which is true about growing a PersistentVolumeClaim?",
          ["It is always allowed", "It needs allowVolumeExpansion: true on the StorageClass, and it cannot be shrunk", "It requires deleting the Pod's namespace", "It only works for hostPath"], 1,
          "Expansion must be enabled on the StorageClass. Kubernetes does not support shrinking a volume."),
    ]},
    {"title": TR, "lessons": [
        L("A troubleshooting method and the kubectl toolbox", 8, """
<p>Troubleshooting is the most heavily weighted CKA domain. A calm method beats guessing: <strong>start at the symptom and work down one layer at a time.</strong></p>
<ol>
<li><strong>What is the state?</strong> <code>kubectl get pods -o wide</code> shows the status, restarts and node.</li>
<li><strong>What does Kubernetes say?</strong> <code>kubectl describe pod NAME</code>: read the <em>Events</em> at the bottom and the container <em>State / Last State</em> and exit code.</li>
<li><strong>What does the app say?</strong> <code>kubectl logs NAME</code>, with <code>-c CONTAINER</code> for multi-container Pods and <code>--previous</code> for the crashed one.</li>
<li><strong>Go inside</strong> if needed: <code>kubectl exec -it NAME -- sh</code>, or <code>kubectl debug</code>.</li>
<li><strong>Look wider:</strong> nodes, Services, DNS, the control plane.</li>
</ol>
<pre><code>kubectl get events -A --sort-by=.lastTimestamp | tail -20
kubectl describe node worker1                 # conditions, capacity, taints, Pods
kubectl get pod web-7d4f -o yaml              # the full object, including status
kubectl logs web-7d4f --previous
kubectl debug -it web-7d4f --image=busybox:1.36 --target=web   # ephemeral debug container
kubectl debug node/worker1 -it --image=busybox:1.36            # a shell on a node
kubectl top pod; kubectl top node             # needs metrics-server</code></pre>
<table>
<thead><tr><th>Command</th><th>Best for</th></tr></thead>
<tbody>
<tr><td><code>describe</code></td><td>Why was it not scheduled, pulled or started?</td></tr>
<tr><td><code>logs</code></td><td>Why did the app fail?</td></tr>
<tr><td><code>get events</code></td><td>Cluster-wide recent happenings</td></tr>
<tr><td><code>explain</code></td><td>What does this YAML field mean? (<code>kubectl explain pod.spec.containers.probes</code>)</td></tr>
</tbody></table>
<p><strong>Exam tip:</strong> when you are stuck, run <code>kubectl describe</code> on the broken object first. The answer is in the Events more often than not.</p>
"""),
        L("Pod problems: Pending, ImagePullBackOff, CrashLoopBackOff and OOMKilled", 9, """
<p>The Pod <code>STATUS</code> column points to the cause:</p>
<table>
<thead><tr><th>Status</th><th>Meaning</th><th>First look</th></tr></thead>
<tbody>
<tr><td><code>Pending</code></td><td>Not scheduled yet</td><td><code>describe</code>: insufficient CPU or memory, taints with no toleration, nodeSelector with no match, unbound PVC</td></tr>
<tr><td><code>ContainerCreating</code> (stuck)</td><td>Runtime or volume problem</td><td>Events: failed mount, missing ConfigMap or Secret, CNI error</td></tr>
<tr><td><code>ImagePullBackOff</code> / <code>ErrImagePull</code></td><td>Cannot pull the image</td><td>Wrong name or tag, private registry without <code>imagePullSecrets</code></td></tr>
<tr><td><code>CrashLoopBackOff</code></td><td>Container keeps exiting and restarting</td><td><code>logs --previous</code>, command or args error, bad config, failing liveness probe</td></tr>
<tr><td><code>CreateContainerConfigError</code></td><td>Bad configuration</td><td>Missing ConfigMap or Secret key</td></tr>
<tr><td><code>OOMKilled</code> (in Last State)</td><td>Exceeded memory limit; exit code 137</td><td>Raise the limit or fix a leak</td></tr>
<tr><td><code>Evicted</code></td><td>Node under pressure</td><td>Node disk or memory; Pod QoS</td></tr>
</tbody></table>
<pre><code>$ kubectl describe pod web-0 | tail
Events:
  Warning  FailedScheduling  default-scheduler
    0/3 nodes are available: 3 Insufficient cpu.

$ kubectl get pod api-5c -o jsonpath='{.status.containerStatuses[0].lastState.terminated.reason}'
OOMKilled</code></pre>
<p>Fixes you make in the exam are usually small: correct the image tag, add a toleration, reduce a request, fix a selector, correct a command. For a Pod you cannot edit in place (many fields are immutable) use
<code>kubectl get pod NAME -o yaml &gt; p.yaml</code>, edit, then <code>kubectl replace --force -f p.yaml</code>.</p>
<p><strong>Common trap:</strong> exit code 1 is an application error; 137 is a kill (often OOM); 143 is a normal SIGTERM. Read the code before guessing.</p>
"""),
        L("Nodes and the control plane", 9, """
<p>When a <strong>node</strong> is <code>NotReady</code>, start with its conditions:</p>
<pre><code>kubectl describe node worker1        # Conditions: Ready, MemoryPressure, DiskPressure, PIDPressure
ssh worker1
systemctl status kubelet
journalctl -u kubelet -n 50 --no-pager
systemctl status containerd</code></pre>
<p>Common node causes and fixes:</p>
<ul>
<li><strong>kubelet stopped or crashing:</strong> <code>sudo systemctl enable --now kubelet</code>, then read the journal for the reason (wrong config path, bad flags in <code>/var/lib/kubelet/config.yaml</code>).</li>
<li><strong>Container runtime down:</strong> start <code>containerd</code>.</li>
<li><strong>Expired or wrong certificates</strong> (check with <code>kubeadm certs check-expiration</code>, renew with <code>kubeadm certs renew all</code>).</li>
<li><strong>CNI missing</strong> on a new node.</li>
<li><strong>Swap enabled</strong> or resource pressure.</li>
</ul>
<p>For <strong>control plane</strong> failures remember that components are static Pods:</p>
<table>
<thead><tr><th>Symptom</th><th>Check</th></tr></thead>
<tbody>
<tr><td><code>kubectl</code> says connection refused</td><td>API server down: <code>crictl ps -a | grep apiserver</code>, manifest typos, etcd health; wrong kubeconfig server address</td></tr>
<tr><td>New Pods stay <code>Pending</code> with no events</td><td>Scheduler not running: <code>kubectl -n kube-system get pod</code>, check its manifest</td></tr>
<tr><td>Deployments do not create Pods</td><td>Controller manager down</td></tr>
<tr><td>Everything slow or failing</td><td>etcd health, disk space</td></tr>
</tbody></table>
<pre><code>sudo crictl ps -a                         # works even when the API server is down
sudo crictl logs &lt;container-id&gt;
sudo journalctl -u kubelet | tail
ls /etc/kubernetes/manifests</code></pre>
<p>When the API server is down <code>kubectl logs</code> cannot help, so use <code>crictl</code> and the kubelet journal on the node. Look for a typo in a manifest (a wrong flag, path or image) first.</p>
<p><strong>Exam tip:</strong> a control plane Pod missing entirely from <code>kube-system</code> usually means its static manifest has a YAML or flag error.</p>
"""),
        L("Services, DNS and networking problems", 8, """
<p>"I can't reach my app" has a short checklist. Test from the inside out:</p>
<ol>
<li><strong>Is the Pod healthy and Ready?</strong> <code>kubectl get pods -o wide</code></li>
<li><strong>Does the Pod answer directly?</strong> <code>kubectl exec test -- wget -qO- POD_IP:PORT</code></li>
<li><strong>Does the Service select it?</strong> <code>kubectl get endpointslices</code> or <code>kubectl describe svc NAME</code> (look at Endpoints)</li>
<li><strong>Is DNS working?</strong> <code>nslookup SERVICE</code> from a test Pod</li>
<li><strong>Is a NetworkPolicy blocking it?</strong> <code>kubectl get netpol -A</code></li>
<li><strong>For external access:</strong> Ingress or Gateway rules, controller Pods, NodePort and firewall</li>
</ol>
<pre><code>kubectl run t --image=busybox:1.36 --rm -it --restart=Never -- sh
# inside:
wget -qO- -T 3 web-svc.shop:80
nslookup web-svc.shop
nslookup kubernetes.default.svc.cluster.local
cat /etc/resolv.conf</code></pre>
<table>
<thead><tr><th>Symptom</th><th>Cause</th></tr></thead>
<tbody>
<tr><td>Service has no endpoints</td><td>Selector or label mismatch; Pods not Ready (probe failing)</td></tr>
<tr><td>Connection refused on the Service</td><td><code>targetPort</code> wrong, or app listening on localhost only</td></tr>
<tr><td>Name does not resolve</td><td>CoreDNS Pods down or <code>coredns</code> ConfigMap error; wrong namespace in the name</td></tr>
<tr><td>Works inside the cluster, not outside</td><td>Wrong Service type, Ingress rules, missing controller or firewall</td></tr>
<tr><td>Works from some Pods only</td><td>A NetworkPolicy, or a node-specific CNI problem</td></tr>
</tbody></table>
<p>Also check cluster add-ons: <code>kubectl -n kube-system get pods</code> should show CoreDNS, kube-proxy and the CNI as Running. <code>kubectl logs -n kube-system -l k8s-app=kube-dns</code> shows DNS errors.</p>
<p><strong>Common trap:</strong> an app bound to <code>127.0.0.1</code> inside the container looks healthy in logs but is unreachable through a Service. It must listen on <code>0.0.0.0</code>.</p>
"""),
    ], "quiz": [
        Q("A Pod is Pending and describe shows '0/3 nodes are available: 3 node(s) had untolerated taint'. What do you do?",
          ["Delete the Pod's logs", "Add a matching toleration to the Pod (or remove the taint)", "Restart kube-proxy", "Increase the Service port"], 1,
          "Pending with an untolerated taint means the scheduler found no node the Pod is allowed on. Add the toleration or adjust the taint."),
        Q("The last state of a container shows Reason: OOMKilled, Exit Code: 137. What is the right fix?",
          ["Fix the image name", "Raise the memory limit or reduce the application's memory use", "Add a NetworkPolicy", "Change the Service type"], 1,
          "The container exceeded its memory limit and was killed. Increase the limit or fix the leak."),
        Q("kubectl commands fail with 'connection refused' to the API server, and the cluster was kubeadm-built. Where do you look first?",
          ["The kube-apiserver static Pod manifest and its container with crictl", "kubectl get nodes", "The CoreDNS ConfigMap", "A Service named kubernetes"], 0,
          "With the API server down kubectl cannot help. Use crictl and the kubelet logs on the control plane node and check the manifest for errors."),
        Q("A worker shows NotReady. Which command shows why the kubelet is unhappy?",
          ["kubectl logs kubelet", "journalctl -u kubelet on that node", "kubectl get svc", "kubectl rollout status"], 1,
          "The kubelet is a systemd service on the node, so its journal holds the errors. kubectl logs only reads Pod logs."),
        Q("A Service's name resolves but connections are refused, and the Pod's own IP and port work. What is likely wrong?",
          ["CoreDNS is down", "The Service targetPort does not match the container port", "The node is out of disk", "RBAC denies the connection"], 1,
          "DNS works and the Pod works directly, so the Service forwards to a wrong target port."),
    ]},
    # ================================================================ CKAD
    {"title": AD, "lessons": [
        L("Building and managing container images", 8, """
<p>The CKAD expects you to understand how an application becomes an image and how that image is used in a Pod.</p>
<pre><code># Dockerfile
FROM python:3.13-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
USER 10001
CMD ["python", "app.py"]</code></pre>
<pre><code>docker build -t registry.example.com/shop/api:1.0 .
docker push registry.example.com/shop/api:1.0
# Podman or a tool such as buildah works the same way
podman build -t api:1.0 . &amp;&amp; podman save -o api.tar api:1.0</code></pre>
<p>Good practice the exam and real life share:</p>
<ul>
<li>Use small, pinned base images and <strong>multi-stage builds</strong> (build in one stage, copy only the result to a slim final stage).</li>
<li>Order layers so rarely-changing steps come first; this keeps the build cache effective.</li>
<li>Run as a <strong>non-root</strong> user, and never bake secrets into an image.</li>
<li>Tag with a version, not just <code>latest</code>.</li>
</ul>
<p>In a Pod, <code>command</code> overrides the image <strong>ENTRYPOINT</strong> and <code>args</code> overrides <strong>CMD</strong>:</p>
<pre><code>containers:
- name: app
  image: registry.example.com/shop/api:1.0
  imagePullPolicy: IfNotPresent      # Always | IfNotPresent | Never
  command: ["python"]                # replaces ENTRYPOINT
  args: ["app.py", "--port=8080"]    # replaces CMD</code></pre>
<p>For a private registry, create a Secret of type <code>docker-registry</code> and reference it in <code>imagePullSecrets</code>:</p>
<pre><code>kubectl create secret docker-registry regcred --docker-server=registry.example.com \\
  --docker-username=ci --docker-password='...'</code></pre>
<p><strong>Common trap:</strong> with the <code>:latest</code> tag (or no tag) the default pull policy is <code>Always</code>; with a specific tag it is <code>IfNotPresent</code>.</p>
"""),
        L("Multi-container Pods: init containers and sidecars", 8, """
<p>All containers in a Pod share the network namespace (they reach each other on <code>localhost</code>) and can share volumes. Well-known patterns:</p>
<table>
<thead><tr><th>Pattern</th><th>Purpose</th><th>Example</th></tr></thead>
<tbody>
<tr><td><strong>Init container</strong></td><td>Run to completion, in order, <em>before</em> the app starts</td><td>Wait for a database; fetch config</td></tr>
<tr><td><strong>Sidecar</strong></td><td>Runs alongside the app for its whole life</td><td>Log shipper, proxy, sync agent</td></tr>
<tr><td><strong>Ambassador</strong></td><td>Proxy for outgoing connections</td><td>Local proxy to a sharded database</td></tr>
<tr><td><strong>Adapter</strong></td><td>Normalise output for consumers</td><td>Convert app metrics to a standard format</td></tr>
</tbody></table>
<pre><code>apiVersion: v1
kind: Pod
metadata: { name: web }
spec:
  volumes:
  - name: logs
    emptyDir: {}
  initContainers:
  - name: wait-db
    image: busybox:1.36
    command: ["sh", "-c", "until nc -z db 5432; do sleep 2; done"]
  - name: log-shipper               # native sidecar: init container that keeps running
    image: busybox:1.36
    restartPolicy: Always
    command: ["sh", "-c", "tail -F /logs/app.log"]
    volumeMounts: [{ name: logs, mountPath: /logs }]
  containers:
  - name: app
    image: nginx:1.27
    volumeMounts: [{ name: logs, mountPath: /var/log/nginx }]</code></pre>
<p>Init containers must all succeed before the main containers start; if one fails, the Pod restarts it according to <code>restartPolicy</code>. Setting <code>restartPolicy: Always</code> on an init container makes it a
<strong>native sidecar</strong> (stable since Kubernetes 1.33): it starts first, stays running and shuts down after the app. Older clusters simply list the sidecar as a second regular container.</p>
<p><strong>Exam tip:</strong> view a specific container's logs with <code>kubectl logs POD -c CONTAINER</code>, init containers included.</p>
<p><strong>Common trap:</strong> a Pod stuck in <code>Init:0/1</code> means its init container has not completed; check <code>kubectl logs POD -c INIT_NAME</code>.</p>
"""),
        L("Jobs, CronJobs and choosing the right workload resource", 8, """
<p>Not everything runs forever. A <strong>Job</strong> runs Pods to completion; a <strong>CronJob</strong> creates Jobs on a schedule.</p>
<pre><code>kubectl create job report --image=busybox:1.36 -- sh -c 'echo done'
kubectl create cronjob nightly --image=busybox:1.36 --schedule="30 2 * * *" -- sh -c 'date'
kubectl create job manual-run --from=cronjob/nightly      # trigger a CronJob now</code></pre>
<pre><code>apiVersion: batch/v1
kind: Job
metadata: { name: batch-import }
spec:
  completions: 6            # total successful Pods needed
  parallelism: 2            # how many at once
  backoffLimit: 3           # retries before the Job fails
  activeDeadlineSeconds: 300
  ttlSecondsAfterFinished: 600
  template:
    spec:
      restartPolicy: Never   # a Job's Pods must use Never or OnFailure
      containers:
      - name: import
        image: busybox:1.36
        command: ["sh", "-c", "echo importing; sleep 5"]</code></pre>
<p>CronJob extras: <code>concurrencyPolicy</code> (<code>Allow</code>, <code>Forbid</code>, <code>Replace</code>), <code>startingDeadlineSeconds</code>, <code>successfulJobsHistoryLimit</code> and <code>suspend</code>. The schedule uses standard cron syntax (minute, hour, day of month, month, day of week).</p>
<table>
<thead><tr><th>I need to...</th><th>Use</th></tr></thead>
<tbody>
<tr><td>Run a web app with several identical replicas</td><td>Deployment</td></tr>
<tr><td>Run a database with stable identity and storage</td><td>StatefulSet</td></tr>
<tr><td>Run one agent on every node</td><td>DaemonSet</td></tr>
<tr><td>Do a one-off task and finish</td><td>Job</td></tr>
<tr><td>Do a task on a schedule</td><td>CronJob</td></tr>
</tbody></table>
<p><strong>Common trap:</strong> <code>restartPolicy: Always</code> (the Pod default) is not allowed in a Job template; set <code>Never</code> or <code>OnFailure</code>.</p>
"""),
    ], "quiz": [
        Q("In a Pod spec, what does the field args replace from the image?",
          ["ENTRYPOINT", "CMD", "WORKDIR", "USER"], 1,
          "command overrides the image ENTRYPOINT and args overrides CMD."),
        Q("What distinguishes an init container from a sidecar container?",
          ["Init containers share no network", "Init containers run to completion before the app starts; sidecars run alongside the app", "Sidecars cannot use volumes", "Init containers run only on control plane nodes"], 1,
          "Init containers run in sequence and must finish before main containers start. Sidecars keep running with the app."),
        Q("A Pod stays in Init:0/1. What is the best first step?",
          ["kubectl logs POD -c <init-container-name>", "Delete the Service", "Scale the Deployment to zero", "Reinstall kubectl"], 0,
          "Init:0/1 means the first init container has not completed, so look at its logs and exit status."),
        Q("Which restartPolicy values may a Job's Pod template use?",
          ["Always only", "Never or OnFailure", "Any value", "None; it must be omitted"], 1,
          "A Job's Pods are meant to finish, so Always is rejected. Use Never or OnFailure."),
        Q("A CronJob's runs sometimes overlap and the second run must be skipped if the first is still running. Which setting?",
          ["concurrencyPolicy: Forbid", "concurrencyPolicy: Allow", "backoffLimit: 0", "suspend: true"], 0,
          "Forbid skips a new run while the previous one is still running. Allow runs them concurrently and Replace swaps them."),
    ]},
    {"title": AP, "lessons": [
        L("Deployment strategies: rolling, blue/green and canary", 8, """
<p>How do you release a new version safely? Kubernetes supports several strategies with the primitives you already know.</p>
<table>
<thead><tr><th>Strategy</th><th>How</th><th>Trade-off</th></tr></thead>
<tbody>
<tr><td><strong>Rolling update</strong></td><td>Built-in: replace Pods gradually (<code>maxSurge</code>, <code>maxUnavailable</code>)</td><td>Simple; two versions run briefly; easy <code>rollout undo</code></td></tr>
<tr><td><strong>Recreate</strong></td><td>Stop all old Pods, then start new</td><td>Downtime; no version mixing</td></tr>
<tr><td><strong>Blue/green</strong></td><td>Run a full new copy (green) beside the old (blue); switch the Service selector</td><td>Instant switch and rollback; double the resources</td></tr>
<tr><td><strong>Canary</strong></td><td>Send a small share of traffic to the new version first</td><td>Low risk; needs extra work to split traffic</td></tr>
</tbody></table>
<h3>Blue/green with labels</h3>
<pre><code># two Deployments: web-blue (version: v1) and web-green (version: v2)
# the Service selects one version label
apiVersion: v1
kind: Service
metadata: { name: web }
spec:
  selector: { app: web, version: v1 }
  ports: [{ port: 80, targetPort: 8080 }]

# cut over:
kubectl patch svc web -p '{"spec":{"selector":{"app":"web","version":"v2"}}}'</code></pre>
<h3>Simple canary</h3>
<p>Run two Deployments that share the Service's selector label (<code>app: web</code>), with 9 Pods of v1 and 1 Pod of v2. The Service spreads requests across all matching Pods, so roughly 10% reach the canary.
Scale the canary up and the old one down as confidence grows. Finer traffic splitting by weight needs an Ingress controller or Gateway API with weighted backends, or a service mesh.</p>
<p><strong>Exam tip:</strong> know the rollout commands cold: <code>kubectl rollout status</code>, <code>history</code>, <code>undo</code>, <code>pause</code> and <code>resume</code>.</p>
"""),
        L("Helm: installing and managing packaged applications", 8, """
<p><strong>Helm</strong> is the package manager for Kubernetes. A <strong>chart</strong> is a package of templated manifests; a <strong>release</strong> is one installed instance of a chart; a <strong>repository</strong> hosts charts.</p>
<pre><code>helm repo add example https://charts.example.com      # the task gives you the real repo URL
helm repo update
helm search repo webapp

helm install web example/webapp -n shop --create-namespace \\
  --set replicaCount=3 --set service.type=ClusterIP
helm install web2 example/webapp -n shop -f my-values.yaml   # a values file
helm install web3 oci://registry.example.com/charts/webapp --version 1.4.0   # charts in an OCI registry

helm list -A                       # releases in all namespaces
helm status web -n shop
helm get values web -n shop        # what you overrode
helm upgrade web example/webapp -n shop --set replicaCount=5
helm history web -n shop
helm rollback web 1 -n shop        # back to revision 1
helm uninstall web -n shop</code></pre>
<ul>
<li>Values are layered: the chart's <code>values.yaml</code>, then <code>-f</code> files in order, then <code>--set</code> (highest priority).</li>
<li><code>helm template</code> renders manifests locally without installing; <code>helm install --dry-run</code> simulates an install against the cluster.</li>
<li><code>helm show values CHART</code> lists everything you can configure.</li>
<li>Helm keeps release state as Secrets in the release's namespace.</li>
<li><code>helm upgrade --install</code> installs if missing and upgrades if present, which is handy in pipelines.</li>
</ul>
<p>Create your own chart skeleton with <code>helm create mychart</code>: it generates <code>Chart.yaml</code>, <code>values.yaml</code> and a <code>templates/</code> directory using Go templates such as <code>{{ .Values.replicaCount }}</code>.</p>
<p><strong>Common trap:</strong> Helm release names are unique per namespace, and <code>helm list</code> only shows the current namespace unless you add <code>-A</code> or <code>-n</code>.</p>
"""),
        L("Kustomize: overlays without templates", 8, """
<p><strong>Kustomize</strong> customises plain YAML without templating and is built into kubectl (<code>kubectl apply -k</code>). You keep a <strong>base</strong> and add <strong>overlays</strong> per environment that patch it.</p>
<pre><code>app/
├── base/
│   ├── deployment.yaml
│   ├── service.yaml
│   └── kustomization.yaml
└── overlays/
    └── prod/
        ├── kustomization.yaml
        └── resources-patch.yaml</code></pre>
<pre><code># base/kustomization.yaml
resources:
  - deployment.yaml
  - service.yaml

# overlays/prod/kustomization.yaml
resources:
  - ../../base
namespace: shop-prod
namePrefix: prod-
labels:
  - pairs: { env: prod }   # replaces the deprecated commonLabels
images:
  - name: nginx
    newTag: "1.28"
replicas:
  - name: web
    count: 5
patches:
  - path: resources-patch.yaml</code></pre>
<pre><code>kubectl kustomize overlays/prod        # render to stdout, no changes
kubectl apply -k overlays/prod         # apply
kubectl delete -k overlays/prod</code></pre>
<p>Kustomize can also generate ConfigMaps and Secrets from literals or files (<code>configMapGenerator</code>), adding a content hash to the name so a change triggers a rollout of Pods that use it.</p>
<table>
<thead><tr><th></th><th>Helm</th><th>Kustomize</th></tr></thead>
<tbody>
<tr><td>Approach</td><td>Templates plus values</td><td>Patches over plain YAML</td></tr>
<tr><td>Packaging and versions</td><td>Charts, repos, releases, rollback</td><td>None; relies on Git</td></tr>
<tr><td>Built into kubectl</td><td>No (separate CLI)</td><td>Yes</td></tr>
</tbody></table>
<p><strong>Exam tip:</strong> the command is <code>kubectl apply -k DIRECTORY</code> (lowercase <code>-k</code>, not <code>-f</code>), and the directory must contain a <code>kustomization.yaml</code>.</p>
"""),
    ], "quiz": [
        Q("How do you switch all traffic from a blue Deployment to a green one instantly using only built-in objects?",
          ["Scale blue to zero and hope", "Change the Service selector to the green version's label", "Delete the Ingress", "Edit the node taints"], 1,
          "In blue/green both versions run; updating the Service selector moves all traffic at once, and switching back is a rollback."),
        Q("Which command shows what a Helm chart would create without installing it?",
          ["helm template RELEASE CHART", "helm list", "helm repo update", "helm uninstall"], 0,
          "helm template renders the manifests locally. helm install --dry-run is a similar preview."),
        Q("A Helm release needs to return to its previous configuration after a bad upgrade. Which command?",
          ["helm rollback RELEASE REVISION", "helm delete REVISION", "kubectl undo helm", "helm repo rollback"], 0,
          "helm rollback restores a release to an earlier revision from helm history."),
        Q("Which command applies a Kustomize overlay directory?",
          ["kubectl apply -f overlays/prod", "kubectl apply -k overlays/prod", "kubectl kustomize apply overlays/prod", "kubectl create -k overlays/prod --base"], 1,
          "kubectl apply -k builds the kustomization in that directory and applies the result."),
        Q("In a simple canary using one Service and two Deployments, how is the share of traffic to the canary controlled?",
          ["By the Service's weight field", "By the ratio of Pod replicas that match the Service selector", "By nodeSelector", "By the Deployment's maxSurge"], 1,
          "The Service balances across all matching Pods, so with 9 old and 1 new Pod about 10% of requests reach the canary. Precise weights need an ingress, Gateway or mesh."),
    ]},
    {"title": AO, "lessons": [
        L("Probes: liveness, readiness and startup", 9, """
<p>Kubernetes only knows a container is <em>running</em>, not that the app inside is <em>healthy</em>. Probes tell it.</p>
<table>
<thead><tr><th>Probe</th><th>Question</th><th>On failure</th></tr></thead>
<tbody>
<tr><td><strong>Liveness</strong></td><td>Is the app stuck or dead?</td><td>The kubelet <em>restarts</em> the container</td></tr>
<tr><td><strong>Readiness</strong></td><td>Can it serve traffic right now?</td><td>The Pod is <em>removed from Service endpoints</em>; no restart</td></tr>
<tr><td><strong>Startup</strong></td><td>Has a slow app finished starting?</td><td>Holds off the other probes; restarts if it never succeeds</td></tr>
</tbody></table>
<pre><code>containers:
- name: api
  image: myapi:2.1
  ports: [{ containerPort: 8080 }]
  startupProbe:
    httpGet: { path: /healthz, port: 8080 }
    failureThreshold: 30
    periodSeconds: 5
  readinessProbe:
    httpGet: { path: /ready, port: 8080 }
    initialDelaySeconds: 3
    periodSeconds: 5
  livenessProbe:
    httpGet: { path: /healthz, port: 8080 }
    periodSeconds: 10
    failureThreshold: 3</code></pre>
<p>Probe mechanisms: <code>httpGet</code> (2xx or 3xx is success), <code>tcpSocket</code> (port opens), <code>exec</code> (command exits 0) and <code>grpc</code>. Tuning fields: <code>initialDelaySeconds</code>, <code>periodSeconds</code>,
<code>timeoutSeconds</code>, <code>successThreshold</code>, <code>failureThreshold</code>.</p>
<pre><code>kubectl describe pod api-xxx | grep -A3 -i "liveness\\|readiness"
kubectl get pods            # READY 0/1 with Running status = readiness failing</code></pre>
<p><strong>Common trap:</strong> a too-aggressive liveness probe on a slow-starting app causes a restart loop that looks like a crash. Use a startup probe, or a longer <code>initialDelaySeconds</code>.</p>
<p><strong>Common trap:</strong> never point a liveness probe at a dependency such as the database. If the database is down, every Pod would restart for no gain.</p>
"""),
        L("Logs, metrics and debugging running applications", 8, """
<p>Kubernetes does not store logs long-term; it exposes what containers write to stdout and stderr. In the exam you read them with kubectl.</p>
<pre><code>kubectl logs web-7d4f                      # one Pod
kubectl logs web-7d4f -c sidecar           # a specific container
kubectl logs web-7d4f --previous           # the previous (crashed) instance
kubectl logs -f web-7d4f --tail=50         # follow the last 50 lines
kubectl logs -l app=web --all-containers   # by label
kubectl logs job/report                    # a Job's Pod</code></pre>
<p>Resource usage comes from <strong>metrics-server</strong>:</p>
<pre><code>kubectl top node
kubectl top pod -A --sort-by=memory
kubectl top pod web-7d4f --containers</code></pre>
<p>To investigate a running app:</p>
<pre><code>kubectl exec -it web-7d4f -- sh                  # shell inside
kubectl exec web-7d4f -- env | sort              # environment
kubectl port-forward pod/web-7d4f 8080:80        # test it from your machine
kubectl port-forward svc/web 8080:80
kubectl debug -it web-7d4f --image=busybox:1.36 --target=web   # when the image has no shell
kubectl get events --field-selector involvedObject.name=web-7d4f</code></pre>
<p>Useful output formats: <code>-o wide</code>, <code>-o yaml</code>, <code>-o jsonpath='{.items[*].metadata.name}'</code>, <code>-o custom-columns=NAME:.metadata.name,NODE:.spec.nodeName</code>, and <code>--sort-by</code>.</p>
<p><strong>Exam tip:</strong> tasks like "write the names of Pods using the most CPU to a file" combine <code>kubectl top</code> with <code>--sort-by</code> and shell redirection. Practise them; they are fast marks.</p>
<p><strong>Common trap:</strong> <code>kubectl logs</code> on a Deployment, Job or label picks a Pod for you, which may not be the one that failed. Name the Pod when it matters.</p>
"""),
        L("API versions and deprecations", 7, """
<p>Kubernetes APIs move through <strong>alpha</strong> (off by default), <strong>beta</strong> and <strong>stable (v1)</strong>. When a version is deprecated, it keeps working for a period and is then <strong>removed</strong>; manifests that use it break
after an upgrade. Famous removals: <code>extensions/v1beta1</code> and <code>networking.k8s.io/v1beta1</code> Ingress (removed in 1.22), <code>batch/v1beta1</code> CronJob (1.25),
and the <strong>PodSecurityPolicy</strong> (1.25, replaced by Pod Security Admission).</p>
<pre><code>kubectl api-resources                          # kinds, short names, API groups, namespaced?
kubectl api-versions                           # all group/versions the server offers
kubectl explain deployment --api-version=apps/v1
kubectl explain pod.spec.containers.resources  # field docs, offline</code></pre>
<p>When a manifest uses a removed version you see an error like <em>no matches for kind "CronJob" in version "batch/v1beta1"</em>. The fix is to change <code>apiVersion</code> to the current one and adjust fields that changed
(for example <code>Ingress</code> v1 needs <code>pathType</code> and a structured <code>backend.service</code>).</p>
<ul>
<li>The API server returns <strong>warnings</strong> when you use a deprecated API; read them.</li>
<li>Use <code>kubectl get cronjobs.v1.batch</code> or <code>--raw</code> calls to check which versions are served.</li>
<li>Read the deprecation guide in the Kubernetes docs before an upgrade; the exam allows the official documentation.</li>
</ul>
<p>Other maintenance you may be asked to do: <code>kubectl rollout restart deployment/web</code> to bounce Pods, <code>kubectl set resources</code>, and <code>kubectl label</code> / <code>annotate</code> to adjust metadata.</p>
<p><strong>Exam tip:</strong> <code>kubectl explain</code> with <code>--recursive</code> prints the whole field tree, a quick way to find a field name without leaving the terminal.</p>
"""),
    ], "quiz": [
        Q("A readiness probe on a Pod fails. What happens?",
          ["The container is restarted", "The Pod is removed from the Service's endpoints until the probe succeeds", "The Pod is deleted", "The node is cordoned"], 1,
          "Readiness controls traffic: a not-ready Pod receives no Service traffic, but it is not restarted."),
        Q("A slow application needs up to two minutes to start and keeps being restarted by its liveness probe. What is the best fix?",
          ["Remove all probes", "Add a startupProbe (or longer initial delay) so liveness waits for startup", "Increase replicas", "Use a NodePort"], 1,
          "A startup probe holds off liveness and readiness checks until the app has started, preventing premature restarts."),
        Q("Which command shows the logs of the previous, crashed instance of a container?",
          ["kubectl logs POD --previous", "kubectl describe logs POD", "kubectl get logs POD -p", "kubectl top POD"], 0,
          "--previous (or -p) prints logs from the prior container instance, which is vital for CrashLoopBackOff."),
        Q("Applying a manifest fails with 'no matches for kind CronJob in version batch/v1beta1'. What is the fix?",
          ["Install a CronJob controller", "Change apiVersion to batch/v1", "Add the kind to a ConfigMap", "Use a Deployment instead"], 1,
          "batch/v1beta1 CronJob was removed. Update apiVersion to the stable batch/v1."),
        Q("Which command lists the API resource kinds, their short names and whether they are namespaced?",
          ["kubectl explain", "kubectl api-resources", "kubectl cluster-info", "kubectl get --raw /healthz"], 1,
          "kubectl api-resources prints every resource kind with its short name, API group and scope."),
    ]},
    {"title": AE, "lessons": [
        L("Configuring applications with ConfigMaps and Secrets", 8, """
<p>The CKAD tests the whole path: create the object, then consume it from the Pod. Worth knowing precisely.</p>
<pre><code>kubectl create configmap web-config --from-literal=COLOR=blue --from-file=nginx.conf
kubectl create secret generic api-keys --from-literal=token=abc123
kubectl create secret tls site-tls --cert=tls.crt --key=tls.key
kubectl get secret api-keys -o jsonpath='{.data.token}' | base64 -d</code></pre>
<table>
<thead><tr><th>How you consume it</th><th>Syntax</th><th>Updates live?</th></tr></thead>
<tbody>
<tr><td>One key as env var</td><td><code>env[].valueFrom.configMapKeyRef</code> / <code>secretKeyRef</code></td><td>No</td></tr>
<tr><td>All keys as env vars</td><td><code>envFrom[].configMapRef</code> / <code>secretRef</code></td><td>No</td></tr>
<tr><td>As files</td><td><code>volumes[].configMap</code> / <code>secret</code> with <code>volumeMounts</code></td><td>Yes (after a delay)</td></tr>
<tr><td>One key as one file</td><td>Add <code>subPath</code> to the mount</td><td>No (subPath mounts do not update)</td></tr>
</tbody></table>
<pre><code>volumes:
- name: cfg
  configMap:
    name: web-config
    items:
    - key: nginx.conf
      path: default.conf       # file name inside the mount
volumeMounts:
- name: cfg
  mountPath: /etc/nginx/conf.d</code></pre>
<p>Mounting a volume over a directory <strong>hides everything that was already in that directory</strong> of the image. Use <code>subPath</code> to place a single file without hiding the others.</p>
<p>Secrets: values in the manifest's <code>data</code> field must be base64; <code>stringData</code> accepts plain text and the API converts it. Secret mounts use a RAM-backed filesystem on the node.
Types include <code>Opaque</code>, <code>kubernetes.io/tls</code> and <code>kubernetes.io/dockerconfigjson</code>.</p>
<p><strong>Common trap:</strong> base64 is not encryption. Treat anyone with <code>get secrets</code> permission as able to read the value.</p>
"""),
        L("ServiceAccounts and RBAC for applications", 8, """
<p>Pods authenticate to the API server with a <strong>ServiceAccount</strong>. Every namespace has a <code>default</code> one, and a Pod uses it unless you say otherwise. Give each app its own account with only the permissions it needs.</p>
<pre><code>kubectl create serviceaccount app-sa -n shop
kubectl create role cm-reader --verb=get,list --resource=configmaps -n shop
kubectl create rolebinding app-sa-cm --role=cm-reader --serviceaccount=shop:app-sa -n shop
kubectl auth can-i list configmaps -n shop --as=system:serviceaccount:shop:app-sa

# use it in a Pod
spec:
  serviceAccountName: app-sa
  automountServiceAccountToken: false     # opt out if the app never calls the API</code></pre>
<ul>
<li>Credentials are delivered as a short-lived, automatically rotated <strong>projected token</strong> mounted at <code>/var/run/secrets/kubernetes.io/serviceaccount</code>. Long-lived token Secrets are no longer created automatically. Get a short-lived token on demand with <code>kubectl create token app-sa</code> (add <code>--duration</code> to change its lifetime); only create a <code>kubernetes.io/service-account-token</code> Secret if you truly need a long-lived one.</li>
<li>The subject in a binding is written <code>--serviceaccount=NAMESPACE:NAME</code>.</li>
<li>Prefer namespaced <strong>Roles</strong> over ClusterRoles and avoid broad rules such as <code>*</code>.</li>
</ul>
<p>Authentication (who are you?) uses certificates, tokens or an external identity provider; authorization (what may you do?) is RBAC; <strong>admission controllers</strong> then validate or mutate the request.</p>
<p><strong>Exam tip:</strong> if a Pod gets "Forbidden" calling the API, check three things in order: which ServiceAccount it uses, which Role it is bound to, and the namespace of both.</p>
<p><strong>Common trap:</strong> a RoleBinding for a ServiceAccount in namespace A does nothing for a ServiceAccount with the same name in namespace B.</p>
"""),
        L("Security contexts and Pod Security Standards", 8, """
<p>A <strong>securityContext</strong> sets privilege and access controls on a Pod (applies to all containers) or an individual container (overrides the Pod's).</p>
<pre><code>spec:
  securityContext:                # Pod level
    runAsUser: 10001
    runAsGroup: 10001
    fsGroup: 2000                 # group ownership of mounted volumes
    runAsNonRoot: true
  containers:
  - name: app
    image: myapp:1.0
    securityContext:              # container level
      allowPrivilegeEscalation: false
      readOnlyRootFilesystem: true
      capabilities:
        drop: ["ALL"]
        add: ["NET_BIND_SERVICE"]</code></pre>
<p>Settings to know: <code>runAsUser</code>, <code>runAsNonRoot</code>, <code>fsGroup</code>, <code>readOnlyRootFilesystem</code>, <code>allowPrivilegeEscalation</code>, <code>privileged</code>, <code>capabilities</code> (container level only) and <code>seccompProfile</code>.
With a read-only root filesystem, give the app a writable <code>emptyDir</code> for temp files.</p>
<p><strong>Pod Security Admission</strong> replaced PodSecurityPolicy. You label a namespace with a level and a mode:</p>
<pre><code>kubectl label namespace shop \\
  pod-security.kubernetes.io/enforce=restricted \\
  pod-security.kubernetes.io/warn=restricted</code></pre>
<table>
<thead><tr><th>Level</th><th>Meaning</th></tr></thead>
<tbody>
<tr><td><code>privileged</code></td><td>Unrestricted</td></tr>
<tr><td><code>baseline</code></td><td>Blocks known privilege escalations (no privileged containers, hostNetwork and so on)</td></tr>
<tr><td><code>restricted</code></td><td>Hardened: non-root, no privilege escalation, dropped capabilities, seccomp profile</td></tr>
</tbody></table>
<p>Modes: <code>enforce</code> rejects violating Pods, <code>audit</code> records them, <code>warn</code> shows a warning to the user.</p>
<p><strong>Common trap:</strong> a Pod rejected in a <code>restricted</code> namespace is not a bug in the cluster; add the required securityContext fields to the Pod.</p>
"""),
        L("Resource management, CRDs and operators", 8, """
<p>Application teams share clusters, so resource rules matter.</p>
<pre><code>apiVersion: v1
kind: ResourceQuota
metadata: { name: team-quota, namespace: shop }
spec:
  hard:
    pods: "20"
    requests.cpu: "4"
    requests.memory: 8Gi
    limits.cpu: "8"
    limits.memory: 16Gi
---
apiVersion: v1
kind: LimitRange
metadata: { name: defaults, namespace: shop }
spec:
  limits:
  - type: Container
    default:        { cpu: 500m, memory: 256Mi }    # default limits
    defaultRequest: { cpu: 100m, memory: 128Mi }    # default requests
    max:            { cpu: "1", memory: 1Gi }</code></pre>
<p>A <strong>ResourceQuota</strong> caps the namespace total; when it covers CPU or memory, every Pod must declare requests and limits, or be given defaults by a LimitRange, or creation is rejected.
A <strong>LimitRange</strong> sets per-container defaults and bounds.</p>
<h3>Custom resources</h3>
<p>A <strong>CustomResourceDefinition (CRD)</strong> adds a new kind to the API. An <strong>operator</strong> is a controller that watches those objects and manages the application.</p>
<pre><code>kubectl get crd
kubectl explain backups.example.com.spec         # field docs for a CRD
kubectl get backups.example.com -n shop          # list custom objects

apiVersion: example.com/v1
kind: Backup
metadata: { name: nightly, namespace: shop }
spec: { schedule: "0 2 * * *", retention: 7 }</code></pre>
<p>As an app developer you usually create and read custom resources defined by someone else; use <code>kubectl api-resources</code> and <code>kubectl explain</code> to learn their fields.</p>
<p><strong>Common trap:</strong> a Pod rejected with "forbidden: exceeded quota" or "must specify limits" is hitting a ResourceQuota. Add resources to the Pod or ask for more quota.</p>
"""),
    ], "quiz": [
        Q("You mount a ConfigMap at /etc/nginx/conf.d and the image's default files in that directory disappear. Why?",
          ["Kubernetes deletes them on start", "Mounting a volume over a directory hides its existing contents", "The ConfigMap is immutable", "The Pod is not Ready"], 1,
          "A volume mounted over a path hides whatever the image had there. Use subPath to mount a single file without hiding the rest."),
        Q("Which is the correct way to name a ServiceAccount as the subject of a RoleBinding with kubectl?",
          ["--user=app-sa", "--serviceaccount=shop:app-sa", "--group=shop:app-sa", "--sa=app-sa"], 1,
          "ServiceAccount subjects are written NAMESPACE:NAME with the --serviceaccount flag."),
        Q("A namespace enforces the restricted Pod Security level. Which Pod setting is most likely to be required?",
          ["privileged: true", "runAsNonRoot: true with allowPrivilegeEscalation: false and dropped capabilities", "hostNetwork: true", "hostPath volumes"], 1,
          "The restricted level requires hardened settings: non-root, no privilege escalation, capabilities dropped and a seccomp profile."),
        Q("Which securityContext field can only be set at the container level, not the Pod level?",
          ["runAsUser", "fsGroup", "capabilities", "runAsNonRoot"], 2,
          "capabilities (add and drop) is a container-level field. runAsUser and runAsNonRoot work at both levels; fsGroup is Pod-level."),
        Q("A ResourceQuota limits requests.cpu in a namespace. You create a Pod with no CPU request and no LimitRange exists. What happens?",
          ["It is created with zero CPU", "Creation is rejected, because the Pod must specify the request the quota tracks", "It is created on the control plane", "The quota is ignored"], 1,
          "When a quota covers a resource, Pods must declare it (or get a default from a LimitRange), or the API server rejects them."),
    ]},
]

TECHNIQUE = L("Exam-day technique for the CKA and CKAD", 8, """
<p>Both exams are <strong>performance-based</strong>: you solve tasks at a real command line in a remote desktop, against one or more clusters, under a time limit (about two hours; confirm in the current Candidate Handbook).
Knowing Kubernetes is half the job. Speed and accuracy are the other half.</p>
<h3>Set up in the first minute</h3>
<pre><code>alias k=kubectl
export do="--dry-run=client -o yaml"
export now="--force --grace-period=0"
source &lt;(kubectl completion bash) &amp;&amp; complete -F __start_kubectl k

# ~/.vimrc
set tabstop=2 shiftwidth=2 expandtab</code></pre>
<p>Often <code>k</code> and bash completion are already configured; check before you spend time. Indentation is YAML: use spaces, not tabs.</p>
<h3>Work the way experts do</h3>
<ul>
<li><strong>Switch context first.</strong> Every task states a context command (<code>kubectl config use-context ...</code>). Run it every time and check the namespace.</li>
<li><strong>Generate, do not type.</strong> <code>k run web --image=nginx $do &gt; pod.yaml</code>, then edit. The same works for <code>create deployment</code>, <code>job</code>, <code>cronjob</code>, <code>expose</code> and <code>create role</code>.</li>
<li><strong>Use the docs.</strong> The official Kubernetes documentation is allowed in the exam browser, so learn to search it fast; <code>kubectl explain</code> is even quicker. Helm docs are available for tasks that use Helm.</li>
<li><strong>Verify every answer.</strong> After you create a thing, run <code>get</code> or <code>describe</code> to confirm it works (the Pod is Running, the Service has endpoints).</li>
<li><strong>Triage by weight.</strong> Each task shows its marks. Skip a long low-value task, flag it and return if time allows.</li>
<li>Pods that you must replace: <code>k replace --force -f pod.yaml</code>.</li>
</ul>
<table>
<thead><tr><th>Task type</th><th>Fast approach</th></tr></thead>
<tbody>
<tr><td>Create a resource</td><td>Imperative command with <code>$do</code>, edit, apply</td></tr>
<tr><td>Fix a broken thing</td><td><code>describe</code>, then <code>logs</code>, then fix the YAML</td></tr>
<tr><td>Back up etcd or upgrade a node</td><td>Copy commands from the docs; paste carefully</td></tr>
<tr><td>Write output to a file</td><td><code>kubectl ... -o jsonpath=... &gt; /path/file</code>, then <code>cat</code> to check it</td></tr>
</tbody></table>
<p>The exam environment tracks a recent Kubernetes minor release, so read what the Linux Foundation says about the version and allowed resources before your exam date.
Registering normally includes access to an exam simulator; use it, because it is intentionally harder than the real thing.</p>
<p><strong>Common trap:</strong> doing a task correctly in the wrong cluster or namespace earns zero. Read the task header every time.</p>
""")

READINESS = L("Check your readiness", 6, """
<p>You have worked through the domains of both exams. Before you book, find out where you really stand.</p>
<h3>Step 1: take the free readiness check</h3>
<p>The free readiness check is 15 questions in 20 minutes, drawn across all the exam domains, with an overall score and a breakdown by domain. Choose the exam you are preparing for:</p>
<ul>
<li><a href="/mock-tests/kubernetes-cka">Certified Kubernetes Administrator (CKA) mock tests</a></li>
<li><a href="/mock-tests/kubernetes-ckad">Certified Kubernetes Application Developer (CKAD) mock tests</a></li>
</ul>
<p>Open the pack and choose <strong>Free readiness check</strong>.</p>
<h3>Step 2: turn the result into a study plan</h3>
<p>This course uses the same domain names as the mock tests, so a weak domain points straight to a course section. For the CKA these are
<em>Storage</em>, <em>Workloads and Scheduling</em>, <em>Services and Networking</em>, <em>Cluster Architecture, Installation and Configuration</em> and <em>Troubleshooting</em>. For the CKAD they are
<em>Application Design and Build</em>, <em>Application Deployment</em>, <em>Application Observability and Maintenance</em>, <em>Application Environment, Configuration and Security</em> and <em>Services and Networking</em>.
Revisit that section, redo its quiz, then retake the check.</p>
<h3>Step 3: practise under pressure</h3>
<p>The mock tests are timed and explained question by question. Because the real exams are hands-on, also rebuild each example in this course on a practice cluster, with a timer running, until
the commands come without looking. Book the exam when your practice scores stay consistently above the pass mark and you can finish tasks with time to spare, not after one lucky run.</p>
""")

SECTIONS.append({"title": "Check your readiness", "lessons": [TECHNIQUE, READINESS]})

SPEC = {
    "slug": SLUG,
    "title": "Kubernetes Essentials for CKA and CKAD",
    "category_slug": "devops",
    "copy": COPY,
    "sections": SECTIONS,
    "certifications": CERT_SLUGS,
    "stage": "Exam prep",
}


async def main() -> None:
    await build_course(SPEC)


if __name__ == "__main__":
    asyncio.run(main())
