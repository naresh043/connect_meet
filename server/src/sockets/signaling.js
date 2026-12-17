const SOCKET_EVENTS = require("./socketEvents");

const signaling = (io, socket) => {
  /*
  =====================================================
  OFFER
  =====================================================
  */

  socket.on(SOCKET_EVENTS.OFFER, ({ targetSocketId, offer }) => {
    try {
      if (!targetSocketId || !offer) {
        return;
      }

      const targetSocket = io.sockets.sockets.get(targetSocketId);

      if (!targetSocket) {
        return;
      }

      targetSocket.emit(SOCKET_EVENTS.OFFER, {
        senderSocketId: socket.id,
        senderUser: socket.data.user || {
          name: "Participant",
        },
        offer,
      });
    } catch (error) {
      console.error("❌ Offer error:", error);
    }
  });

  /*
  =====================================================
  ANSWER
  =====================================================
  */

  socket.on(SOCKET_EVENTS.ANSWER, ({ targetSocketId, answer }) => {
    try {
      if (!targetSocketId || !answer) {
        return;
      }

      const targetSocket = io.sockets.sockets.get(targetSocketId);

      if (!targetSocket) {
        return;
      }

      targetSocket.emit(SOCKET_EVENTS.ANSWER, {
        senderSocketId: socket.id,
        senderUser: socket.data.user || {
          name: "Participant",
        },
        answer,
      });
    } catch (error) {
      console.error("❌ Answer error:", error);
    }
  });

  /*
  =====================================================
  ICE CANDIDATE
  =====================================================
  */

  socket.on(SOCKET_EVENTS.ICE_CANDIDATE, ({ targetSocketId, candidate }) => {
    try {
      if (!targetSocketId || !candidate) {
        return;
      }

      const targetSocket = io.sockets.sockets.get(targetSocketId);

      if (!targetSocket) {
        return;
      }

      targetSocket.emit(SOCKET_EVENTS.ICE_CANDIDATE, {
        senderSocketId: socket.id,
        candidate,
      });
    } catch (error) {
      console.error("❌ ICE error:", error);
    }
  });
};

module.exports = signaling;
