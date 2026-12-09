
import Link from "next/link";

const navigation = [
  { name: "Overview", href: "/", icon: "▦" },
  { name: "Projects", href: "/projects", icon: "▣" },
  { name: "Repositories", href: "/repositories", icon: "⌘" },
  { name: "AI Assistant", href: "/assistant", icon: "✧" },
  { name: "Deployments", href: "/deployments", icon: "⇧" },
  { name: "Monitoring", href: "/monitoring", icon: "◉" },
];

export default function Sidebar() {
  return (
    <aside className="w-full shrink-0 border-b border-slate-800 bg-[#0d1423] p-5 md:min-h-screen md:w-64 md:border-b-0 md:border-r">

      <Link href="/" className="mb-8 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-xl font-bold">
          D
        </div>

        <div>
          <h1 className="text-lg font-bold text-white">DevOpsAI</h1>
          <p className="text-xs text-slate-400">Developer Platform</p>
        </div>
      </Link>

      <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-slate-500">
        Workspace
      </p>

      <nav className="space-y-2">
        {navigation.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="flex items-center gap-3 rounded-lg px-4 py-3 text-sm text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <span>{item.icon}</span>
            {item.name}
          </Link>
        ))}
      </nav>

      <div className="mt-10 border-t border-slate-800 pt-5">
        <Link
          href="/settings"
          className="block rounded-lg px-4 py-3 text-sm text-slate-400 hover:bg-slate-800 hover:text-white"
        >
          ⚙ Settings
        </Link>
      </div>

      <div className="mt-10 rounded-xl border border-slate-800 bg-slate-900 p-4">
        <p className="text-sm font-semibold">Development Mode</p>
        <p className="mt-1 text-xs text-slate-400">
          Running locally on your machine.
        </p>

        <div className="mt-3 flex items-center gap-2 text-xs text-emerald-400">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          Environment online
        </div>
      </div>

    </aside>
  );
}
