const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");

const chatRoutes = require("./routes/chatRoutes");

const app = express();

app.disable("x-powered-by");

/*
 *=====================================================*
 *SECURITY HEADERS
 *=====================================================*
 */

app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader(
    "Permissions-Policy",
    "camera=(self), microphone=(self), display-capture=(self)",
  );
  next();
});

/*
 *=====================================================*
 *MIDDLEWARE
 *=====================================================*
 */

app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: true, limit: "100kb" }));

const allowedOrigins = process.env.CLIENT_URL
  ? process.env.CLIENT_URL.split(",")
      .map((url) => url.trim())
      .filter(Boolean)
  : ["http://localhost:5173"];

app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      const corsError = new Error("Not allowed by CORS");
      corsError.statusCode = 403;
      return callback(corsError);
    },
    credentials: true,
  }),
);

/*
 *=====================================================*
 *HEALTH CHECK
 *=====================================================*
 */

const DB_STATES = {
  0: "disconnected",
  1: "connected",
  2: "connecting",
  3: "disconnecting",
};

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "ConnectMeet API is running",
  });
});

app.get("/api/health", (req, res) => {
  const readyState = mongoose.connection?.readyState ?? 0;

  res.status(200).json({
    success: true,
    status: "ok",
    dbState: DB_STATES[readyState] || "unknown",
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

/*
 *=====================================================*
 *API ROUTES
 *=====================================================*
 */

app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/meetings", require("./routes/meetingRoutes"));
app.use("/api/meetings", chatRoutes);

/*
 *=====================================================*
 *404 HANDLER
 *=====================================================*
 */

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

/*
 *=====================================================*
 *GLOBAL ERROR HANDLER
 *=====================================================*
 */

app.use((err, req, res, _next) => {
  void _next;
  if (process.env.NODE_ENV !== "test") {
    console.error("Error:", err);
  }

  const statusCode = err.statusCode || 500;

  res.status(statusCode).json({
    success: false,
    message: err.message || "Internal Server Error",
  });
});

module.exports = app;
