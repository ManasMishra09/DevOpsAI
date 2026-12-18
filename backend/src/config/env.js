
const logger = require("../utils/logger");

// Validate required environment variables
const validateEnvironment = () => {
  const errors = [];
  const warnings = [];

  // Validate MongoDB URI
  const mongoUri = process.env.MONGODB_URI;

  if (!mongoUri || !mongoUri.trim()) {
    errors.push("MONGODB_URI is required.");
  } else if (
    !/^mongodb(\+srv)?:\/\//i.test(mongoUri)
  ) {
    errors.push("MONGODB_URI must be a valid MongoDB connection URI.");
  }

  // Validate PORT
  const port = process.env.PORT || "5000";
  const parsedPort = Number(port);

  if (
    !Number.isInteger(parsedPort) ||
    parsedPort < 1 ||
    parsedPort > 65535
  ) {
    errors.push("PORT must be an integer between 1 and 65535.");
  }

  // Validate NODE_ENV
  const nodeEnv = process.env.NODE_ENV || "development";
  const allowedEnvironments = [
    "development",
    "production",
    "test"
  ];

  if (!allowedEnvironments.includes(nodeEnv)) {
    errors.push(
      "NODE_ENV must be development, production, or test."
    );
  }

  // Check optional integrations
  if (!process.env.GITHUB_TOKEN?.trim()) {
    warnings.push(
      "GITHUB_TOKEN is not configured. GitHub integration may be unavailable."
    );
  }

  if (!process.env.GEMINI_API_KEY?.trim()) {
    warnings.push(
      "GEMINI_API_KEY is not configured. AI assistant may be unavailable."
    );
  }

  // Report validation errors
  if (errors.length > 0) {
    errors.forEach((error) => {
      logger.error("Environment validation failed", {
        error
      });
    });

    throw new Error(
      "Backend startup aborted due to invalid environment configuration."
    );
  }

  // Report optional configuration warnings
  warnings.forEach((warning) => {
    logger.warn("Environment configuration warning", {
      warning
    });
  });

  logger.info("Environment configuration validated successfully", {
    environment: nodeEnv,
    port: parsedPort,
    mongodbConfigured: true,
    githubConfigured: Boolean(process.env.GITHUB_TOKEN?.trim()),
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim())
  });

  return {
    PORT: parsedPort,
    NODE_ENV: nodeEnv
  };
};

module.exports = validateEnvironment;
