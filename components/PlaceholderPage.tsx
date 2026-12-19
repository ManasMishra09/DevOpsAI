
type Props = {
  title: string;
  description: string;
};

export default function PlaceholderPage({ title, description }: Props) {
  return (
    <main className="min-h-screen bg-[#090e1a] p-6 text-slate-100 md:p-10">

      <p className="text-sm text-slate-500">
        Workspace / {title}
      </p>

      <h1 className="mt-3 text-3xl font-bold">
        {title}
      </h1>

      <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-400">
        {description}
      </p>

      <div className="mt-8 rounded-xl border border-slate-800 bg-[#111b2d] p-8">

        <div className="text-3xl text-blue-400">✧</div>

        <h2 className="mt-4 text-lg font-semibold">
          {title} workspace
        </h2>

        <p className="mt-2 text-sm text-slate-400">
          This section is ready for development. We&apos;ll implement
          its functionality in upcoming stages.
        </p>

        <span className="mt-5 inline-block rounded-full bg-blue-500/10 px-3 py-1 text-xs text-blue-400">
          Under Development
        </span>

      </div>
    </main>
  );
}
