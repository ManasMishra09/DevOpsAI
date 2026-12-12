
const express = require("express");

const router = express.Router();

const GITHUB_API_URL = "https://api.github.com";

// GET all accessible GitHub repositories
router.get("/repos", async (req, res) => {
  try {
    const token = process.env.GITHUB_TOKEN;

    if (!token) {
      return res.status(500).json({
        success: false,
        message: "GitHub token is not configured."
      });
    }

    const response = await fetch(
      `${GITHUB_API_URL}/user/repos?sort=updated&per_page=100&visibility=all&affiliation=owner,collaborator,organization_member`,
      {
        method: "GET",
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: `Bearer ${token}`,
          "X-GitHub-Api-Version": "2022-11-28",
          "User-Agent": "DevOpsAI"
        }
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("GitHub API error:", response.status, data.message);

      return res.status(response.status).json({
        success: false,
        message: data.message || "Unable to fetch repositories."
      });
    }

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
    console.error("GitHub repositories error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching GitHub repositories."
    });
  }
});

// Important: Export the router directly
module.exports = router;
