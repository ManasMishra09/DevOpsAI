
"use client";

import { useCallback, useEffect, useState } from "react";
import API_BASE_URL from "@/lib/api";

type MetricsData = {
  success: boolean;
  service: string;
  timestamp: string;
  database: {
    status: string;
    readyState: number;
  };
  metrics: {
    requests: {
      total: number;
      successful: number;
      clientErrors: number;
      serverErrors: number;
      averageResponseTimeMs: number;
      statusCodes: Record<string, number>;
    };
    recentRequests: {
      requestId: string;
      method: string;
      path: string;
      statusCode: number;
      durationMs: number;
      timestamp: string;
    }[];
    uptime: {
      seconds: number;
      startedAt: string;
    };
    memory: {
      rssMB: number;
      heapUsedMB: number;
      heapTotalMB: number;
      externalMB: number;
    };
  };
};

type HealthData = {
  success: boolean;
  status: "healthy" | "degraded" | "unhealthy";
  service: string;
  timestamp: string;
  uptime: number;
  database: {
    status: string;
  };
  checks: {
    averageResponseTimeMs: number;
    maxResponseTimeMs: number;
    serverErrorRate: number;
    maxServerErrorRate: number;
  };
  alerts: {
    code: string;
    severity: "warning" | "critical";
    message: string;
    currentValue?: number;
    threshold?: number;
  }[];
};

export default function MonitoringPage() {
  const [data, setData] = useState<MetricsData | null>(null);
  const [health, setHealth] = useState<HealthData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const fetchMetrics = useCallback(async () => {
    try {
      setRefreshing(true);

      const [metricsResponse, healthResponse] = await Promise.all([
        fetch(`${API_BASE_URL}/api/metrics`, {
          cache: "no-store",
        }),
        fetch(`${API_BASE_URL}/api/health`, {
          cache: "no-store",
        }),
      ]);

      if (!metricsResponse.ok) {
        throw new Error(
          `Metrics request failed with status ${metricsResponse.status}`
        );
      }

      const metricsResult: MetricsData = await metricsResponse.json();

      // Health can return HTTP 503 when the service is unhealthy.
      // Its JSON response still contains useful monitoring information.
      const healthResult: HealthData = await healthResponse.json();

      if (!metricsResult.success) {
        throw new Error("Unable to retrieve monitoring metrics.");
      }

      setData(metricsResult);
      setHealth(healthResult);
      setError("");
      setLastUpdated(new Date());
    } catch (err) {
      console.error("Monitoring fetch error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to connect to the monitoring service."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const initialFetch = setTimeout(() => {
      fetchMetrics();
    }, 0);

    const interval = setInterval(() => {
      fetchMetrics();
    }, 30000);

    return () => {
      clearTimeout(initialFetch);
      clearInterval(interval);
    };
  }, [fetchMetrics]);

  const requests = data?.metrics.requests;
  const memory = data?.metrics.memory;
  const uptime = data?.metrics.uptime;
  const databaseConnected = data?.database.readyState === 1;

  const totalRequests = requests?.total ?? 0;
  const successfulRequests = requests?.successful ?? 0;
  const clientErrors = requests?.clientErrors ?? 0;
  const serverErrors = requests?.serverErrors ?? 0;

  const successRate =
    totalRequests > 0
      ? (successfulRequests / totalRequests) * 100
      : 0;

  const clientErrorRate =
    totalRequests > 0
      ? (clientErrors / totalRequests) * 100
      : 0;

  const serverErrorRate =
    totalRequests > 0
      ? (serverErrors / totalRequests) * 100
      : 0;

  const heapUsage =
    memory && memory.heapTotalMB > 0
      ? (memory.heapUsedMB / memory.heapTotalMB) * 100
      : 0;

  const serviceStatus =
    health?.status ??
    (databaseConnected ? "healthy" : "unhealthy");

  const statusStyles = {
    healthy: {
      text: "Healthy",
      color: "text-emerald-400",
      background: "bg-emerald-500/10",
      border: "border-emerald-500/30",
      dot: "bg-emerald-400",
    },
    degraded: {
      text: "Degraded",
      color: "text-amber-400",
      background: "bg-amber-500/10",
      border: "border-amber-500/30",
      dot: "bg-amber-400",
    },
    unhealthy: {
      text: "Unhealthy",
      color: "text-red-400",
      background: "bg-red-500/10",
      border: "border-red-500/30",
      dot: "bg-red-400",
    },
  };

  const currentStatus = statusStyles[serviceStatus];

  const formatUptime = (seconds: number) => {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);

    return `${days}d ${hours}h ${minutes}m`;
  };

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString();
  };

  const formatDateTime = (date: Date | null) => {
    return date ? date.toLocaleTimeString() : "--";
  };

  const getStatusColor = (statusCode: number) => {
    if (statusCode >= 500) return "text-red-400 bg-red-500/10";
    if (statusCode >= 400) return "text-amber-400 bg-amber-500/10";
    if (statusCode >= 200 && statusCode < 300)
      return "text-emerald-400 bg-emerald-500/10";

    return "text-slate-400 bg-slate-500/10";
  };

  const getMethodColor = (method: string) => {
    const colors: Record<string, string> = {
      GET: "text-emerald-400",
      POST: "text-blue-400",
      PUT: "text-amber-400",
      PATCH: "text-purple-400",
      DELETE: "text-red-400",
    };

    return colors[method.toUpperCase()] ?? "text-slate-400";
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#080d19] p-8 text-white">
        <div className="mx-auto max-w-7xl">
          <div className="animate-pulse space-y-6">
            <div className="h-8 w-64 rounded bg-slate-800" />
            <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="h-32 rounded-xl border border-slate-800 bg-[#111827]"
                />
              ))}
            </div>
            <div className="h-64 rounded-xl bg-[#111827]" />
          </div>
          <p className="mt-6 text-sm text-slate-400">
            Loading monitoring data...
          </p>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#080d19] p-4 text-white sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="mb-2 text-sm font-medium text-blue-400">
              DEVOPSAI / OBSERVABILITY
            </p>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              System Monitoring
            </h1>
            <p className="mt-2 text-sm text-slate-400">
              Real-time application health, performance and reliability.
            </p>
          </div>

          <button
            onClick={fetchMetrics}
            disabled={refreshing}
            className="flex items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-medium transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span className={refreshing ? "animate-spin" : ""}>↻</span>
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {/* Error message */}
        {error && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
            <p className="font-semibold">Monitoring connection issue</p>
            <p className="mt-1">{error}</p>
          </div>
        )}

        {/* Overall service status */}
        <section
          className={`rounded-2xl border ${currentStatus.border} ${currentStatus.background} p-5 sm:p-6`}
        >
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm text-slate-400">
                Overall service status
              </p>

              <div className="mt-2 flex items-center gap-3">
                <span
                  className={`h-3 w-3 rounded-full ${currentStatus.dot} ${
                    serviceStatus === "healthy" ? "animate-pulse" : ""
                  }`}
                />

                <h2 className={`text-2xl font-bold ${currentStatus.color}`}>
                  {currentStatus.text}
                </h2>
              </div>

              <p className="mt-2 text-sm text-slate-400">
                {health?.service ?? data?.service ?? "DevOpsAI Backend"}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:min-w-64">
              <div>
                <p className="text-xs text-slate-400">Database</p>
                <p
                  className={`mt-1 font-semibold ${
                    databaseConnected
                      ? "text-emerald-400"
                      : "text-red-400"
                  }`}
                >
                  {databaseConnected ? "Connected" : "Disconnected"}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-400">Active alerts</p>
                <p
                  className={`mt-1 font-semibold ${
                    (health?.alerts.length ?? 0) > 0
                      ? "text-amber-400"
                      : "text-emerald-400"
                  }`}
                >
                  {health?.alerts.length ?? 0}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Active alerts */}
        <Panel
          title="Active Alerts"
          description="Conditions detected by backend health checks"
          right={
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                (health?.alerts.length ?? 0) > 0
                  ? "bg-amber-500/10 text-amber-400"
                  : "bg-emerald-500/10 text-emerald-400"
              }`}
            >
              {health?.alerts.length ?? 0} active
            </span>
          }
        >
          {!health ? (
            <p className="text-sm text-slate-400">
              Health information is currently unavailable.
            </p>
          ) : health.alerts.length === 0 ? (
            <div className="flex items-center gap-3 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-4">
              <span className="text-xl text-emerald-400">✓</span>
              <div>
                <p className="text-sm font-semibold text-emerald-400">
                  No active alerts
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  All monitored conditions are within their configured
                  thresholds.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {health.alerts.map((alert, index) => (
                <div
                  key={`${alert.code}-${index}`}
                  className={`rounded-lg border p-4 ${
                    alert.severity === "critical"
                      ? "border-red-500/30 bg-red-500/5"
                      : "border-amber-500/30 bg-amber-500/5"
                  }`}
                >
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                    <div className="flex gap-3">
                      <span
                        className={`mt-0.5 text-lg ${
                          alert.severity === "critical"
                            ? "text-red-400"
                            : "text-amber-400"
                        }`}
                      >
                        {alert.severity === "critical" ? "!" : "⚠"}
                      </span>

                      <div>
                        <p className="text-sm font-semibold text-white">
                          {alert.code.replaceAll("_", " ")}
                        </p>
                        <p className="mt-1 text-sm text-slate-400">
                          {alert.message}
                        </p>

                        {alert.currentValue !== undefined &&
                          alert.threshold !== undefined && (
                            <p className="mt-2 text-xs text-slate-500">
                              Current: {alert.currentValue} | Threshold:{" "}
                              {alert.threshold}
                            </p>
                          )}
                      </div>
                    </div>

                    <span
                      className={`w-fit rounded-full px-3 py-1 text-xs font-bold uppercase ${
                        alert.severity === "critical"
                          ? "bg-red-500/10 text-red-400"
                          : "bg-amber-500/10 text-amber-400"
                      }`}
                    >
                      {alert.severity}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>

        {/* Key metrics */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            title="Total Requests"
            value={totalRequests.toLocaleString()}
            subtitle="Since backend startup"
            icon="↗"
            iconColor="text-blue-400"
          />

          <MetricCard
            title="Avg Response Time"
            value={`${requests?.averageResponseTimeMs ?? 0} ms`}
            subtitle={`Threshold: ${health?.checks.maxResponseTimeMs ?? 1000} ms`}
            icon="◷"
            iconColor="text-purple-400"
          />

          <MetricCard
            title="Backend Uptime"
            value={uptime ? formatUptime(uptime.seconds) : "--"}
            subtitle="Time since last restart"
            icon="◉"
            iconColor="text-emerald-400"
          />

          <MetricCard
            title="Memory Usage"
            value={`${memory?.rssMB ?? 0} MB`}
            subtitle="Resident set size"
            icon="▦"
            iconColor="text-amber-400"
          />
        </section>

        {/* Health checks */}
        <Panel
          title="Health Checks"
          description="Current measurements compared with configured thresholds"
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <HealthCheckCard
              title="Average Response Time"
              value={`${health?.checks.averageResponseTimeMs ?? 0} ms`}
              threshold={`${health?.checks.maxResponseTimeMs ?? 1000} ms`}
              healthy={
                (health?.checks.averageResponseTimeMs ?? 0) <=
                (health?.checks.maxResponseTimeMs ?? 1000)
              }
            />

            <HealthCheckCard
              title="Server Error Rate"
              value={`${health?.checks.serverErrorRate ?? 0}%`}
              threshold={`${health?.checks.maxServerErrorRate ?? 5}%`}
              healthy={
                (health?.checks.serverErrorRate ?? 0) <=
                (health?.checks.maxServerErrorRate ?? 5)
              }
            />

            <HealthCheckCard
              title="MongoDB Connection"
              value={databaseConnected ? "Connected" : "Disconnected"}
              threshold="Required: Connected"
              healthy={databaseConnected}
            />
          </div>
        </Panel>

        {/* Request statistics */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Panel
            title="Request Statistics"
            description="Distribution of API request outcomes"
          >
            <div className="space-y-5">
              <ProgressStat
                label="Successful Requests"
                count={successfulRequests}
                percentage={successRate}
                color="bg-emerald-500"
              />

              <ProgressStat
                label="Client Errors (4xx)"
                count={clientErrors}
                percentage={clientErrorRate}
                color="bg-amber-500"
              />

              <ProgressStat
                label="Server Errors (5xx)"
                count={serverErrors}
                percentage={serverErrorRate}
                color="bg-red-500"
              />
            </div>
          </Panel>

          {/* Database health */}
          <Panel
            title="Database Health"
            description="MongoDB Atlas connection status"
          >
            <div className="flex items-center gap-4 rounded-xl border border-slate-800 bg-slate-900/60 p-4">
              <div
                className={`flex h-12 w-12 items-center justify-center rounded-xl text-2xl ${
                  databaseConnected
                    ? "bg-emerald-500/10 text-emerald-400"
                    : "bg-red-500/10 text-red-400"
                }`}
              >
                ◈
              </div>

              <div className="flex-1">
                <p className="font-semibold text-white">MongoDB Atlas</p>
                <p className="mt-1 text-xs text-slate-400">
                  Database connection
                </p>
              </div>

              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  databaseConnected
                    ? "bg-emerald-500/10 text-emerald-400"
                    : "bg-red-500/10 text-red-400"
                }`}
              >
                {databaseConnected ? "Connected" : "Disconnected"}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-4">
              <InfoTile
                label="Connection State"
                value={String(data?.database.readyState ?? "Unknown")}
              />
              <InfoTile
                label="Database Status"
                value={health?.database.status ?? "Unknown"}
              />
            </div>
          </Panel>
        </div>

        {/* Memory performance */}
        <Panel
          title="Memory Performance"
          description="Node.js process memory utilization"
        >
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <InfoTile
              label="RSS Memory"
              value={`${memory?.rssMB ?? 0} MB`}
            />
            <InfoTile
              label="Heap Used"
              value={`${memory?.heapUsedMB ?? 0} MB`}
            />
            <InfoTile
              label="Heap Total"
              value={`${memory?.heapTotalMB ?? 0} MB`}
            />
            <InfoTile
              label="External Memory"
              value={`${memory?.externalMB ?? 0} MB`}
            />
          </div>

          <div className="mt-6">
            <div className="mb-2 flex justify-between text-sm">
              <span className="text-slate-400">Heap Utilization</span>
              <span className="font-medium text-white">
                {heapUsage.toFixed(1)}%
              </span>
            </div>

            <div className="h-2 overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-blue-500 transition-all"
                style={{
                  width: `${Math.min(heapUsage, 100)}%`,
                }}
              />
            </div>
          </div>
        </Panel>

        {/* HTTP status codes */}
        <Panel
          title="HTTP Status Codes"
          description="Distribution of responses by status code"
        >
          {Object.keys(requests?.statusCodes ?? {}).length === 0 ? (
            <p className="text-sm text-slate-400">
              No HTTP status code data available yet.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {Object.entries(requests?.statusCodes ?? {}).map(
                ([code, count]) => (
                  <div
                    key={code}
                    className="rounded-xl border border-slate-800 bg-slate-900/60 p-4"
                  >
                    <span
                      className={`inline-block rounded-md px-2 py-1 text-sm font-bold ${getStatusColor(
                        Number(code)
                      )}`}
                    >
                      {code}
                    </span>
                    <p className="mt-3 text-2xl font-bold text-white">
                      {count}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">Responses</p>
                  </div>
                )
              )}
            </div>
          )}
        </Panel>

        {/* Recent API requests */}
        <Panel
          title="Recent API Requests"
          description="Latest recorded backend requests"
          right={
            <span className="text-xs text-slate-500">
              Latest {data?.metrics.recentRequests.length ?? 0} requests
            </span>
          }
        >
          {!data?.metrics.recentRequests.length ? (
            <p className="text-sm text-slate-400">
              No recent requests recorded.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-800 text-xs text-slate-500">
                    <th className="px-3 py-3 font-medium">Method</th>
                    <th className="px-3 py-3 font-medium">Endpoint</th>
                    <th className="px-3 py-3 font-medium">Status</th>
                    <th className="px-3 py-3 font-medium">Duration</th>
                    <th className="px-3 py-3 font-medium">Request ID</th>
                    <th className="px-3 py-3 font-medium">Time</th>
                  </tr>
                </thead>

                <tbody>
                  {data.metrics.recentRequests.map((request) => (
                    <tr
                      key={request.requestId}
                      className="border-b border-slate-800/70 transition hover:bg-slate-800/30"
                    >
                      <td
                        className={`px-3 py-3 font-semibold ${getMethodColor(
                          request.method
                        )}`}
                      >
                        {request.method}
                      </td>

                      <td className="max-w-56 truncate px-3 py-3 text-slate-300">
                        {request.path}
                      </td>

                      <td className="px-3 py-3">
                        <span
                          className={`rounded-md px-2 py-1 text-xs font-semibold ${getStatusColor(
                            request.statusCode
                          )}`}
                        >
                          {request.statusCode}
                        </span>
                      </td>

                      <td className="px-3 py-3 text-slate-300">
                        {request.durationMs} ms
                      </td>

                      <td className="max-w-32 truncate px-3 py-3 font-mono text-xs text-slate-500">
                        {request.requestId}
                      </td>

                      <td className="px-3 py-3 text-slate-400">
                        {formatTime(request.timestamp)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        {/* Footer */}
        <div className="flex flex-col justify-between gap-2 border-t border-slate-800 pt-5 text-xs text-slate-500 sm:flex-row">
          <p>DevOpsAI Monitoring Dashboard</p>
          <div className="flex flex-wrap gap-4">
            <span>Auto-refresh: 30 seconds</span>
            <span>Last updated: {formatDateTime(lastUpdated)}</span>
          </div>
        </div>
      </div>
    </main>
  );
}

/* Reusable components */

function MetricCard({
  title,
  value,
  subtitle,
  icon,
  iconColor,
}: {
  title: string;
  value: string;
  subtitle: string;
  icon: string;
  iconColor: string;
}) {
  return (
    <div className="rounded-xl border border-slate-800 bg-[#111827] p-5 transition hover:border-slate-700">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-400">{title}</p>
        <span className={`text-xl ${iconColor}`}>{icon}</span>
      </div>

      <p className="mt-4 text-2xl font-bold text-white">{value}</p>
      <p className="mt-2 text-xs text-slate-500">{subtitle}</p>
    </div>
  );
}

function Panel({
  title,
  description,
  right,
  children,
}: {
  title: string;
  description?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-slate-800 bg-[#111827] p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold text-white">{title}</h3>
          {description && (
            <p className="mt-1 text-xs text-slate-500">{description}</p>
          )}
        </div>
        {right}
      </div>

      {children}
    </section>
  );
}

function ProgressStat({
  label,
  count,
  percentage,
  color,
}: {
  label: string;
  count: number;
  percentage: number;
  color: string;
}) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3">
        <span className="text-sm text-slate-300">{label}</span>
        <span className="text-sm font-medium text-white">
          {count} ({percentage.toFixed(1)}%)
        </span>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-slate-800">
        <div
          className={`h-full rounded-full transition-all ${color}`}
          style={{
            width: `${Math.min(percentage, 100)}%`,
          }}
        />
      </div>
    </div>
  );
}

function InfoTile({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-4">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-2 break-words text-lg font-semibold text-white">
        {value}
      </p>
    </div>
  );
}

function HealthCheckCard({
  title,
  value,
  threshold,
  healthy,
}: {
  title: string;
  value: string;
  threshold: string;
  healthy: boolean;
}) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-slate-400">{title}</p>
        <span
          className={`h-2.5 w-2.5 rounded-full ${
            healthy ? "bg-emerald-400" : "bg-red-400"
          }`}
        />
      </div>

      <p
        className={`mt-3 text-xl font-bold ${
          healthy ? "text-emerald-400" : "text-red-400"
        }`}
      >
        {value}
      </p>

      <p className="mt-2 text-xs text-slate-500">
        {threshold}
      </p>

      <p
        className={`mt-3 text-xs font-semibold ${
          healthy ? "text-emerald-400" : "text-red-400"
        }`}
      >
        {healthy ? "Within threshold" : "Threshold exceeded"}
      </p>
    </div>
  );
}
