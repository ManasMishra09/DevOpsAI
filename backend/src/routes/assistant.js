
const express = require("express");
const { GoogleGenAI } = require("@google/genai");

const router = express.Router();

const MODEL_NAME = "gemini-3.5-flash-lite";
const MAX_RETRIES = 2;

const SYSTEM_INSTRUCTION = `
You are DevOpsAI Assistant, an expert AI assistant for software developers
and DevOps engineers.

Your responsibilities:
1. Explain programming concepts and code.
2. Help debug errors and troubleshoot applications.
3. Assist with JavaScript, TypeScript, React, Next.js, Node.js,
   Express, MongoDB, Git, GitHub and DevOps.
4. Explain CI/CD pipelines, deployments, Docker and monitoring.
5. Analyze logs and suggest possible root causes.
6. Provide practical, step-by-step solutions.

Guidelines:
- Give clear and beginner-friendly explanations.
- Use code examples when helpful.
- Explain the reason behind suggested fixes.
- Never claim to have executed code or accessed a system.
- Never request passwords, API keys or private credentials.
- Warn users before suggesting destructive commands.
`;

const delay = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms));

const generateWithRetry = async (ai, conversation) => {
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      return await ai.models.generateContent({
        model: MODEL_NAME,
        contents: conversation,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          temperature: 0.7,
          maxOutputTokens: 2048
        }
      });
    } catch (error) {
      const status = Number(error.status || error.code);

      if (status === 503 && attempt < MAX_RETRIES) {
        const waitTime = 1000 * Math.pow(2, attempt);

        console.log(
          `Gemini temporarily unavailable. Retry ${attempt + 1}/${MAX_RETRIES} in ${waitTime}ms.`
        );

        await delay(waitTime);
        continue;
      }

      throw error;
    }
  }
};

router.post("/chat", async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        success: false,
        message: "Gemini API key is not configured."
      });
    }

    const { messages } = req.body;

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({
        success: false,
        message: "A non-empty messages array is required."
      });
    }

    if (messages.length > 20) {
      return res.status(400).json({
        success: false,
        message: "Maximum 20 messages are allowed per request."
      });
    }

    const validMessages = messages.every(
      (item) =>
        item &&
        ["user", "assistant"].includes(item.role) &&
        typeof item.content === "string" &&
        item.content.trim().length > 0 &&
        item.content.length <= 10000
    );

    if (!validMessages) {
      return res.status(400).json({
        success: false,
        message: "Invalid message format or message length."
      });
    }

    const conversation = messages.map((item) => ({
      role: item.role === "assistant" ? "model" : "user",
      parts: [{ text: item.content.trim() }]
    }));

    const ai = new GoogleGenAI({ apiKey });

    const response = await generateWithRetry(ai, conversation);

    const reply = response.text;

    if (!reply) {
      return res.status(502).json({
        success: false,
        message: "The AI model returned an empty response."
      });
    }

    return res.status(200).json({
      success: true,
      message: "AI response generated successfully.",
      data: {
        reply,
        model: MODEL_NAME
      }
    });

  } catch (error) {
    const status = Number(error.status || error.code);

    console.error("========== GEMINI ERROR ==========");
    console.error("HTTP Status:", status || "Unknown");
    console.error("Error Name:", error.name);
    console.error("Error Message:", error.message);
    console.error("==================================");

    if (status === 429) {
      return res.status(429).json({
        success: false,
        message: "Gemini usage limit reached. Please try again later."
      });
    }

    if (status === 503) {
      return res.status(503).json({
        success: false,
        message: "Gemini is temporarily experiencing high demand. Please try again shortly."
      });
    }

    if (status === 401 || status === 403) {
      return res.status(502).json({
        success: false,
        message: "Gemini API authentication or access failed. Check your API key and model access."
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to generate an AI response. Please try again."
    });
  }
});

module.exports = router;
