
"use client";

import { useEffect, useState } from "react";
import API_BASE_URL from "@/lib/api";

type ProjectStatus = "Planning" | "In Progress" | "Completed";

type Project = {
  _id: string;
  name: string;
  description: string;
  techStack: string;
  status: ProjectStatus;
  createdAt?: string;
  updatedAt?: string;
};

type ProjectForm = {
  name: string;
  description: string;
  techStack: string;
  status: ProjectStatus;
};

type ApiResponse<T = unknown> = {
  success: boolean;
  message?: string;
  data: T;
};

const API_URL = `${API_BASE_URL}/api/projects`;

async function apiRequest<T = unknown>(
  url: string,
  options?: RequestInit
): Promise<ApiResponse<T>> {
  let response: Response;

  try {
    response = await fetch(url, options);
  } catch {
    throw new Error(
      "Unable to connect to DevOpsAI server. Please check your internet connection or try again later."
    );
  }

  let result: ApiResponse<T>;

  try {
    result = await response.json();
  } catch {
    throw new Error(
      "The server returned an invalid response. Please try again."
    );
  }

  if (!response.ok || !result.success) {
    throw new Error(
      result.message || `Request failed with status ${response.status}`
    );
  }

  return result;
}

const emptyForm: ProjectForm = {
  name: "",
  description: "",
  techStack: "",
  status: "Planning",
};

export default function ProjectsManager() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ProjectForm>(emptyForm);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Fetch projects from MongoDB through Express API
  async function fetchProjects(): Promise<boolean> {
    try {
      setLoading(true);
      setError("");

      const result = await apiRequest<Project[]>(API_URL);

      setProjects(result.data);
      return true;
    } catch (err) {
      console.error("Fetch projects error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load projects. Please try again."
      );

      return false;
    } finally {
      setLoading(false);
    }
  }

  // Load projects when component opens
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchProjects();
  }, []);

  // Create or update project through API
  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!form.name.trim()) {
      setError("Project name is required.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const isEditing = Boolean(editingId);

      const url = isEditing
        ? `${API_URL}/${editingId}`
        : API_URL;

      await apiRequest(url, {
        method: isEditing ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...form,
          name: form.name.trim(),
        }),
      });

      const refreshed = await fetchProjects();

      resetForm();

      setSuccess(
        refreshed
          ? isEditing
            ? "Project updated successfully!"
            : "Project created successfully!"
          : "Project saved successfully, but the project list could not be refreshed."
      );
    } catch (err) {
      console.error("Save project error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to save project. Please try again."
      );
    } finally {
      setSaving(false);
    }
  }

  // Open form for editing
  function handleEdit(project: Project) {
    setForm({
      name: project.name,
      description: project.description || "",
      techStack: project.techStack || "",
      status: project.status,
    });

    setEditingId(project._id);
    setShowForm(true);
    setError("");
    setSuccess("");
  }

  // Delete project through API
  async function handleDelete(id: string) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this project?"
    );

    if (!confirmed) return;

    try {
      setDeletingId(id);
      setError("");
      setSuccess("");

      const result = await apiRequest(`${API_URL}/${id}`, {
        method: "DELETE",
      });

      const refreshed = await fetchProjects();

      setSuccess(
        refreshed
          ? result.message || "Project deleted successfully!"
          : "Project deleted successfully, but the project list could not be refreshed."
      );
    } catch (err) {
      console.error("Delete project error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to delete project. Please try again."
      );
    } finally {
      setDeletingId(null);
    }
  }

  // Reset form
  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(false);
  }

  // Search and filter projects
  const filteredProjects = projects.filter((project) => {
    const matchesSearch = project.name
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesFilter =
      filter === "All" || project.status === filter;

    return matchesSearch && matchesFilter;
  });

  // Project statistics
  const counts = {
    total: projects.length,
    planning: projects.filter((p) => p.status === "Planning").length,
    progress: projects.filter((p) => p.status === "In Progress").length,
    completed: projects.filter((p) => p.status === "Completed").length,
  };

  return (
    <main className="min-h-screen bg-[#090e1a] p-6 text-slate-100 md:p-10">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500">
            Workspace / Projects
          </p>

          <h1 className="mt-3 text-3xl font-bold">
            Projects
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Create and manage your development projects.
          </p>
        </div>

        <button
          onClick={() => {
            resetForm();
            setError("");
            setSuccess("");
            setShowForm(true);
          }}
          className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-500"
        >
          + Add Project
        </button>
      </div>

      {/* Statistics */}
      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: "Total Projects", value: counts.total },
          { label: "Planning", value: counts.planning },
          { label: "In Progress", value: counts.progress },
          { label: "Completed", value: counts.completed },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-slate-800 bg-[#111b2d] p-5"
          >
            <p className="text-sm text-slate-400">{item.label}</p>
            <h2 className="mt-3 text-3xl font-bold">{item.value}</h2>
          </div>
        ))}
      </div>

      {/* Success and Error Messages */}
      {error && (
        <div className="mt-6 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400">
          {error}
        </div>
      )}

      {success && (
        <div className="mt-6 rounded-lg border border-green-500/30 bg-green-500/10 p-4 text-sm text-green-400">
          {success}
        </div>
      )}

      {/* Search and Filter */}
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search projects..."
          className="flex-1 rounded-lg border border-slate-700 bg-[#111b2d] px-4 py-3 text-sm outline-none focus:border-blue-500"
        />

        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="rounded-lg border border-slate-700 bg-[#111b2d] px-4 py-3 text-sm outline-none"
        >
          <option value="All">All Statuses</option>
          <option value="Planning">Planning</option>
          <option value="In Progress">In Progress</option>
          <option value="Completed">Completed</option>
        </select>
      </div>

      {/* Project Form */}
      {showForm && (
        <div className="mt-8 rounded-xl border border-blue-500/30 bg-[#111b2d] p-6">
          <h2 className="mb-5 text-xl font-semibold">
            {editingId ? "Edit Project" : "Create New Project"}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">

            <div>
              <label className="mb-2 block text-sm text-slate-400">
                Project Name *
              </label>

              <input
                required
                value={form.name}
                onChange={(e) =>
                  setForm({ ...form, name: e.target.value })
                }
                placeholder="Enter project name"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-400">
                Description
              </label>

              <textarea
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                placeholder="Describe your project"
                rows={3}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-400">
                Technology Stack
              </label>

              <input
                value={form.techStack}
                onChange={(e) =>
                  setForm({ ...form, techStack: e.target.value })
                }
                placeholder="React, Node.js, MongoDB"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-400">
                Project Status
              </label>

              <select
                value={form.status}
                onChange={(e) =>
                  setForm({
                    ...form,
                    status: e.target.value as ProjectStatus,
                  })
                }
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm outline-none"
              >
                <option value="Planning">Planning</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Update Project"
                    : "Create Project"}
              </button>

              <button
                type="button"
                onClick={resetForm}
                disabled={saving}
                className="rounded-lg border border-slate-700 px-5 py-3 text-sm hover:bg-slate-800"
              >
                Cancel
              </button>
            </div>

          </form>
        </div>
      )}

      {/* Project List */}
      <div className="mt-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold">
            All Projects ({filteredProjects.length})
          </h2>

          <button
            onClick={fetchProjects}
            disabled={loading}
            className="rounded-lg border border-slate-700 px-4 py-2 text-sm hover:bg-slate-800 disabled:opacity-50"
          >
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {loading ? (
          <div className="rounded-xl border border-slate-800 bg-[#111b2d] p-10 text-center">
            <p className="text-slate-400">
              Loading projects from MongoDB...
            </p>
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-[#111b2d] p-10 text-center">
            <p className="text-slate-400">
              No projects found.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">

            {filteredProjects.map((project) => (
              <div
                key={project._id}
                className="rounded-xl border border-slate-800 bg-[#111b2d] p-6"
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-lg font-semibold">
                    {project.name}
                  </h3>

                  <span className="rounded-full bg-blue-500/10 px-3 py-1 text-xs text-blue-400">
                    {project.status}
                  </span>
                </div>

                <p className="mt-3 text-sm leading-6 text-slate-400">
                  {project.description || "No description provided."}
                </p>

                <div className="mt-5 border-t border-slate-800 pt-4">
                  <p className="text-xs uppercase text-slate-500">
                    Technology Stack
                  </p>

                  <p className="mt-2 text-sm text-slate-300">
                    {project.techStack || "Not specified"}
                  </p>
                </div>

                <div className="mt-5 flex gap-3">
                  <button
                    onClick={() => handleEdit(project)}
                    disabled={deletingId === project._id}
                    className="rounded-lg border border-slate-700 px-4 py-2 text-sm hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Edit
                  </button>

                  <button
                    onClick={() => handleDelete(project._id)}
                    disabled={deletingId !== null}
                    className="rounded-lg border border-red-500/30 px-4 py-2 text-sm text-red-400 hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {deletingId === project._id ? "Deleting..." : "Delete"}
                  </button>
                </div>
              </div>
            ))}

          </div>
        )}
      </div>

    </main>
  );
}
