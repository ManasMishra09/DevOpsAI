
const test = require("node:test");
const assert = require("node:assert/strict");

const metricsModulePath = require.resolve("../src/utils/metrics");

// Create a fresh metrics module for every test.
// This prevents metrics from one test affecting another.
const loadFreshMetrics = () => {
  delete require.cache[metricsModulePath];

  return require("../src/utils/metrics");
};

test("should record successful HTTP requests", () => {
  const { recordRequest, getMetrics } = loadFreshMetrics();

  recordRequest(200, 100);

  const result = getMetrics();

  assert.equal(result.requests.total, 1);
  assert.equal(result.requests.successful, 1);
  assert.equal(result.requests.clientErrors, 0);
  assert.equal(result.requests.serverErrors, 0);
});

test("should record client errors", () => {
  const { recordRequest, getMetrics } = loadFreshMetrics();

  recordRequest(404, 50);

  const result = getMetrics();

  assert.equal(result.requests.total, 1);
  assert.equal(result.requests.clientErrors, 1);
  assert.equal(result.requests.successful, 0);
});

test("should record server errors", () => {
  const { recordRequest, getMetrics } = loadFreshMetrics();

  recordRequest(500, 200);

  const result = getMetrics();

  assert.equal(result.requests.total, 1);
  assert.equal(result.requests.serverErrors, 1);
  assert.equal(result.requests.successful, 0);
});

test("should calculate average response time correctly", () => {
  const { recordRequest, getMetrics } = loadFreshMetrics();

  recordRequest(200, 100);
  recordRequest(200, 200);
  recordRequest(200, 300);

  const result = getMetrics();

  assert.equal(result.requests.total, 3);
  assert.equal(result.requests.averageResponseTimeMs, 200);
});

test("should store request details correctly", () => {
  const { recordRequest, getMetrics } = loadFreshMetrics();

  recordRequest(201, 120, {
    requestId: "test-request-123",
    method: "POST",
    path: "/api/projects"
  });

  const result = getMetrics();
  const recentRequest = result.recentRequests[0];

  assert.equal(recentRequest.requestId, "test-request-123");
  assert.equal(recentRequest.method, "POST");
  assert.equal(recentRequest.path, "/api/projects");
  assert.equal(recentRequest.statusCode, 201);
  assert.equal(recentRequest.durationMs, 120);
  assert.ok(recentRequest.timestamp);
});

test("should retain only the latest 20 requests", () => {
  const { recordRequest, getMetrics } = loadFreshMetrics();

  for (let i = 1; i <= 25; i++) {
    recordRequest(200, 10, {
      requestId: `request-${i}`,
      method: "GET",
      path: `/api/test/${i}`
    });
  }

  const result = getMetrics();

  assert.equal(result.requests.total, 25);
  assert.equal(result.recentRequests.length, 20);

  // Most recent request should be first.
  assert.equal(result.recentRequests[0].requestId, "request-25");

  // Oldest retained request should be request-6.
  assert.equal(result.recentRequests[19].requestId, "request-6");
});

test("should return zero average response time when no requests exist", () => {
  const { getMetrics } = loadFreshMetrics();

  const result = getMetrics();

  assert.equal(result.requests.total, 0);
  assert.equal(result.requests.averageResponseTimeMs, 0);
});
