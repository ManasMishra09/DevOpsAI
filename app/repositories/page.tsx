
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import API_BASE_URL from "@/lib/api";

type Repository = {
  id: number;
  name: string;
  fullName: string;
  description: string | null;
  url: string;
  isPrivate: boolean;
  language: string | null;
  stars: number;
  forks: number;
  updatedAt: string;
  defaultBranch: string;
};

type FilterType = "All" | "Public" | "Private";

const API_URL = `${API_BASE_URL}/api/github/repos`;

export default function RepositoriesPage() {
  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterType>("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchRepositories = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(API_URL);
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to fetch repositories.");
      }

      setRepositories(result.data || []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while fetching repositories."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRepositories();
  }, [fetchRepositories]);

  const filteredRepositories = useMemo(() => {
    return repositories.filter((repo) => {
      const searchTerm = search.toLowerCase();

      const matchesSearch =
        repo.name.toLowerCase().includes(searchTerm) ||
        repo.fullName.toLowerCase().includes(searchTerm) ||
        (repo.description || "").toLowerCase().includes(searchTerm);

      const matchesFilter =
        filter === "All" ||
        (filter === "Public" && !repo.isPrivate) ||
        (filter === "Private" && repo.isPrivate);

      return matchesSearch && matchesFilter;
    });
  }, [repositories, search, filter]);

  const totalStars = repositories.reduce(
    (total, repo) => total + repo.stars,
    0
  );

  const totalForks = repositories.reduce(
    (total, repo) => total + repo.forks,
    0
  );

  const publicCount = repositories.filter(
    (repo) => !repo.isPrivate
  ).length;

  const privateCount = repositories.filter(
    (repo) => repo.isPrivate
  ).length;

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  return (
    <div className="min-h-screen space-y-8 bg-[#09090b] p-6 text-white md:p-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
        <div>
          <p className="mb-2 text-sm text-zinc-500">
            Workspace / Repositories
          </p>

          <h1 className="text-3xl font-bold tracking-tight">
            Repositories
          </h1>

          <p className="mt-2 text-sm text-zinc-400">
            Connect, explore and manage your GitHub repositories.
          </p>
        </div>

        <button
          onClick={fetchRepositories}
          disabled={loading}
          className="flex items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-2.5 text-sm font-medium transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span className={loading ? "animate-spin" : ""}>↻</span>
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total Repositories", value: repositories.length, icon: "▤" },
          { label: "Public Repositories", value: publicCount, icon: "◉" },
          { label: "Private Repositories", value: privateCount, icon: "🔒" },
          { label: "Total Stars", value: totalStars, icon: "★" },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-zinc-800 bg-[#111113] p-5"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm text-zinc-400">{stat.label}</p>
              <span className="text-xl text-zinc-500">{stat.icon}</span>
            </div>

            <p className="mt-4 text-3xl font-semibold">
              {stat.value.toLocaleString("en-IN")}
            </p>
          </div>
        ))}
      </div>

      {/* Search and filters */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="relative w-full md:max-w-md">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500">
            ⌕
          </span>

          <input
            type="text"
            placeholder="Search repositories..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-zinc-800 bg-[#111113] py-3 pl-10 pr-4 text-sm text-white outline-none transition placeholder:text-zinc-500 focus:border-blue-500"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {(["All", "Public", "Private"] as FilterType[]).map((item) => (
            <button
              key={item}
              onClick={() => setFilter(item)}
              className={`rounded-lg px-4 py-2 text-sm transition ${
                filter === item
                  ? "bg-blue-600 text-white"
                  : "border border-zinc-800 bg-[#111113] text-zinc-400 hover:bg-zinc-800 hover:text-white"
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div className="rounded-xl border border-red-900/60 bg-red-950/30 p-5">
          <p className="font-medium text-red-400">
            Unable to load repositories
          </p>

          <p className="mt-2 text-sm text-red-300">{error}</p>

          <button
            onClick={fetchRepositories}
            className="mt-4 rounded-lg bg-red-900/50 px-4 py-2 text-sm text-red-200 hover:bg-red-900"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Loading state */}
      {loading && repositories.length === 0 && !error && (
        <div className="rounded-xl border border-zinc-800 bg-[#111113] p-12 text-center">
          <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-2 border-zinc-700 border-t-blue-500" />
          <p className="text-sm text-zinc-400">
            Fetching your GitHub repositories...
          </p>
        </div>
      )}

      {/* Repository cards */}
      {!loading && !error && filteredRepositories.length > 0 && (
        <>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Your Repositories</h2>

            <p className="text-sm text-zinc-500">
              {filteredRepositories.length} repositories found
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {filteredRepositories.map((repo) => {
              const [owner, repositoryName] = repo.fullName.split("/");

              return (
                <div
                  key={repo.id}
                  className="rounded-xl border border-zinc-800 bg-[#111113] p-5 transition hover:border-zinc-600"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="break-words text-lg font-semibold text-blue-400">
                        {repo.name}
                      </h3>

                      <p className="mt-1 break-all text-xs text-zinc-500">
                        {repo.fullName}
                      </p>
                    </div>

                    <span
                      className={`shrink-0 rounded-full border px-3 py-1 text-xs ${
                        repo.isPrivate
                          ? "border-yellow-800 bg-yellow-950/40 text-yellow-400"
                          : "border-green-800 bg-green-950/40 text-green-400"
                      }`}
                    >
                      {repo.isPrivate ? "Private" : "Public"}
                    </span>
                  </div>

                  <p className="mt-4 min-h-10 text-sm leading-6 text-zinc-400">
                    {repo.description || "No description available."}
                  </p>

                  <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-zinc-800 pt-4 text-xs text-zinc-400">
                    {repo.language && (
                      <span className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full bg-blue-400" />
                        {repo.language}
                      </span>
                    )}

                    <span>★ {repo.stars} Stars</span>
                    <span>⑂ {repo.forks} Forks</span>
                  </div>

                  <div className="mt-4 flex flex-col justify-between gap-3 border-t border-zinc-800 pt-4 sm:flex-row sm:items-center">
                    <div className="text-xs text-zinc-500">
                      Updated: {formatDate(repo.updatedAt)}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Link
                        href={`/repositories/${encodeURIComponent(owner)}/${encodeURIComponent(repositoryName)}`}
                        className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-500"
                      >
                        View Details →
                      </Link>

                      <a
                        href={repo.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-700 px-4 py-2 text-sm text-zinc-200 transition hover:border-blue-500 hover:bg-blue-500/10"
                      >
                        GitHub ↗
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Empty state */}
      {!loading && !error && filteredRepositories.length === 0 && (
        <div className="rounded-xl border border-zinc-800 bg-[#111113] p-12 text-center">
          <div className="mb-3 text-4xl text-zinc-600">⌕</div>

          <h3 className="text-lg font-semibold">
            No repositories found
          </h3>

          <p className="mt-2 text-sm text-zinc-500">
            {search
              ? "Try changing your search or filter."
              : "No repositories are available for this account."}
          </p>

          {search && (
            <button
              onClick={() => setSearch("")}
              className="mt-4 text-sm text-blue-400 hover:text-blue-300"
            >
              Clear Search
            </button>
          )}
        </div>
      )}

      {/* Footer */}
      {!loading && !error && repositories.length > 0 && (
        <div className="flex flex-wrap justify-between gap-3 text-xs text-zinc-500">
          <span>Connected to GitHub through DevOpsAI Backend</span>
          <span>Total forks: {totalForks}</span>
        </div>
      )}
    </div>
  );
}
