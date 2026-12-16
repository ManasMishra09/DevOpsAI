
"use client";

import { useCallback, useEffect, useState } from "react";
import API_BASE_URL from "@/lib/api";

interface MetricsData {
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
}

export default function MonitoringPage() {
  const [data, setData] = useState<MetricsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState("");

  const fetchMetrics = useCallback(async () => {
    setRefreshing(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/metrics`, {
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error(`Monitoring API returned ${response.status}`);
      }

      const result: MetricsData = await response.json();

      if (!result.success) {
        throw new Error("Unable to retrieve monitoring metrics");
      }

      setData(result);
      setError("");
      setLastUpdated(new Date().toLocaleTimeString());
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to connect to monitoring service"
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const initialFetch = setTimeout(() => {
      void fetchMetrics();
    }, 0);

    const interval = setInterval(() => {
      void fetchMetrics();
    }, 30000);

    return () => {
      clearTimeout(initialFetch);
      clearInterval(interval);
    };
  }, [fetchMetrics]);

  const metrics = data?.metrics;
  const requests = metrics?.requests;
  const recentRequests = metrics?.recentRequests ?? [];
  const memory = metrics?.memory;

  const formatUptime = (seconds: number) => {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secondsRemaining = seconds % 60;

    return `${days}d ${hours}h ${minutes}m ${secondsRemaining}s`;
  };

  const formatMemory = (value: number) => `${value.toFixed(2)} MB`;

  const memoryPercentage =
    memory && memory.heapTotalMB > 0
      ? Math.min((memory.heapUsedMB / memory.heapTotalMB) * 100, 100)
      : 0;

  const statusCodes = requests
    ? Object.entries(requests.statusCodes).sort(
        ([a], [b]) => Number(a) - Number(b)
      )
    : [];

  const totalRequests = requests?.total ?? 0;

  const successPercentage =
    totalRequests > 0
      ? ((requests?.successful ?? 0) / totalRequests) * 100
      : 0;

  const clientErrorPercentage =
    totalRequests > 0
      ? ((requests?.clientErrors ?? 0) / totalRequests) * 100
      : 0;

  const serverErrorPercentage =
    totalRequests > 0
      ? ((requests?.serverErrors ?? 0) / totalRequests) * 100
      : 0;

  const databaseConnected = data?.database.readyState === 1;

  if (loading && !data) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 bg-[#080d19] text-white">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-500 border-t-transparent" />
        <p className="text-sm text-slate-400">
          Loading monitoring dashboard...
        </p>
      </div>
    );
  }

  return (
    <main className="min-h-screen space-y-7 bg-[#080d19] p-4 text-slate-100 md:p-7">
      {/* Header */}
      <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-medium text-slate-400">
            <span>Workspace</span>
            <span className="text-slate-600">/</span>
            <span className="text-blue-400">Monitoring</span>
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-white">
            System Monitoring
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Monitor backend performance, API traffic and infrastructure health.
          </p>
        </div>

        <button
          onClick={() => void fetchMetrics()}
          disabled={refreshing}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-500/30 bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-950/30 transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span className={refreshing ? "animate-spin" : ""}>↻</span>
          {refreshing ? "Refreshing..." : "Refresh Metrics"}
        </button>
      </header>

      {/* Error */}
      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4">
          <p className="font-semibold text-red-300">
            Monitoring connection issue
          </p>
          <p className="mt-1 text-sm text-red-200">{error}</p>
          <p className="mt-2 text-xs text-red-300/80">
            Check that your backend is running and try refreshing.
          </p>
        </div>
      )}

      {data && (
        <>
          {/* Service status */}
          <section className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-700/70 bg-gradient-to-r from-[#111d32] to-[#101827] p-5 shadow-xl shadow-black/10 sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/15 text-2xl text-blue-400">
                ◈
              </div>

              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  Backend service
                </p>
                <h2 className="mt-1 text-lg font-bold text-white">
                  {data.service}
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-2 self-start rounded-full border border-green-500/20 bg-green-500/10 px-4 py-2 sm:self-center">
              <span className="h-2 w-2 animate-pulse rounded-full bg-green-400" />
              <span className="text-sm font-semibold text-green-400">
                API Online
              </span>
            </div>
          </section>

          {/* Metric cards */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              title="Total API Requests"
              value={totalRequests.toLocaleString()}
              description="Recorded requests"
              icon="↗"
              accent="blue"
            />

            <MetricCard
              title="Average Response"
              value={`${requests?.averageResponseTimeMs ?? 0} ms`}
              description="Average API response time"
              icon="◷"
              accent="purple"
            />

            <MetricCard
              title="Backend Uptime"
              value={formatUptime(metrics?.uptime.seconds ?? 0)}
              description="Current process uptime"
              icon="◉"
              accent="green"
            />

            <MetricCard
              title="Memory Usage"
              value={formatMemory(memory?.rssMB ?? 0)}
              description="Resident memory (RSS)"
              icon="▤"
              accent="orange"
            />
          </section>

          {/* Request and database sections */}
          <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            <Panel
              title="API Request Statistics"
              subtitle="Distribution of completed API requests"
              icon="↗"
            >
              <div className="space-y-5">
                <ProgressStat
                  label="Successful requests"
                  value={requests?.successful ?? 0}
                  percentage={successPercentage}
                  color="bg-emerald-400"
                  textColor="text-emerald-400"
                />

                <ProgressStat
                  label="Client errors (4xx)"
                  value={requests?.clientErrors ?? 0}
                  percentage={clientErrorPercentage}
                  color="bg-amber-400"
                  textColor="text-amber-400"
                />

                <ProgressStat
                  label="Server errors (5xx)"
                  value={requests?.serverErrors ?? 0}
                  percentage={serverErrorPercentage}
                  color="bg-rose-400"
                  textColor="text-rose-400"
                />
              </div>
            </Panel>

            <Panel
              title="Database Health"
              subtitle="MongoDB connection status"
              icon="▤"
            >
              <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-2xl text-emerald-400">
                    ◉
                  </div>

                  <div>
                    <p className="text-base font-semibold text-white">
                      MongoDB Atlas
                    </p>
                    <p className="mt-1 text-sm capitalize text-slate-400">
                      {data.database.status}
                    </p>
                  </div>
                </div>

                <span
                  className={`inline-flex items-center gap-2 self-start rounded-full px-4 py-2 text-xs font-semibold sm:self-center ${
                    databaseConnected
                      ? "border border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
                      : "border border-red-500/20 bg-red-500/10 text-red-400"
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      databaseConnected ? "bg-emerald-400" : "bg-red-400"
                    }`}
                  />
                  {databaseConnected ? "Connected" : "Disconnected"}
                </span>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3">
                <InfoTile
                  label="Ready state"
                  value={data.database.readyState}
                />
                <InfoTile
                  label="Database"
                  value="Atlas"
                />
              </div>
            </Panel>
          </section>

          {/* Memory and status codes */}
          <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            <Panel
              title="Memory Performance"
              subtitle="Node.js process memory utilization"
              icon="▤"
            >
              <div className="grid grid-cols-2 gap-3">
                <InfoTile
                  label="Heap used"
                  value={formatMemory(memory?.heapUsedMB ?? 0)}
                />
                <InfoTile
                  label="Heap total"
                  value={formatMemory(memory?.heapTotalMB ?? 0)}
                />
                <InfoTile
                  label="External memory"
                  value={formatMemory(memory?.externalMB ?? 0)}
                />
                <InfoTile
                  label="RSS memory"
                  value={formatMemory(memory?.rssMB ?? 0)}
                />
              </div>

              <div className="mt-6">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-300">
                    Heap utilization
                  </span>
                  <span className="text-sm font-bold text-blue-400">
                    {memoryPercentage.toFixed(1)}%
                  </span>
                </div>

                <div
                  className="h-3 overflow-hidden rounded-full bg-slate-700"
                  role="progressbar"
                  aria-valuenow={memoryPercentage}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-blue-600 to-cyan-400 transition-all duration-700"
                    style={{ width: `${memoryPercentage}%` }}
                  />
                </div>

                <p className="mt-2 text-xs text-slate-500">
                  Heap used compared with allocated heap memory.
                </p>
              </div>
            </Panel>

            <Panel
              title="HTTP Status Codes"
              subtitle="Breakdown by response status"
              icon="#"
            >
              {statusCodes.length > 0 ? (
                <div className="space-y-4">
                  {statusCodes.map(([code, count]) => {
                    const percentage =
                      totalRequests > 0
                        ? (count / totalRequests) * 100
                        : 0;

                    const statusColor = code.startsWith("2")
                      ? "bg-emerald-400"
                      : code.startsWith("4")
                        ? "bg-amber-400"
                        : "bg-rose-400";

                    const labelColor = code.startsWith("2")
                      ? "text-emerald-400"
                      : code.startsWith("4")
                        ? "text-amber-400"
                        : "text-rose-400";

                    return (
                      <div key={code}>
                        <div className="mb-2 flex items-center justify-between gap-3">
                          <span className={`text-sm font-semibold ${labelColor}`}>
                            HTTP {code}
                          </span>
                          <span className="text-sm text-slate-300">
                            {count} requests
                            <span className="ml-2 text-slate-500">
                              ({percentage.toFixed(1)}%)
                            </span>
                          </span>
                        </div>

                        <div className="h-2 overflow-hidden rounded-full bg-slate-700">
                          <div
                            className={`h-full rounded-full ${statusColor} transition-all duration-700`}
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-700 p-8 text-center">
                  <p className="text-sm text-slate-400">
                    No completed requests recorded yet.
                  </p>
                </div>
              )}
            </Panel>
          </section>
          

          {/* Recent API Requests */}
          <Panel
            title="Recent API Requests"
            subtitle="Latest 20 completed HTTP requests"
            icon="↻"
          >
            {recentRequests.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[750px] text-left">
                  <thead>
                    <tr className="border-b border-slate-700 text-xs uppercase tracking-wider text-slate-500">
                      <th className="px-3 py-3">Method</th>
                      <th className="px-3 py-3">Endpoint</th>
                      <th className="px-3 py-3">Status</th>
                      <th className="px-3 py-3">Duration</th>
                      <th className="px-3 py-3">Request ID</th>
                      <th className="px-3 py-3">Time</th>
                    </tr>
                  </thead>

                  <tbody>
                    {recentRequests.map((request) => {
                      const statusColor =
                        request.statusCode >= 500
                          ? "bg-rose-500/10 text-rose-400"
                          : request.statusCode >= 400
                            ? "bg-amber-500/10 text-amber-400"
                            : "bg-emerald-500/10 text-emerald-400";

                      return (
                        <tr
                          key={request.requestId}
                          className="border-b border-slate-800/80 text-sm last:border-0 hover:bg-slate-800/30"
                        >
                          <td className="px-3 py-4 font-semibold text-blue-400">
                            {request.method}
                          </td>

                          <td className="max-w-[220px] truncate px-3 py-4 font-mono text-xs text-slate-300">
                            {request.path}
                          </td>

                          <td className="px-3 py-4">
                            <span
                              className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${statusColor}`}
                            >
                              {request.statusCode}
                            </span>
                          </td>

                          <td className="px-3 py-4 text-slate-300">
                            {request.durationMs} ms
                          </td>

                          <td
                            className="max-w-[160px] truncate px-3 py-4 font-mono text-xs text-slate-500"
                            title={request.requestId}
                          >
                            {request.requestId}
                          </td>

                          <td className="whitespace-nowrap px-3 py-4 text-xs text-slate-400">
                            {new Date(request.timestamp).toLocaleTimeString()}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-700 p-8 text-center">
                <p className="text-sm text-slate-400">
                  No recent API requests recorded yet.
                </p>
              </div>
            )}
          </Panel>

          {/* Footer */}
          <footer className="flex flex-col justify-between gap-2 border-t border-slate-800 pt-5 text-xs text-slate-500 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Auto-refresh enabled · Every 30 seconds
            </div>

            <div>
              Last updated: {lastUpdated || "Not available"}
            </div>
          </footer>
        </>
      )}

      {!data && error && (
        <div className="rounded-2xl border border-slate-700 bg-[#111827] p-8 text-center">
          <p className="text-lg font-semibold text-white">
            Unable to load monitoring data
          </p>
          <p className="mt-2 text-sm text-slate-400">
            Check your backend connection and try again.
          </p>
          <button
            onClick={() => void fetchMetrics()}
            disabled={refreshing}
            className="mt-5 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
          >
            Try again
          </button>
        </div>
      )}
    </main>
  );
}

function MetricCard({
  title,
  value,
  description,
  icon,
  accent,
}: {
  title: string;
  value: string | number;
  description: string;
  icon: string;
  accent: "blue" | "purple" | "green" | "orange";
}) {
  const accents = {
    blue: {
      icon: "bg-blue-500/15 text-blue-400",
      border: "border-blue-500/20",
      glow: "group-hover:border-blue-400/50",
    },
    purple: {
      icon: "bg-purple-500/15 text-purple-400",
      border: "border-purple-500/20",
      glow: "group-hover:border-purple-400/50",
    },
    green: {
      icon: "bg-emerald-500/15 text-emerald-400",
      border: "border-emerald-500/20",
      glow: "group-hover:border-emerald-400/50",
    },
    orange: {
      icon: "bg-orange-500/15 text-orange-400",
      border: "border-orange-500/20",
      glow: "group-hover:border-orange-400/50",
    },
  };

  const style = accents[accent];

  return (
    <div
      className={`group rounded-2xl border ${style.border} ${style.glow} bg-[#111827] p-5 shadow-lg shadow-black/10 transition duration-300 hover:-translate-y-1 hover:shadow-xl`}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-slate-400">{title}</p>
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xl ${style.icon}`}
        >
          {icon}
        </div>
      </div>

      <p className="mt-5 break-words text-2xl font-bold tracking-tight text-white sm:text-3xl">
        {value}
      </p>

      <p className="mt-2 text-xs text-slate-500">{description}</p>
    </div>
  );
}

function Panel({
  title,
  subtitle,
  icon,
  children,
}: {
  title: string;
  subtitle: string;
  icon: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-700/70 bg-[#111827] p-5 shadow-lg shadow-black/10 sm:p-6">
      <div className="mb-6 flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-800 text-lg font-bold text-blue-400">
          {icon}
        </div>

        <div>
          <h2 className="text-base font-bold text-white">{title}</h2>
          <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
        </div>
      </div>

      {children}
    </section>
  );
}

function ProgressStat({
  label,
  value,
  percentage,
  color,
  textColor,
}: {
  label: string;
  value: number;
  percentage: number;
  color: string;
  textColor: string;
}) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3">
        <span className="text-sm text-slate-300">{label}</span>
        <span className={`text-sm font-bold ${textColor}`}>
          {value.toLocaleString()}
        </span>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-slate-700">
        <div
          className={`h-full rounded-full ${color} transition-all duration-700`}
          style={{ width: `${percentage}%` }}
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
  value: string | number;
}) {
  return (
    <div className="rounded-xl border border-slate-700/60 bg-[#0b1220] p-4">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-2 break-words text-sm font-bold text-slate-100">
        {value}
      </p>
    </div>
  );
}
