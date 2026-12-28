const fs = require("fs");

const SECRET_FILE_MAPPINGS = {
  MONGODB_URI: "MONGODB_URI_FILE",
  GITHUB_TOKEN: "GITHUB_TOKEN_FILE",
  GEMINI_API_KEY: "GEMINI_API_KEY_FILE"
};

const loadSecrets = () => {
  for (const [environmentVariable, fileVariable] of Object.entries(
    SECRET_FILE_MAPPINGS
  )) {
    const secretFile = process.env[fileVariable];

    // Keep existing environment-variable configuration working.
    if (!secretFile) {
      continue;
    }

    try {
      const secretValue = fs.readFileSync(secretFile, "utf8").trim();

      if (!secretValue) {
        throw new Error("Secret file is empty.");
      }

      process.env[environmentVariable] = secretValue;
    } catch (error) {
      // Never include secret contents in error messages.
      throw new Error(
        `Unable to load ${environmentVariable} from its configured secret file: ${error.message}`
      );
    }
  }
};

module.exports = loadSecrets;
