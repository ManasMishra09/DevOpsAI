
const k8s = require("@kubernetes/client-node");

// Use the configured DevOpsAI namespace.
const NAMESPACE = process.env.KUBERNETES_NAMESPACE || "devopsai";

// Restrict access to DevOpsAI application Pods.
const ALLOWED_POD_PREFIXES = [
    "devopsai-backend-",
    "devopsai-frontend-",
];

// Resource limits for log retrieval.
const DEFAULT_TAIL_LINES = 100;
const MAX_TAIL_LINES = 200;
const MAX_LOG_BYTES = 100 * 1024;

let coreV1Api = null;

/**
 * Initialize Kubernetes API access.
 */
function getKubernetesClient() {
    if (coreV1Api) {
        return coreV1Api;
    }

    const kubeConfig = new k8s.KubeConfig();

    if (process.env.KUBERNETES_SERVICE_HOST) {
        kubeConfig.loadFromCluster();
    } else {
        throw new Error(
            "Kubernetes API access is only available inside the cluster."
        );
    }

    coreV1Api = kubeConfig.makeApiClient(k8s.CoreV1Api);

    return coreV1Api;
}

/**
 * Validate whether a Pod belongs to DevOpsAI.
 */
function isAllowedPod(podName) {
    return (
        typeof podName === "string" &&
        ALLOWED_POD_PREFIXES.some((prefix) =>
            podName.startsWith(prefix)
        ) &&
        /^[a-z0-9]([-a-z0-9]*[a-z0-9])?$/.test(podName)
    );
}

/**
 * Extract safe diagnostic information from container status.
 */
function getContainerDiagnostics(containerStatus) {
    const state = containerStatus.state || {};
    const lastState = containerStatus.lastState || {};

    let currentState = "Unknown";

    if (state.running) {
        currentState = "Running";
    } else if (state.waiting) {
        currentState = "Waiting";
    } else if (state.terminated) {
        currentState = "Terminated";
    }

    const lastTermination = lastState.terminated || null;

    return {
        name: containerStatus.name,
        ready: containerStatus.ready,
        restartCount: containerStatus.restartCount || 0,
        currentState,
        waitingReason: state.waiting?.reason || null,
        waitingMessage: state.waiting?.message || null,
        lastTermination: lastTermination
            ? {
                  reason: lastTermination.reason || "Unknown",
                  exitCode: lastTermination.exitCode,
                  message: lastTermination.message || null,
                  startedAt: lastTermination.startedAt || null,
                  finishedAt: lastTermination.finishedAt || null,
              }
            : null,
    };
}

/**
 * List DevOpsAI Pods with container diagnostics.
 */
async function listPods() {
    const api = getKubernetesClient();

    const response = await api.listNamespacedPod({
        namespace: NAMESPACE,
        labelSelector: "app in (devopsai-backend,devopsai-frontend)",
        limit: 50,
    });

    return (response.items || [])
        .filter((pod) => isAllowedPod(pod.metadata?.name))
        .map((pod) => {
            const containerStatuses =
                pod.status?.containerStatuses || [];

            return {
                name: pod.metadata.name,
                namespace: pod.metadata.namespace,
                phase: pod.status?.phase || "Unknown",
                ready:
                    containerStatuses.length > 0 &&
                    containerStatuses.every(
                        (container) => container.ready
                    ),
                containers: (pod.spec?.containers || []).map(
                    (container) => container.name
                ),
                restartCount: containerStatuses.reduce(
                    (total, container) =>
                        total + (container.restartCount || 0),
                    0
                ),
                containerDiagnostics: containerStatuses.map(
                    getContainerDiagnostics
                ),
            };
        });
}

/**
 * Retrieve bounded logs from an approved DevOpsAI Pod.
 */
async function getPodLogs(podName, options = {}) {
    if (!isAllowedPod(podName)) {
        throw new Error("Access to this Pod is not allowed.");
    }

    const requestedLines = Number(options.tailLines);

    const tailLines = Number.isInteger(requestedLines)
        ? Math.min(
              Math.max(requestedLines, 1),
              MAX_TAIL_LINES
          )
        : DEFAULT_TAIL_LINES;

    const api = getKubernetesClient();

    const response = await api.readNamespacedPodLog({
        name: podName,
        namespace: NAMESPACE,
        tailLines,
        limitBytes: MAX_LOG_BYTES,
        timestamps: true,
        follow: false,
    });

    return {
        podName,
        namespace: NAMESPACE,
        tailLines,
        logs: String(response || "").slice(0, MAX_LOG_BYTES),
    };
}

module.exports = {
    listPods,
    getPodLogs,
};
