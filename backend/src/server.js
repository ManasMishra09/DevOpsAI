
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");
const mongoose = require("mongoose");
require("dotenv").config();

const Project = require("./models/Project");
const githubRoutes = require("./routes/github");
const assistantRoutes = require("./routes/assistant");

const app = express();

// Security headers
app.use(helmet());

// CORS configuration
app.use(cors({
  origin: [
    "http://localhost:3000",
    "http://localhost:3001",
    "https://dev-ops-ai-beta.vercel.app"
  ]
}));

// Request body size limit
app.use(express.json({ limit: "1mb" }));

// API rate limiter
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests. Please try again later."
  }
});

// Apply rate limiting to API routes
app.use("/api", apiLimiter);

// API routes
app.use("/api/github", githubRoutes);
app.use("/api/assistant", assistantRoutes);

// Root endpoint
app.get("/", (req, res) => {
  res.status(200).json({
    message: "Welcome to DevOpsAI API",
    status: "Running",
    health: "/api/health",
    version: "1.0.0"
  });
});

// Health check
app.get("/api/health", (req, res) => {
  const databaseConnected = mongoose.connection.readyState === 1;

  res.status(databaseConnected ? 200 : 503).json({
    success: databaseConnected,
    message: databaseConnected
      ? "DevOpsAI API is running"
      : "Database connection unavailable",
    database: databaseConnected ? "Connected" : "Disconnected"
  });
});

// GET all projects
app.get("/api/projects", async (req, res) => {
  try {
    const projects = await Project.find().sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: projects.length,
      data: projects
    });
  } catch (error) {
    console.error("Get projects error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve projects"
    });
  }
});

// CREATE a project
app.post("/api/projects", async (req, res) => {
  try {
    const {
      name,
      description = "",
      techStack = "",
      status = "Planning"
    } = req.body;

    if (!name || typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Project name is required"
      });
    }

    if (
      typeof description !== "string" ||
      typeof techStack !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Description and techStack must be strings"
      });
    }

    if (name.trim().length > 100 ||
        description.length > 2000 ||
        techStack.length > 500) {
      return res.status(400).json({
        success: false,
        message: "One or more project fields exceed the allowed length"
      });
    }

    const newProject = await Project.create({
      name: name.trim(),
      description,
      techStack,
      status
    });

    res.status(201).json({
      success: true,
      message: "Project created successfully",
      data: newProject
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }

    console.error("Create project error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to create project"
    });
  }
});

// UPDATE a project
app.put("/api/projects/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, techStack, status } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID"
      });
    }

    if (
      name !== undefined &&
      (typeof name !== "string" || !name.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Project name cannot be empty"
      });
    }

    if (
      (description !== undefined && typeof description !== "string") ||
      (techStack !== undefined && typeof techStack !== "string")
    ) {
      return res.status(400).json({
        success: false,
        message: "Description and techStack must be strings"
      });
    }

    if (
      (name !== undefined && name.trim().length > 100) ||
      (description !== undefined && description.length > 2000) ||
      (techStack !== undefined && techStack.length > 500)
    ) {
      return res.status(400).json({
        success: false,
        message: "One or more project fields exceed the allowed length"
      });
    }

    const updates = {};

    if (name !== undefined) updates.name = name.trim();
    if (description !== undefined) updates.description = description;
    if (techStack !== undefined) updates.techStack = techStack;
    if (status !== undefined) updates.status = status;

    const updatedProject = await Project.findByIdAndUpdate(
      id,
      updates,
      {
        new: true,
        runValidators: true
      }
    );

    if (!updatedProject) {
      return res.status(404).json({
        success: false,
        message: "Project not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "Project updated successfully",
      data: updatedProject
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }

    console.error("Update project error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to update project"
    });
  }
});

// DELETE a project
app.delete("/api/projects/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID"
      });
    }

    const deletedProject = await Project.findByIdAndDelete(id);

    if (!deletedProject) {
      return res.status(404).json({
        success: false,
        message: "Project not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "Project deleted successfully"
    });
  } catch (error) {
    console.error("Delete project error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to delete project"
    });
  }
});

// Connect to MongoDB before starting the API server
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error("MONGODB_URI is missing from backend/.env");
    }

    await mongoose.connect(process.env.MONGODB_URI);

    console.log("MongoDB Atlas connected successfully");

    app.listen(PORT, () => {
      console.log(`DevOpsAI Backend running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Backend startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
