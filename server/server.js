const http = require("http");
const mongoose = require("mongoose");
require("dotenv").config();

const app = require("./src/app");
const connectDB = require("./src/config/db");
const initializeSocket = require("./src/sockets/socketServer");

const PORT = process.env.PORT || 5000;

if (!process.env.JWT_SECRET) {
  console.error("Startup failed: JWT_SECRET is not configured");
  process.exit(1);
}

const server = http.createServer(app);
const io = initializeSocket(server);
app.set("io", io);

let isShuttingDown = false;

const gracefulShutdown = (signal) => {
  if (isShuttingDown) return;
  isShuttingDown = true;
  console.log(`\nReceived ${signal}. Shutting down gracefully...`);

  io.close(() => {
    server.close(async () => {
      try {
        await mongoose.connection.close();
      } catch (err) {
        console.error("Error closing MongoDB connection:", err.message);
      }
      process.exit(0);
    });
  });

  setTimeout(() => {
    console.error("Forced shutdown after timeout");
    process.exit(1);
  }, 10000).unref();
};

process.on("SIGINT", () => gracefulShutdown("SIGINT"));
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));

const startServer = async () => {
  try {
    await connectDB();

    server.listen(PORT, "0.0.0.0", () => {
      console.log(`Server running on port ${PORT}`);
      console.log(`http://localhost:${PORT}`);
      console.log("Socket.IO initialized");
    });
  } catch (error) {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  }
};

startServer();
