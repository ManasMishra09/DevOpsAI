
const MAX_RECENT_REQUESTS = 20;

const metrics = {
  startedAt: Date.now(),
  totalRequests: 0,
  successfulRequests: 0,
  clientErrors: 0,
  serverErrors: 0,
  totalResponseTimeMs: 0,
  statusCodes: {},
  recentRequests: []
};

// Record each completed HTTP request
const recordRequest = (statusCode, durationMs, requestDetails = {}) => {
  metrics.totalRequests += 1;
  metrics.totalResponseTimeMs += durationMs;

  metrics.statusCodes[statusCode] =
    (metrics.statusCodes[statusCode] || 0) + 1;

  if (statusCode >= 500) {
    metrics.serverErrors += 1;
  } else if (statusCode >= 400) {
    metrics.clientErrors += 1;
  } else {
    metrics.successfulRequests += 1;
  }

  // Store recent request activity
  metrics.recentRequests.unshift({
    requestId: requestDetails.requestId || "N/A",
    method: requestDetails.method || "UNKNOWN",
    path: requestDetails.path || "UNKNOWN",
    statusCode,
    durationMs,
    timestamp: new Date().toISOString()
  });

  // Keep only the latest 20 requests
  if (metrics.recentRequests.length > MAX_RECENT_REQUESTS) {
    metrics.recentRequests.pop();
  }
};

// Return current application metrics
const getMetrics = () => {
  const memory = process.memoryUsage();

  return {
    requests: {
      total: metrics.totalRequests,
      successful: metrics.successfulRequests,
      clientErrors: metrics.clientErrors,
      serverErrors: metrics.serverErrors,
      averageResponseTimeMs:
        metrics.totalRequests > 0
          ? Number(
              (
                metrics.totalResponseTimeMs /
                metrics.totalRequests
              ).toFixed(2)
            )
          : 0,
      statusCodes: { ...metrics.statusCodes }
    },

    recentRequests: [...metrics.recentRequests],

    uptime: {
      seconds: Math.floor(process.uptime()),
      startedAt: new Date(metrics.startedAt).toISOString()
    },

    memory: {
      rssMB: Number((memory.rss / 1024 / 1024).toFixed(2)),
      heapUsedMB: Number(
        (memory.heapUsed / 1024 / 1024).toFixed(2)
      ),
      heapTotalMB: Number(
        (memory.heapTotal / 1024 / 1024).toFixed(2)
      ),
      externalMB: Number(
        (memory.external / 1024 / 1024).toFixed(2)
      )
    }
  };
};

module.exports = {
  recordRequest,
  getMetrics
};
