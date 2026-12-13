
const express = require("express");

const router = express.Router();

const GITHUB_API_URL = "https://api.github.com";

// Reusable GitHub API request handler
async function githubRequest(endpoint) {
  const token = process.env.GITHUB_TOKEN;

  if (!token) {
    const error = new Error("GitHub token is not configured.");
    error.status = 500;
    throw error;
  }

  const response = await fetch(`${GITHUB_API_URL}${endpoint}`, {
    method: "GET",
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "DevOpsAI"
    }
  });

  const data = await response.json();

  if (!response.ok) {
    const error = new Error(
      data.message || "GitHub API request failed."
    );
    error.status = response.status;
    throw error;
  }

  return data;
}

// Validate repository parameters
function validateRepoParams(req, res, next) {
  const { owner, repo } = req.params;
  const validName = /^[a-zA-Z0-9_.-]+$/;

  if (!validName.test(owner) || !validName.test(repo)) {
    return res.status(400).json({
      success: false,
      message: "Invalid repository owner or name."
    });
  }

  next();
}

// Common error response
function handleGitHubError(res, error, context) {
  console.error(`${context}:`, error.message);

  return res.status(error.status || 500).json({
    success: false,
    message: error.message || `Unable to ${context.toLowerCase()}.`
  });
}

// GET all accessible GitHub repositories
router.get("/repos", async (req, res) => {
  try {
    const data = await githubRequest(
      "/user/repos?sort=updated&per_page=100&visibility=all&affiliation=owner,collaborator,organization_member"
    );

    const repositories = data.map((repo) => ({
      id: repo.id,
      name: repo.name,
      fullName: repo.full_name,
      description: repo.description,
      url: repo.html_url,
      isPrivate: repo.private,
      language: repo.language,
      stars: repo.stargazers_count,
      forks: repo.forks_count,
      updatedAt: repo.updated_at,
      defaultBranch: repo.default_branch
    }));

    return res.status(200).json({
      success: true,
      count: repositories.length,
      data: repositories
    });

  } catch (error) {
    return handleGitHubError(
      res,
      error,
      "Fetching GitHub repositories"
    );
  }
});

// GET repository details
router.get(
  "/repos/:owner/:repo",
  validateRepoParams,
  async (req, res) => {
    try {
      const { owner, repo } = req.params;

      const data = await githubRequest(
        `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`
      );

      const repository = {
        id: data.id,
        name: data.name,
        fullName: data.full_name,
        description: data.description,
        url: data.html_url,
        isPrivate: data.private,
        language: data.language,
        stars: data.stargazers_count,
        forks: data.forks_count,
        openIssues: data.open_issues_count,
        defaultBranch: data.default_branch,
        createdAt: data.created_at,
        updatedAt: data.updated_at,
        pushedAt: data.pushed_at,
        owner: {
          username: data.owner.login,
          avatarUrl: data.owner.avatar_url
        }
      };

      return res.status(200).json({
        success: true,
        data: repository
      });

    } catch (error) {
      return handleGitHubError(
        res,
        error,
        "Fetching repository details"
      );
    }
  }
);

// GET repository branches
router.get(
  "/repos/:owner/:repo/branches",
  validateRepoParams,
  async (req, res) => {
    try {
      const { owner, repo } = req.params;

      const data = await githubRequest(
        `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/branches?per_page=100`
      );

      const branches = data.map((branch) => ({
        name: branch.name,
        protected: branch.protected,
        commitSha: branch.commit.sha,
        commitUrl: branch.commit.url
      }));

      return res.status(200).json({
        success: true,
        count: branches.length,
        data: branches
      });

    } catch (error) {
      return handleGitHubError(
        res,
        error,
        "Fetching repository branches"
      );
    }
  }
);

// GET recent repository commits
router.get(
  "/repos/:owner/:repo/commits",
  validateRepoParams,
  async (req, res) => {
    try {
      const { owner, repo } = req.params;

      const data = await githubRequest(
        `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/commits?per_page=10`
      );

      const commits = data.map((item) => ({
        sha: item.sha,
        shortSha: item.sha.substring(0, 7),
        message: item.commit.message,
        authorName: item.commit.author?.name || "Unknown",
        authorDate: item.commit.author?.date || null,
        githubUsername: item.author?.login || null,
        avatarUrl: item.author?.avatar_url || null,
        url: item.html_url
      }));

      return res.status(200).json({
        success: true,
        count: commits.length,
        data: commits
      });

    } catch (error) {
      return handleGitHubError(
        res,
        error,
        "Fetching repository commits"
      );
    }
  }
);

// Export router
module.exports = router;
