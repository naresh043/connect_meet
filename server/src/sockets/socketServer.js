const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");

const User = require("../models/User");
const meetingSocket = require("./meetingSocket");
const signaling = require("./signaling");
const chatSocket = require("./chatSocket");

const initializeSocket = (server) => {
  /*
  =====================================================
  CORS
  =====================================================
  */

  const allowedOrigins = process.env.CLIENT_URL
    ? process.env.CLIENT_URL.split(",")
        .map((url) => url.trim())
        .filter(Boolean)
    : ["http://localhost:5173"];

  /*
  =====================================================
  SOCKET.IO SERVER
  =====================================================
  */

  const io = new Server(server, {
    cors: {
      origin: allowedOrigins,
      methods: ["GET", "POST"],
      credentials: true,
    },

    transports: ["polling", "websocket"],
  });

  /*
  =====================================================
  JWT AUTHENTICATION MIDDLEWARE
  =====================================================
  */

  io.use(async (socket, next) => {
    try {
      const authHeader = socket.handshake.headers?.authorization;
      const bearerToken =
        typeof authHeader === "string" && authHeader.startsWith("Bearer ")
          ? authHeader.split(" ")[1]
          : null;

      const token = socket.handshake.auth?.token || bearerToken;

      if (!token) {
        return next(new Error("Authentication token is required"));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      const user = await User.findById(decoded.userId).select("_id name email");

      if (!user) {
        return next(new Error("Authenticated user not found"));
      }

      socket.data.authUser = {
        id: user._id.toString(),
        name: user.name || "Participant",
        email: user.email || "",
      };

      return next();
    } catch (error) {
      console.error("Socket auth error:", error.message);
      return next(new Error("Authentication failed"));
    }
  });

  /*
  =====================================================
  CONNECTION
  =====================================================
  */

  io.on("connection", (socket) => {
    console.log(`🟢 Socket connected: ${socket.id}`);

    /*
    ===================================================
    MEETING ROOM
    ===================================================
    */

    meetingSocket(io, socket);

    /*
    ===================================================
    WEBRTC SIGNALING
    ===================================================
    */

    signaling(io, socket);

    /*
    ===================================================
    CHAT
    ===================================================
    */

    chatSocket(io, socket);

    /*
    ===================================================
    DISCONNECT
    ===================================================
    */

    socket.on("disconnect", (reason) => {
      console.log(`🔴 Main socket disconnected: ${socket.id}`, reason);
    });
  });

  return io;
};

module.exports = initializeSocket;
