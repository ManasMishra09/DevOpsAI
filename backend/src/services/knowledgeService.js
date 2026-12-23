
const fs = require("fs/promises");
const path = require("path");

const KNOWLEDGE_DIRECTORY = path.join(__dirname, "../knowledge");

const MAX_CHUNK_LENGTH = 1200;
const DEFAULT_RESULT_LIMIT = 3;

const STOP_WORDS = new Set([
    "a", "an", "and", "are", "as", "at", "be", "been",
    "by", "can", "do", "does", "for", "from", "how",
    "i", "in", "is", "it", "of", "on", "or", "the",
    "this", "to", "was", "what", "when", "where",
    "which", "with", "why", "you", "your"
]);

function tokenize(text) {
    return text
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, " ")
        .split(/\s+/)
        .filter((word) => word.length > 1 && !STOP_WORDS.has(word));
}

function splitIntoChunks(content, source) {
    const lines = content.split(/\r?\n/);

    const chunks = [];
    let currentHeading = "General";
    let currentContent = [];

    function saveChunk() {
        const text = currentContent.join("\n").trim();

        if (!text) return;

        chunks.push({
            source,
            heading: currentHeading,
            content: text
        });

        currentContent = [];
    }

    for (const line of lines) {
        const headingMatch = line.match(/^#{1,6}\s+(.+)$/);

        if (headingMatch) {
            saveChunk();
            currentHeading = headingMatch[1].trim();
            continue;
        }

        currentContent.push(line);

        const currentLength = currentContent.join("\n").length;

        if (currentLength >= MAX_CHUNK_LENGTH) {
            saveChunk();
        }
    }

    saveChunk();

    return chunks;
}

async function loadKnowledgeBase() {
    const files = await fs.readdir(KNOWLEDGE_DIRECTORY);

    const markdownFiles = files.filter(
        (file) => file.toLowerCase().endsWith(".md")
    );

    const allChunks = [];

    for (const file of markdownFiles) {
        const filePath = path.join(KNOWLEDGE_DIRECTORY, file);
        const content = await fs.readFile(filePath, "utf8");

        const chunks = splitIntoChunks(content, file);

        allChunks.push(...chunks);
    }

    return allChunks;
}

function calculateScore(queryTokens, chunk) {
    const headingTokens = tokenize(chunk.heading);
    const contentTokens = tokenize(chunk.content);

    const contentCounts = new Map();

    for (const token of contentTokens) {
        contentCounts.set(
            token,
            (contentCounts.get(token) || 0) + 1
        );
    }

    let score = 0;

    for (const token of queryTokens) {
        if (headingTokens.includes(token)) {
            score += 4;
        }

        const occurrences = contentCounts.get(token) || 0;

        if (occurrences > 0) {
            score += Math.min(occurrences, 3);
        }
    }

    return score;
}

async function retrieveRelevantKnowledge(query, options = {}) {
    if (typeof query !== "string" || !query.trim()) {
        throw new Error("A non-empty search query is required.");
    }

    const requestedLimit = Number(options.limit);

    const limit = Number.isInteger(requestedLimit)
        ? Math.min(Math.max(requestedLimit, 1), 5)
        : DEFAULT_RESULT_LIMIT;

    const queryTokens = [...new Set(tokenize(query))];

    if (queryTokens.length === 0) {
        return [];
    }

    const knowledgeChunks = await loadKnowledgeBase();

    const rankedResults = knowledgeChunks
    .map((chunk) => ({
        ...chunk,
        score: calculateScore(queryTokens, chunk)
    }))
    .filter((chunk) => chunk.score > 0)
    .sort((a, b) => b.score - a.score);

const bestScore = rankedResults[0]?.score || 0;

// Exclude results significantly less relevant than the best match.
const results = rankedResults
    .filter((chunk) => chunk.score >= bestScore * 0.6)
    .slice(0, limit);

    return results;
}

module.exports = {
    retrieveRelevantKnowledge,
    loadKnowledgeBase
};
