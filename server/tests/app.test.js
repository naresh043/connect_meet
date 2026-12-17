const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const jwt = require("jsonwebtoken");

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret-for-unit-tests";

const authMiddleware = require("../src/middleware/authMiddleware");
const { createRateLimiter } = require("../src/middleware/rateLimitMiddleware");
const { registerUser, loginUser, updateProfile } = require("../src/controllers/authController");
const { createMeeting } = require("../src/controllers/meetingController");
const serverSocketEvents = require("../src/sockets/socketEvents");
const app = require("../src/app");

const createMockRes = () => {
  const headers = {};
  const res = {
    statusCode: 200,
    body: null,
    setHeader(name, value) {
      headers[name.toLowerCase()] = value;
    },
    getHeader(name) {
      return headers[name.toLowerCase()];
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
};

test("authMiddleware rejects missing, malformed, and invalid tokens", () => {
  const missingRes = createMockRes();
  let nextCalled = false;
  authMiddleware({ headers: {} }, missingRes, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, false);
  assert.equal(missingRes.statusCode, 401);

  const malformedRes = createMockRes();
  authMiddleware({ headers: { authorization: "Basic abc" } }, malformedRes, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, false);
  assert.equal(malformedRes.statusCode, 401);

  const invalidRes = createMockRes();
  authMiddleware({ headers: { authorization: "Bearer not.a.jwt" } }, invalidRes, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, false);
  assert.equal(invalidRes.statusCode, 401);
  assert.equal(invalidRes.body.message, "Invalid token");
});

test("authMiddleware attaches decoded payload for valid JWT", () => {
  const token = jwt.sign({ userId: "user-123" }, process.env.JWT_SECRET, {
    expiresIn: "1h",
  });
  const req = { headers: { authorization: `Bearer ${token}` } };
  const res = createMockRes();
  let nextCalled = false;

  authMiddleware(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
  assert.equal(req.user.userId, "user-123");
});

test("rateLimitMiddleware allows up to max and blocks excess with 429", () => {
  const limiter = createRateLimiter({ windowMs: 60000, max: 2, message: "Slow down" });

  for (let i = 0; i < 2; i += 1) {
    const res = createMockRes();
    let passed = false;
    limiter({ ip: "1.2.3.4" }, res, () => {
      passed = true;
    });
    assert.equal(passed, true);
  }

  const blockedRes = createMockRes();
  let blockedNext = false;
  limiter({ ip: "1.2.3.4" }, blockedRes, () => {
    blockedNext = true;
  });

  assert.equal(blockedNext, false);
  assert.equal(blockedRes.statusCode, 429);
  assert.equal(blockedRes.body.message, "Slow down");
  assert.ok(Number(blockedRes.getHeader("retry-after")) >= 1);
});

test("authController validates registration, login, and profile inputs", async () => {
  const badEmailRes = createMockRes();
  await registerUser(
    { body: { name: "Alex", email: "not-an-email", password: "password123" } },
    badEmailRes,
  );
  assert.equal(badEmailRes.statusCode, 400);

  const shortPassRes = createMockRes();
  await registerUser(
    { body: { name: "Alex", email: "alex@example.com", password: "123" } },
    shortPassRes,
  );
  assert.equal(shortPassRes.statusCode, 400);

  const emptyLoginRes = createMockRes();
  await loginUser({ body: { email: "", password: "" } }, emptyLoginRes);
  assert.equal(emptyLoginRes.statusCode, 400);

  const emptyProfileRes = createMockRes();
  await updateProfile({ user: { userId: "u1" }, body: { name: "   " } }, emptyProfileRes);
  assert.equal(emptyProfileRes.statusCode, 400);
});

test("meetingController validates createMeeting inputs", async () => {
  const noTitleRes = createMockRes();
  await createMeeting({ user: { userId: "u1" }, body: { title: "   " } }, noTitleRes);
  assert.equal(noTitleRes.statusCode, 400);

  const badDateRes = createMockRes();
  await createMeeting(
    {
      user: { userId: "u1" },
      body: { title: "Sync", scheduledFor: "invalid-date" },
    },
    badDateRes,
  );
  assert.equal(badDateRes.statusCode, 400);
});

test("server HTTP endpoints serve health, security headers, and 404 JSON", async () => {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const rootRes = await fetch(`${baseUrl}/`);
    assert.equal(rootRes.status, 200);
    assert.equal(rootRes.headers.get("x-content-type-options"), "nosniff");
    assert.equal(rootRes.headers.get("x-frame-options"), "DENY");
    const rootJson = await rootRes.json();
    assert.equal(rootJson.success, true);

    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = await healthRes.json();
    assert.equal(healthJson.success, true);
    assert.equal(healthJson.status, "ok");
    assert.ok(typeof healthJson.uptimeSeconds === "number");

    const notFoundRes = await fetch(`${baseUrl}/api/does-not-exist`);
    assert.equal(notFoundRes.status, 404);
    const notFoundJson = await notFoundRes.json();
    assert.equal(notFoundJson.success, false);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test("server and client socketEvents stay in sync", () => {
  const clientEventsSource = fs.readFileSync(
    path.resolve(__dirname, "../../client/src/socket/socketEvents.js"),
    "utf8",
  );

  Object.entries(serverSocketEvents).forEach(([key, value]) => {
    assert.match(
      clientEventsSource,
      new RegExp(`${key}:\\s*["']${value}["']`),
      `Missing or mismatched client socket event: ${key} -> ${value}`,
    );
  });
});
