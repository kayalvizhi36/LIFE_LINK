const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { acceptEmergencyRequest, rejectEmergencyRequest } = require("../utils/emergencyRequests");

function initializeSocket(server) {
  const origins = process.env.CLIENT_URL
    ? process.env.CLIENT_URL.split(",").map((origin) => origin.trim())
    : ["http://localhost:5174"];
  const io = new Server(server, {
    cors: { origin: origins, credentials: true },
  });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (typeof token !== "string" || !token) return next(new Error("Authentication required."));
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.sub).select("_id isActive");
      if (!user || !user.isActive) return next(new Error("Account unavailable."));
      socket.data.userId = String(user._id);
      return next();
    } catch (_error) {
      return next(new Error("Socket authentication failed."));
    }
  });

  io.on("connection", (socket) => {
    const userRoom = `user:${socket.data.userId}`;
    socket.join(userRoom);

    socket.on("requestAccepted", async (payload = {}, acknowledge = () => {}) => {
      const reply = typeof acknowledge === "function" ? acknowledge : () => {};
      try {
        const result = await acceptEmergencyRequest({
          requestId: payload?.requestId,
          donorId: socket.data.userId,
          io,
        });
        reply({ ok: true, ...result });
      } catch (error) {
        if (!error.statusCode) console.error("Socket emergency acceptance failed:", error);
        reply({ ok: false, message: error.statusCode ? error.message : "Could not accept this emergency request." });
      }
    });

    socket.on("rejectEmergencyRequest", async (payload = {}, acknowledge = () => {}) => {
      const reply = typeof acknowledge === "function" ? acknowledge : () => {};
      try {
        const result = await rejectEmergencyRequest({
          requestId: payload?.requestId,
          donorId: socket.data.userId,
        });
        reply({ ok: true, ...result });
      } catch (error) {
        if (!error.statusCode) console.error("Socket emergency rejection failed:", error);
        reply({ ok: false, message: error.statusCode ? error.message : "Could not reject this emergency request." });
      }
    });

    // Socket.IO automatically removes this authenticated socket from its user room on disconnect.
  });

  return io;
}

module.exports = initializeSocket;