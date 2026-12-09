
const stats = [
  { label: "Total Projects", value: "08", detail: "Projects created", icon: "▦" },
  { label: "Repositories", value: "12", detail: "GitHub repositories", icon: "⌘" },
  { label: "Deployments", value: "24", detail: "Deployment records", icon: "⇧" },
  { label: "System Health", value: "98.5%", detail: "Sample health score", icon: "♥" },
];

const projects = [
  { name: "E-commerce Platform", stack: "Next.js · Node.js · MongoDB", status: "Active" },
  { name: "Task Management API", stack: "Express.js · PostgreSQL", status: "In Progress" },
  { name: "AI Code Assistant", stack: "Python · FastAPI · Ollama", status: "Planning" },
];

const deployments = [
  { name: "frontend-production", environment: "Production", status: "Successful", time: "10 minutes ago" },
  { name: "backend-staging", environment: "Staging", status: "Successful", time: "1 hour ago" },
  { name: "ai-service-dev", environment: "Development", status: "Pending", time: "2 hours ago" },
];

function Status({ value }: { value: string }) {
  const successful = value === "Successful" || value === "Active";
  const pending = value === "Pending" || value === "Planning";

  return (
    <span className={`rounded-full px-3 py-1 text-xs font-medium ${
      successful
        ? "bg-emerald-500/10 text-emerald-400"
        : pending
        ? "bg-amber-500/10 text-amber-400"
        : "bg-blue-500/10 text-blue-400"
    }`}>
      {value}
    </span>
  );
}

export default function Home() {
  return (
    <main className="min-h-screen bg-[#090e1a] text-slate-100">

      {/* Sidebar */}
      

      {/* Main content */}
      <section className="min-w-0 flex-1 p-5 md:p-8">

        {/* Header */}
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm text-slate-400">Workspace / Overview</p>
            <h2 className="mt-2 text-2xl font-bold md:text-3xl">
              Dashboard Overview
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              Manage your development and deployment workflows.
            </p>
          </div>

          <div className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300">
            Local Environment
          </div>
        </header>

        {/* Statistics */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.label} className="rounded-xl border border-slate-800 bg-[#111b2d] p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-400">{stat.label}</p>
                <span className="text-xl text-blue-400">{stat.icon}</span>
              </div>
              <h3 className="mt-4 text-3xl font-bold">{stat.value}</h3>
              <p className="mt-2 text-xs text-slate-500">{stat.detail}</p>
            </div>
          ))}
        </div>

        {/* Projects and AI assistant */}
        <div className="mt-8 grid grid-cols-1 gap-6 xl:grid-cols-3">

          <div className="rounded-xl border border-slate-800 bg-[#111b2d] p-5 xl:col-span-2">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-lg font-semibold">Recent Projects</h3>
              <span className="text-sm text-blue-400">View all →</span>
            </div>

            <div className="space-y-3">
              {projects.map((project) => (
                <div key={project.name} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-800 p-4">
                  <div>
                    <p className="font-medium">{project.name}</p>
                    <p className="mt-1 text-xs text-slate-400">{project.stack}</p>
                  </div>
                  <Status value={project.status} />
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-blue-500/20 bg-gradient-to-br from-blue-950 to-[#111b2d] p-5">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/20 text-2xl text-blue-400">
              ✧
            </div>
            <h3 className="text-lg font-semibold">AI Developer Assistant</h3>
            <p className="mt-3 text-sm leading-6 text-slate-400">
              Your AI-powered development companion. Analyze code, understand errors,
              generate documentation and investigate incidents.
            </p>
            <div className="mt-6 rounded-lg border border-slate-700 bg-slate-950/60 p-3">
              <p className="text-xs text-slate-500">AI ENGINE</p>
              <p className="mt-1 text-sm font-medium">Not connected yet</p>
            </div>
            <p className="mt-4 text-xs text-blue-400">
              Coming in our AI integration stage
            </p>
          </div>
        </div>

        {/* Deployments */}
        <div className="mt-8 rounded-xl border border-slate-800 bg-[#111b2d] p-5">
          <div className="mb-5 flex items-center justify-between">
            <h3 className="text-lg font-semibold">Recent Deployments</h3>
            <span className="text-sm text-blue-400">View all →</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="border-b border-slate-800 text-xs uppercase text-slate-500">
                <tr>
                  <th className="pb-3 font-medium">Service</th>
                  <th className="pb-3 font-medium">Environment</th>
                  <th className="pb-3 font-medium">Status</th>
                  <th className="pb-3 font-medium">Updated</th>
                </tr>
              </thead>
              <tbody>
                {deployments.map((deployment) => (
                  <tr key={deployment.name} className="border-b border-slate-800/70">
                    <td className="py-4 font-medium">{deployment.name}</td>
                    <td className="py-4 text-slate-400">{deployment.environment}</td>
                    <td className="py-4"><Status value={deployment.status} /></td>
                    <td className="py-4 text-slate-400">{deployment.time}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Footer */}
        <footer className="mt-8 border-t border-slate-800 pt-5 text-center text-xs text-slate-500">
          DevOpsAI · Built with Next.js and TypeScript · Local Development by Manas Mishra
        </footer>
      </section>
    </main>
  );
}
