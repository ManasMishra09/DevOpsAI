
"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import API_BASE_URL from "@/lib/api";

const API_BASE = `${API_BASE_URL}/api/github`;

interface Repository {
  id: number;
  name: string;
  fullName: string;
  description: string | null;
  url: string;
  isPrivate: boolean;
  language: string | null;
  stars: number;
  forks: number;
  openIssues: number;
  defaultBranch: string;
  createdAt: string;
  updatedAt: string;
  pushedAt: string | null;
  owner: {
    username: string;
    avatarUrl: string;
  };
}

interface Branch {
  name: string;
  protected: boolean;
  commitSha: string;
  commitUrl: string;
}

interface Commit {
  sha: string;
  shortSha: string;
  message: string;
  authorName: string;
  authorDate: string;
  githubUsername: string | null;
  avatarUrl: string | null;
  url: string;
}

type TabType = "overview" | "branches" | "commits";

function formatDate(date: string | null | undefined) {
  if (!date) return "Not available";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Not available";
  }

  return parsedDate.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function RepositoryDetailsContent() {
  const params = useParams<{ owner: string; repo: string }>();

  const owner = params.owner;
  const repo = params.repo;

  const [repository, setRepository] = useState<Repository | null>(null);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [commits, setCommits] = useState<Commit[]>([]);
  const [activeTab, setActiveTab] = useState<TabType>("overview");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const fetchRepositoryData = useCallback(async () => {
    if (!owner || !repo) return;

    setError("");

    try {
      const encodedOwner = encodeURIComponent(owner);
      const encodedRepo = encodeURIComponent(repo);

      const [repositoryResponse, branchesResponse, commitsResponse] =
        await Promise.all([
          fetch(`${API_BASE}/repos/${encodedOwner}/${encodedRepo}`),
          fetch(
            `${API_BASE}/repos/${encodedOwner}/${encodedRepo}/branches`
          ),
          fetch(
            `${API_BASE}/repos/${encodedOwner}/${encodedRepo}/commits`
          ),
        ]);

      const [repositoryData, branchesData, commitsData] =
        await Promise.all([
          repositoryResponse.json(),
          branchesResponse.json(),
          commitsResponse.json(),
        ]);

      if (!repositoryResponse.ok || !repositoryData.success) {
        throw new Error(
          repositoryData.message || "Unable to fetch repository details."
        );
      }

      if (!branchesResponse.ok || !branchesData.success) {
        throw new Error(
          branchesData.message || "Unable to fetch repository branches."
        );
      }

      if (!commitsResponse.ok || !commitsData.success) {
        throw new Error(
          commitsData.message || "Unable to fetch repository commits."
        );
      }

      setRepository(repositoryData.data);
      setBranches(branchesData.data || []);
      setCommits(commitsData.data || []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading repository data."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [owner, repo]);

  useEffect(() => {
    fetchRepositoryData();
  }, [fetchRepositoryData]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchRepositoryData();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-500 mx-auto mb-4" />
          <p className="text-gray-400">Loading repository details...</p>
        </div>
      </div>
    );
  }

  if (error || !repository) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-white p-8">
        <div className="max-w-3xl mx-auto mt-20 rounded-xl border border-red-500/20 bg-[#111] p-8 text-center">
          <h2 className="text-xl font-semibold text-red-400 mb-3">
            Unable to load repository
          </h2>

          <p className="text-gray-400 mb-6">
            {error || "Repository information could not be found."}
          </p>

          <button
            onClick={handleRefresh}
            className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white p-6 md:p-8">
      <div className="max-w-7xl mx-auto">

        {/* Breadcrumb */}
        <div className="text-sm text-gray-500 mb-6">
          <a
            href="/repositories"
            className="hover:text-blue-400 transition"
          >
            Repositories
          </a>
          <span className="mx-2">/</span>
          <span className="text-gray-300">{repository.fullName}</span>
        </div>

        {/* Repository Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5 mb-8">
          <div className="flex items-center gap-4">
            {repository.owner.avatarUrl && (
              <img
                src={repository.owner.avatarUrl}
                alt={repository.owner.username}
                className="w-14 h-14 rounded-full border border-gray-700"
              />
            )}

            <div>
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-2xl md:text-3xl font-bold">
                  {repository.name}
                </h1>

                <span className="text-xs px-3 py-1 rounded-full border border-gray-700 text-gray-400">
                  {repository.isPrivate ? "Private" : "Public"}
                </span>
              </div>

              <p className="text-gray-400 mt-1">
                {repository.fullName}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="px-4 py-2 rounded-lg border border-gray-700 hover:bg-gray-800 disabled:opacity-50 transition"
            >
              {refreshing ? "Refreshing..." : "↻ Refresh"}
            </button>

            <a
              href={repository.url}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 transition"
            >
              View on GitHub ↗
            </a>
          </div>
        </div>

        {/* Description */}
        <div className="mb-8">
          <p className="text-gray-400">
            {repository.description || "No repository description available."}
          </p>
        </div>

        {/* Repository Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            {
              label: "Stars",
              value: repository.stars,
              icon: "⭐",
            },
            {
              label: "Forks",
              value: repository.forks,
              icon: "⑂",
            },
            {
              label: "Open Issues",
              value: repository.openIssues,
              icon: "◉",
            },
            {
              label: "Branches",
              value: branches.length,
              icon: "⑃",
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="bg-[#111] border border-gray-800 rounded-xl p-5"
            >
              <p className="text-gray-500 text-sm mb-2">
                {stat.icon} {stat.label}
              </p>

              <p className="text-2xl font-bold">
                {stat.value.toLocaleString()}
              </p>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex gap-6 border-b border-gray-800 mb-6 overflow-x-auto">
          {(["overview", "branches", "commits"] as TabType[]).map(
            (tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`pb-3 px-1 capitalize whitespace-nowrap transition ${
                  activeTab === tab
                    ? "text-blue-400 border-b-2 border-blue-500"
                    : "text-gray-500 hover:text-white"
                }`}
              >
                {tab}
                {tab === "branches" && (
                  <span className="ml-2 text-xs bg-gray-800 px-2 py-1 rounded-full">
                    {branches.length}
                  </span>
                )}
                {tab === "commits" && (
                  <span className="ml-2 text-xs bg-gray-800 px-2 py-1 rounded-full">
                    {commits.length}
                  </span>
                )}
              </button>
            )
          )}
        </div>

        {/* Overview Tab */}
        {activeTab === "overview" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-[#111] border border-gray-800 rounded-xl p-6">
              <h2 className="text-lg font-semibold mb-5">
                Repository Information
              </h2>

              <div className="space-y-4 text-sm">
                <div className="flex justify-between gap-4">
                  <span className="text-gray-500">Owner</span>
                  <span>{repository.owner.username}</span>
                </div>

                <div className="flex justify-between gap-4">
                  <span className="text-gray-500">Language</span>
                  <span>{repository.language || "Not specified"}</span>
                </div>

                <div className="flex justify-between gap-4">
                  <span className="text-gray-500">Default Branch</span>
                  <span>{repository.defaultBranch}</span>
                </div>

                <div className="flex justify-between gap-4">
                  <span className="text-gray-500">Visibility</span>
                  <span>{repository.isPrivate ? "Private" : "Public"}</span>
                </div>
              </div>
            </div>

            <div className="bg-[#111] border border-gray-800 rounded-xl p-6">
              <h2 className="text-lg font-semibold mb-5">
                Repository Activity
              </h2>

              <div className="space-y-4 text-sm">
                <div className="flex justify-between gap-4">
                  <span className="text-gray-500">Created</span>
                  <span>{formatDate(repository.createdAt)}</span>
                </div>

                <div className="flex justify-between gap-4">
                  <span className="text-gray-500">Last Updated</span>
                  <span>{formatDate(repository.updatedAt)}</span>
                </div>

                <div className="flex justify-between gap-4">
                  <span className="text-gray-500">Last Push</span>
                  <span>{formatDate(repository.pushedAt)}</span>
                </div>

                <div className="flex justify-between gap-4">
                  <span className="text-gray-500">Total Commits Loaded</span>
                  <span>{commits.length}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Branches Tab */}
        {activeTab === "branches" && (
          <div className="bg-[#111] border border-gray-800 rounded-xl overflow-hidden">
            <div className="p-5 border-b border-gray-800">
              <h2 className="text-lg font-semibold">Repository Branches</h2>
              <p className="text-sm text-gray-500 mt-1">
                All branches available in this repository.
              </p>
            </div>

            {branches.length === 0 ? (
              <p className="p-8 text-center text-gray-500">
                No branches found.
              </p>
            ) : (
              <div className="divide-y divide-gray-800">
                {branches.map((branch) => (
                  <div
                    key={branch.name}
                    className="p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-3"
                  >
                    <div>
                      <p className="font-medium text-blue-400">
                        {branch.name}
                      </p>
                      <p className="text-xs text-gray-500 mt-1 font-mono">
                        {branch.commitSha?.slice(0, 12)}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      {branch.protected && (
                        <span className="text-xs px-3 py-1 rounded-full bg-yellow-500/10 text-yellow-400">
                          Protected
                        </span>
                      )}

                      <a
                        href={branch.commitUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-gray-400 hover:text-blue-400"
                      >
                        Latest Commit ↗
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Commits Tab */}
        {activeTab === "commits" && (
          <div className="bg-[#111] border border-gray-800 rounded-xl overflow-hidden">
            <div className="p-5 border-b border-gray-800">
              <h2 className="text-lg font-semibold">Recent Commits</h2>
              <p className="text-sm text-gray-500 mt-1">
                Recent commit activity for this repository.
              </p>
            </div>

            {commits.length === 0 ? (
              <p className="p-8 text-center text-gray-500">
                No commits found.
              </p>
            ) : (
              <div className="divide-y divide-gray-800">
                {commits.map((commit) => (
                  <div
                    key={commit.sha}
                    className="p-5 flex gap-4"
                  >
                    {commit.avatarUrl ? (
                      <img
                        src={commit.avatarUrl}
                        alt={commit.authorName}
                        className="w-10 h-10 rounded-full"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-gray-800 flex items-center justify-center">
                        {commit.authorName?.charAt(0) || "?"}
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <a
                        href={commit.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-gray-200 hover:text-blue-400 break-words"
                      >
                        {commit.message}
                      </a>

                      <div className="flex flex-wrap gap-2 text-xs text-gray-500 mt-2">
                        <span>{commit.authorName}</span>
                        <span>·</span>
                        <span>{formatDate(commit.authorDate)}</span>
                        <span>·</span>
                        <span className="font-mono">{commit.shortSha}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}

export default function RepositoryDetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0a0a0a] text-white flex items-center justify-center">
          Loading repository details...
        </div>
      }
    >
      <RepositoryDetailsContent />
    </Suspense>
  );
}
