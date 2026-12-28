
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");
const mongoose = require("mongoose");
require("dotenv").config();

const loadSecrets = require("./config/loadSecrets");
loadSecrets();

const { randomUUID } = require("crypto");

const Project = require("./models/Project");
const githubRoutes = require("./routes/github");
const assistantRoutes = require("./routes/assistant");
const logsRoutes = require("./routes/logs");
const logger = require("./utils/logger");
const { recordRequest, getMetrics } = require("./utils/metrics");
const validateEnvironment = require("./config/env");

const app = express();

// Request correlation ID middleware
app.use((req, res, next) => {
  const incomingRequestId = req.get("X-Request-ID");

  const requestId =
    incomingRequestId &&
    /^[a-zA-Z0-9._-]{1,100}$/.test(incomingRequestId)
      ? incomingRequestId
      : randomUUID();

  req.requestId = requestId;
  res.setHeader("X-Request-ID", requestId);

  next();
});

// Request logging middleware
app.use((req, res, next) => {
  const startTime = Date.now();

  res.on("finish", () => {
    const duration = Date.now() - startTime;

    recordRequest(res.statusCode, duration, {
      requestId: req.requestId,
      method: req.method,
      path: req.originalUrl.split("?")[0]
    });

    const logData = {
      requestId: req.requestId,
      method: req.method,
      path: req.originalUrl.split("?")[0],
      statusCode: res.statusCode,
      duration: `${duration}ms`
    };

    if (res.statusCode >= 500) {
      logger.error("HTTP request failed", logData);
    } else if (res.statusCode >= 400) {
      logger.warn("HTTP request warning", logData);
    } else {
      logger.info("HTTP request completed", logData);
    }
  });

  next();
});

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

  // Exclude Kubernetes health checks from rate limiting
  skip: (req) => req.path === "/health",

  message: {
    success: false,
    message: "Too many requests. Please try again later."
  }
});

app.use("/api", apiLimiter);

// API routes
app.use("/api/github", githubRoutes);
app.use("/api/assistant", assistantRoutes);
app.use("/api/logs", logsRoutes);

// Root endpoint
app.get("/", (req, res) => {
  res.status(200).json({
    message: "Welcome to DevOpsAI API",
    status: "Running",
    health: "/api/health",
    version: "1.0.0"
  });
});

// Health endpoint
app.get("/api/health", (req, res) => {
  const dbState = mongoose.connection.readyState;

  const databaseStatus = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting"
  };

  const database = databaseStatus[dbState] || "unknown";

  const currentMetrics = getMetrics();
  const requests = currentMetrics.requests;

  const MAX_RESPONSE_TIME_MS = 1000;
  const MAX_SERVER_ERROR_RATE = 5;

  const serverErrorRate =
    requests.total > 0
      ? Number(
          ((requests.serverErrors / requests.total) * 100).toFixed(2)
        )
      : 0;

  const averageResponseTimeMs = requests.averageResponseTimeMs;

  const alerts = [];

  if (database !== "connected") {
    alerts.push({
      code: "DATABASE_DISCONNECTED",
      severity: "critical",
      message: "MongoDB is not connected."
    });
  }

  if (averageResponseTimeMs > MAX_RESPONSE_TIME_MS) {
    alerts.push({
      code: "HIGH_RESPONSE_TIME",
      severity: "warning",
      message: "Average API response time exceeded the threshold.",
      currentValue: averageResponseTimeMs,
      threshold: MAX_RESPONSE_TIME_MS
    });
  }

  if (serverErrorRate > MAX_SERVER_ERROR_RATE) {
    alerts.push({
      code: "HIGH_SERVER_ERROR_RATE",
      severity: "warning",
      message: "Server error rate exceeded the threshold.",
      currentValue: serverErrorRate,
      threshold: MAX_SERVER_ERROR_RATE
    });
  }

  const isUnhealthy = database !== "connected";
  const isDegraded = alerts.length > 0 && !isUnhealthy;

  const status = isUnhealthy
    ? "unhealthy"
    : isDegraded
      ? "degraded"
      : "healthy";

  res.status(isUnhealthy ? 503 : 200).json({
    success: !isUnhealthy,
    status,
    service: "DevOpsAI Backend",
    timestamp: new Date().toISOString(),
    uptime: Math.floor(process.uptime()),

    database: {
      status: database
    },

    checks: {
      averageResponseTimeMs,
      maxResponseTimeMs: MAX_RESPONSE_TIME_MS,
      serverErrorRate,
      maxServerErrorRate: MAX_SERVER_ERROR_RATE
    },

    alerts
  });
});

// API Metrics Endpoint
app.get("/api/metrics", (req, res) => {
  const dbState = mongoose.connection.readyState;

  const databaseStatus = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting"
  };

  res.status(200).json({
    success: true,
    service: "DevOpsAI Backend",
    timestamp: new Date().toISOString(),

    database: {
      status: databaseStatus[dbState] || "unknown",
      readyState: dbState
    },

    metrics: getMetrics()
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
    logger.error("Get projects failed", {
      requestId: req.requestId,
      method: req.method,
      path: req.originalUrl.split("?")[0],
      error: error.message,
      stack: error.stack
    });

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
    } = req.body || {};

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

    if (
      name.trim().length > 100 ||
      description.length > 2000 ||
      techStack.length > 500
    ) {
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

    logger.error("Create project failed", {
      requestId: req.requestId,
      method: req.method,
      path: req.originalUrl.split("?")[0],
      error: error.message,
      stack: error.stack
    });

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

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID"
      });
    }

    const { name, description, techStack, status } = req.body || {};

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
        returnDocument: "after",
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

    logger.error("Update project failed", {
      requestId: req.requestId,
      method: req.method,
      path: req.originalUrl.split("?")[0],
      error: error.message,
      stack: error.stack
    });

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
    logger.error("Delete project failed", {
      requestId: req.requestId,
      method: req.method,
      path: req.originalUrl.split("?")[0],
      error: error.message,
      stack: error.stack
    });

    res.status(500).json({
      success: false,
      message: "Failed to delete project"
    });
  }
});

// Handle unknown routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found"
  });
});

// Centralized error-handling middleware
app.use((error, req, res, next) => {
  logger.error("Unhandled application error", {
    requestId: req.requestId,
    error: error.message,
    stack: error.stack,
    method: req.method,
    path: req.originalUrl.split("?")[0]
  });

  if (res.headersSent) {
    return next(error);
  }

  res.status(error.status || 500).json({
    success: false,
    message: "Internal server error",
    requestId: req.requestId
  });
});

// MongoDB connection monitoring
mongoose.connection.on("connected", () => {
  logger.info("MongoDB connection established");
});

mongoose.connection.on("disconnected", () => {
  logger.warn("MongoDB connection disconnected");
});

mongoose.connection.on("reconnected", () => {
  logger.info("MongoDB connection re-established");
});

mongoose.connection.on("error", (error) => {
  logger.error("MongoDB connection error", {
    error: error.message,
    stack: error.stack
  });
});

// Graceful shutdown
let server;
let isShuttingDown = false;

const shutdown = async (signal) => {
  if (isShuttingDown) {
    logger.warn("Shutdown already in progress", { signal });
    return;
  }

  isShuttingDown = true;

  logger.info("Graceful shutdown initiated", { signal });

  const forceShutdownTimer = setTimeout(() => {
    logger.error("Graceful shutdown timed out. Forcing exit.");
    process.exit(1);
  }, 10000);

  forceShutdownTimer.unref();

  try {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((error) => {
          if (error) {
            reject(error);
          } else {
            resolve();
          }
        });
      });

      logger.info("HTTP server closed successfully");
    }

    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
      logger.info("MongoDB connection closed successfully");
    }

    clearTimeout(forceShutdownTimer);

    logger.info("Backend shutdown completed successfully");

    process.exit(0);
  } catch (error) {
    clearTimeout(forceShutdownTimer);

    logger.error("Graceful shutdown failed", {
      error: error.message,
      stack: error.stack
    });

    process.exit(1);
  }
};

// Start backend server
const startServer = async () => {
  try {
    // Validate configuration before connecting to MongoDB
    const config = validateEnvironment();
    const PORT = config.PORT;

    await mongoose.connect(process.env.MONGODB_URI);

    logger.info("MongoDB Atlas connected successfully");

    server = app.listen(PORT, () => {
      logger.info("DevOpsAI Backend started", {
        port: PORT,
        environment: config.NODE_ENV
      });
    });

    server.on("error", (error) => {
      logger.error("HTTP server error", {
        error: error.message,
        stack: error.stack
      });

      // Ensure startup/runtime listener errors don't leave the process running
      if (!server.listening) {
        process.exit(1);
      }
    });
  } catch (error) {
    logger.error("Backend startup failed", {
      error: error.message,
      stack: error.stack
    });

    process.exit(1);
  }
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

startServer();
