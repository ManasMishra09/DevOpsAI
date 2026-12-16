
const winston = require("winston");

const logger = winston.createLogger({
  level: process.env.NODE_ENV === "production" ? "info" : "debug",

  // Metadata automatically included in every log entry
  defaultMeta: {
    service: "DevOpsAI Backend",
    environment: process.env.NODE_ENV || "development",
    processId: process.pid
  },

  format: winston.format.combine(
    winston.format.timestamp({
      format: "YYYY-MM-DD HH:mm:ss"
    }),

    winston.format.errors({
      stack: true
    }),

    winston.format.splat(),

    winston.format.json()
  ),

  transports: [
    new winston.transports.Console()
  ]
});

module.exports = logger;
