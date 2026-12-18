const SOCKET_EVENTS = require("./socketEvents");
const Meeting = require("../models/Meeting");
const Participant = require("../models/Participant");

/*
 * =====================================================
 * CONNECTED USERS
 * =====================================================
 *
 * socketId -> {
 *   meetingId,
 *   user
 * }
 */

const connectedUsers = new Map();

/*
 * =====================================================
 * USER CONNECTION INDEX
 * =====================================================
 *
 * `${meetingId}:${userId}` -> socketId
 *
 * This prevents the same user from creating multiple
 * participant entries in the same meeting.
 */

const userMeetingSockets = new Map();

const getUserId = (user) => {
  return user?.id || user?._id?.toString() || user?.userId || null;
};

const getUserMeetingKey = (meetingId, userId) => {
  return `${meetingId}:${userId}`;
};

const removeSocketFromIndexes = (socketId) => {
  const participant = connectedUsers.get(socketId);

  if (!participant) {
    return null;
  }

  const userId = getUserId(participant.user);

  if (userId && participant.meetingId) {
    const key = getUserMeetingKey(participant.meetingId, userId);

    if (userMeetingSockets.get(key) === socketId) {
      userMeetingSockets.delete(key);
    }
  }

  connectedUsers.delete(socketId);
  return participant;
};

const markParticipantLeft = async (meetingId, userId) => {
  try {
    if (!meetingId || !userId) return;

    const meeting = await Meeting.findOne({ meetingId }).select("_id");
    if (!meeting) return;

    await Participant.updateOne(
      { meeting: meeting._id, user: userId, leftAt: null },
      { $set: { leftAt: new Date() } },
    );
  } catch (error) {
    console.error("❌ Failed to update participant leftAt:", error.message);
  }
};

const ALLOWED_REACTIONS = new Set(["👍", "👏", "❤️", "🎉", "😂", "😮"]);
const REACTION_COOLDOWN_MS = 350;

const meetingSocket = (io, socket) => {
  let currentMeetingId = null;
  let lastReactionAt = 0;

  /**
   * =====================================================
   * JOIN ROOM
   * =====================================================
   */

  socket.on(SOCKET_EVENTS.JOIN_ROOM, async ({ meetingId, user } = {}) => {
    try {
      if (typeof meetingId !== "string" || !meetingId.trim()) {
        console.warn("⚠️ JOIN_ROOM missing meetingId");
        return;
      }

      const roomId = meetingId.trim().toUpperCase();
      const authUser = socket.data.authUser;
      const userId = getUserId(authUser);

      if (!authUser || !userId) {
        console.warn(`⚠️ JOIN_ROOM rejected: missing verified authUser (${socket.id})`);

        socket.emit(SOCKET_EVENTS.MEETING_ERROR, {
          code: "UNAUTHORIZED",
          message: "Authentication is required to join the meeting.",
        });

        return;
      }

      if (currentMeetingId) {
        console.warn(
          `⚠️ Socket ${socket.id} already joined ${currentMeetingId}`,
        );

        return;
      }

      const meeting = await Meeting.findOne({ meetingId: roomId }).select(
        "_id meetingId status isLocked host",
      );

      if (!meeting) {
        socket.emit(SOCKET_EVENTS.MEETING_ERROR, {
          code: "NOT_FOUND",
          message: "Meeting not found.",
        });
        return;
      }

      if (meeting.status === "ended") {
        socket.emit(SOCKET_EVENTS.MEETING_ERROR, {
          code: "ENDED",
          message: "This meeting has already ended.",
        });
        return;
      }

      const isHost = meeting.host && meeting.host.toString() === userId.toString();

      if (meeting.isLocked && !isHost) {
        socket.emit(SOCKET_EVENTS.MEETING_ERROR, {
          code: "LOCKED",
          message: "This meeting is locked by the host.",
        });
        return;
      }

      if (meeting.status === "scheduled" && !isHost) {
        socket.emit(SOCKET_EVENTS.MEETING_ERROR, {
          code: "SCHEDULED",
          message: "This meeting has not started yet.",
        });
        return;
      }

      if (meeting.status === "scheduled" && isHost) {
        meeting.status = "active";
        meeting.startedAt = meeting.startedAt || new Date();
        await meeting.save();
      }

      // Ensure participant record exists & is marked active
      await Participant.findOneAndUpdate(
        { meeting: meeting._id, user: userId },
        {
          $set: {
            role: isHost ? "host" : "participant",
            leftAt: null,
          },
          $setOnInsert: {
            joinedAt: new Date(),
          },
        },
        { upsert: true, new: true },
      );

      /**
       * =================================================
       * NORMALIZE USER (SERVER-VERIFIED IDENTITY)
       * =================================================
       */

      const normalizedUser = {
        id: authUser.id,
        name: authUser.name || "Participant",
        email: authUser.email || "",
        isHost: Boolean(isHost),
        isMuted: Boolean(user?.isMuted),
        isCameraOff: Boolean(user?.isCameraOff),
        isScreenSharing: Boolean(user?.isScreenSharing),
        isHandRaised: Boolean(user?.isHandRaised),
      };

      /**
       * =================================================
       * CHECK DUPLICATE USER
       * =================================================
       */

      const userMeetingKey = getUserMeetingKey(roomId, userId);
      const existingSocketId = userMeetingSockets.get(userMeetingKey);

      if (existingSocketId && existingSocketId !== socket.id) {
        const existingSocket = io.sockets.sockets.get(existingSocketId);

        console.log(
          `♻️ Replacing duplicate connection | user=${normalizedUser.name} | old=${existingSocketId} | new=${socket.id}`,
        );

        if (existingSocket) {
          existingSocket.data.replaced = true;

          existingSocket.to(roomId).emit(SOCKET_EVENTS.USER_LEFT, {
            socketId: existingSocketId,
            userName: normalizedUser.name,
            replaced: true,
          });

          existingSocket.leave(roomId);
          existingSocket.disconnect(true);
        }

        removeSocketFromIndexes(existingSocketId);
      }

      /**
       * =================================================
       * STORE USER ON SOCKET
       * =================================================
       */

      socket.data.user = normalizedUser;

      /**
       * =================================================
       * JOIN SOCKET.IO ROOM
       * =================================================
       */

      socket.join(roomId);
      currentMeetingId = roomId;

      /**
       * =================================================
       * SAVE SOCKET
       * =================================================
       */

      connectedUsers.set(socket.id, {
        meetingId: roomId,
        user: normalizedUser,
      });

      userMeetingSockets.set(userMeetingKey, socket.id);

      /**
       * =================================================
       * GET EXISTING USERS
       * =================================================
       */

      const room = io.sockets.adapter.rooms.get(roomId);
      const existingUsers = [];

      if (room) {
        room.forEach((socketId) => {
          if (socketId === socket.id) {
            return;
          }

          const participant = connectedUsers.get(socketId);

          if (!participant) {
            return;
          }

          const participantUserId = getUserId(participant.user);

          if (participantUserId === userId) {
            return;
          }

          existingUsers.push({
            socketId,
            user: participant.user || {
              name: "Participant",
              isHost: false,
              isMuted: false,
              isCameraOff: false,
              isScreenSharing: false,
            },
          });
        });
      }

      /**
       * =================================================
       * SEND EXISTING USERS
       * =================================================
       */

      socket.emit(SOCKET_EVENTS.EXISTING_USERS, {
        users: existingUsers,
        isLocked: Boolean(meeting.isLocked),
      });

      /**
       * =================================================
       * NOTIFY EXISTING USERS
       * =================================================
       */

      socket.to(roomId).emit(SOCKET_EVENTS.USER_JOINED, {
        socketId: socket.id,
        user: normalizedUser,
      });

      console.log(`👤 ${normalizedUser.name} joined ${roomId} (${existingUsers.length} existing)`);
    } catch (error) {
      console.error("❌ JOIN_ROOM error:", error);
      socket.emit(SOCKET_EVENTS.MEETING_ERROR, {
        code: "JOIN_FAILED",
        message: "Unable to join the meeting room.",
      });
    }
  });

  /**
   * =====================================================
   * CAMERA TOGGLE
   * =====================================================
   */

  socket.on("camera-toggle", ({ meetingId, isCameraOff } = {}) => {
    try {
      if (!meetingId || currentMeetingId !== meetingId) {
        return;
      }

      const participant = connectedUsers.get(socket.id);

      if (participant) {
        participant.user = {
          ...participant.user,
          isCameraOff: Boolean(isCameraOff),
        };

        connectedUsers.set(socket.id, participant);
      }

      socket.to(meetingId).emit("camera-toggle", {
        socketId: socket.id,
        isCameraOff: Boolean(isCameraOff),
      });

      console.log(`📹 ${socket.id} camera: ${isCameraOff ? "OFF" : "ON"}`);
    } catch (error) {
      console.error("❌ Camera toggle error:", error);
    }
  });

  /**
   * =====================================================
   * MIC TOGGLE
   * =====================================================
   */

  socket.on("mic-toggle", ({ meetingId, isMuted } = {}) => {
    try {
      if (!meetingId || currentMeetingId !== meetingId) {
        return;
      }

      const participant = connectedUsers.get(socket.id);

      if (participant) {
        participant.user = {
          ...participant.user,
          isMuted: Boolean(isMuted),
        };

        connectedUsers.set(socket.id, participant);
      }

      socket.to(meetingId).emit("mic-toggle", {
        socketId: socket.id,
        isMuted: Boolean(isMuted),
      });

      console.log(`🎤 ${socket.id} mic: ${isMuted ? "MUTED" : "UNMUTED"}`);
    } catch (error) {
      console.error("❌ Mic toggle error:", error);
    }
  });

  /**
   * =====================================================
   * SCREEN SHARE STARTED / STOPPED
   * =====================================================
   */

  const handleScreenShareToggle = (isScreenSharing) => ({ meetingId } = {}) => {
    try {
      const roomId = meetingId || currentMeetingId;

      if (!roomId || currentMeetingId !== roomId) {
        return;
      }

      const participant = connectedUsers.get(socket.id);

      if (participant) {
        participant.user = {
          ...participant.user,
          isScreenSharing: Boolean(isScreenSharing),
        };

        connectedUsers.set(socket.id, participant);
      }

      const eventName = isScreenSharing
        ? SOCKET_EVENTS.SCREEN_SHARE_STARTED
        : SOCKET_EVENTS.SCREEN_SHARE_STOPPED;

      socket.to(roomId).emit(eventName, {
        socketId: socket.id,
        isScreenSharing: Boolean(isScreenSharing),
        userName: socket.data?.user?.name || "Participant",
      });
    } catch (error) {
      console.error("❌ Screen share toggle error:", error);
    }
  };

  socket.on(SOCKET_EVENTS.SCREEN_SHARE_STARTED, handleScreenShareToggle(true));
  socket.on(SOCKET_EVENTS.SCREEN_SHARE_STOPPED, handleScreenShareToggle(false));

  /**
   * =====================================================
   * RAISE / LOWER HAND
   * =====================================================
   */

  socket.on(SOCKET_EVENTS.HAND_RAISE_TOGGLE, ({ meetingId, isHandRaised } = {}) => {
    try {
      const roomId = (meetingId || currentMeetingId || "").trim().toUpperCase();
      if (!roomId || currentMeetingId !== roomId) {
        return;
      }

      const nextRaised = Boolean(isHandRaised);
      const participant = connectedUsers.get(socket.id);

      if (participant) {
        participant.user = {
          ...participant.user,
          isHandRaised: nextRaised,
        };
        connectedUsers.set(socket.id, participant);
      }

      socket.to(roomId).emit(SOCKET_EVENTS.HAND_RAISE_TOGGLE, {
        socketId: socket.id,
        isHandRaised: nextRaised,
        userName: socket.data?.user?.name || "Participant",
      });
    } catch (error) {
      console.error("❌ Hand raise toggle error:", error);
    }
  });

  /**
   * =====================================================
   * LIVE EMOJI REACTIONS
   * =====================================================
   */

  socket.on(SOCKET_EVENTS.MEETING_REACTION, ({ meetingId, emoji } = {}) => {
    try {
      const roomId = (meetingId || currentMeetingId || "").trim().toUpperCase();
      if (!roomId || currentMeetingId !== roomId) {
        return;
      }

      if (typeof emoji !== "string" || !ALLOWED_REACTIONS.has(emoji)) {
        return;
      }

      const now = Date.now();
      if (now - lastReactionAt < REACTION_COOLDOWN_MS) {
        return;
      }
      lastReactionAt = now;

      io.to(roomId).emit(SOCKET_EVENTS.MEETING_REACTION, {
        id: `${socket.id}-${now}-${Math.random().toString(36).slice(2, 6)}`,
        socketId: socket.id,
        userName: socket.data?.user?.name || "Participant",
        emoji,
        timestamp: now,
      });
    } catch (error) {
      console.error("❌ Reaction error:", error);
    }
  });

  /**
   * =====================================================
   * HOST MODERATION: MUTE PARTICIPANT / MUTE ALL / REMOVE
   * =====================================================
   */

  socket.on(
    SOCKET_EVENTS.HOST_MUTE_PARTICIPANT,
    ({ meetingId, targetSocketId } = {}) => {
      try {
        const roomId = (meetingId || currentMeetingId || "").trim().toUpperCase();
        if (!roomId || currentMeetingId !== roomId) return;
        if (!socket.data?.user?.isHost) return;
        if (!targetSocketId || targetSocketId === socket.id) return;

        const targetParticipant = connectedUsers.get(targetSocketId);
        if (!targetParticipant || targetParticipant.meetingId !== roomId) return;

        targetParticipant.user = {
          ...targetParticipant.user,
          isMuted: true,
        };
        connectedUsers.set(targetSocketId, targetParticipant);

        const targetSocket = io.sockets.sockets.get(targetSocketId);
        if (targetSocket) {
          targetSocket.emit(SOCKET_EVENTS.FORCE_MUTED, {
            byName: socket.data.user.name || "Host",
          });
        }

        io.to(roomId).emit(SOCKET_EVENTS.MIC_TOGGLE, {
          socketId: targetSocketId,
          isMuted: true,
        });
      } catch (error) {
        console.error("❌ Host mute participant error:", error);
      }
    },
  );

  socket.on(SOCKET_EVENTS.HOST_MUTE_ALL, ({ meetingId } = {}) => {
    try {
      const roomId = (meetingId || currentMeetingId || "").trim().toUpperCase();
      if (!roomId || currentMeetingId !== roomId) return;
      if (!socket.data?.user?.isHost) return;

      const room = io.sockets.adapter.rooms.get(roomId);
      if (!room) return;

      const hostName = socket.data.user.name || "Host";

      room.forEach((memberSocketId) => {
        if (memberSocketId === socket.id) return;

        const participant = connectedUsers.get(memberSocketId);
        if (!participant || participant.meetingId !== roomId) return;

        participant.user = {
          ...participant.user,
          isMuted: true,
        };
        connectedUsers.set(memberSocketId, participant);

        const targetSocket = io.sockets.sockets.get(memberSocketId);
        if (targetSocket) {
          targetSocket.emit(SOCKET_EVENTS.FORCE_MUTED, {
            byName: hostName,
            all: true,
          });
        }

        io.to(roomId).emit(SOCKET_EVENTS.MIC_TOGGLE, {
          socketId: memberSocketId,
          isMuted: true,
        });
      });
    } catch (error) {
      console.error("❌ Host mute all error:", error);
    }
  });

  socket.on(
    SOCKET_EVENTS.HOST_REMOVE_PARTICIPANT,
    async ({ meetingId, targetSocketId } = {}) => {
      try {
        const roomId = (meetingId || currentMeetingId || "").trim().toUpperCase();
        if (!roomId || currentMeetingId !== roomId) return;
        if (!socket.data?.user?.isHost) return;
        if (!targetSocketId || targetSocketId === socket.id) return;

        const targetParticipant = connectedUsers.get(targetSocketId);
        if (!targetParticipant || targetParticipant.meetingId !== roomId) return;

        const removedName = targetParticipant.user?.name || "Participant";
        const targetUserId = getUserId(targetParticipant.user);

        removeSocketFromIndexes(targetSocketId);

        const targetSocket = io.sockets.sockets.get(targetSocketId);
        if (targetSocket) {
          targetSocket.data.replaced = true;
          targetSocket.emit(SOCKET_EVENTS.PARTICIPANT_REMOVED, {
            meetingId: roomId,
            byName: socket.data.user.name || "Host",
          });
          targetSocket.leave(roomId);
        }

        io.to(roomId).emit(SOCKET_EVENTS.USER_LEFT, {
          socketId: targetSocketId,
          userName: removedName,
          removed: true,
        });

        if (targetUserId) {
          await markParticipantLeft(roomId, targetUserId);
        }
      } catch (error) {
        console.error("❌ Host remove participant error:", error);
      }
    },
  );

  /**
   * =====================================================
   * LEAVE ROOM
   * =====================================================
   */

  socket.on(SOCKET_EVENTS.LEAVE_ROOM, async (meetingId) => {
    try {
      const roomId = meetingId || currentMeetingId;

      if (!roomId) {
        return;
      }

      console.log(`👋 ${socket.id} leaving ${roomId}`);

      const participant = removeSocketFromIndexes(socket.id);
      const userName = participant?.user?.name || socket.data?.user?.name || "Participant";
      const userId = getUserId(participant?.user || socket.data?.authUser);

      socket.to(roomId).emit(SOCKET_EVENTS.USER_LEFT, {
        socketId: socket.id,
        userName,
      });

      socket.leave(roomId);
      currentMeetingId = null;

      if (userId) {
        await markParticipantLeft(roomId, userId);
      }
    } catch (error) {
      console.error("❌ LEAVE_ROOM error:", error);
    }
  });

  /**
   * =====================================================
   * DISCONNECT
   * =====================================================
   */

  socket.on(SOCKET_EVENTS.DISCONNECT, async (reason) => {
    console.log(`🔴 Socket disconnected: ${socket.id}`, reason);

    const participant = removeSocketFromIndexes(socket.id);
    const roomId = currentMeetingId;
    currentMeetingId = null;

    if (roomId && !socket.data?.replaced) {
      const userName = participant?.user?.name || socket.data?.user?.name || "Participant";
      const userId = getUserId(participant?.user || socket.data?.authUser);

      socket.to(roomId).emit(SOCKET_EVENTS.USER_LEFT, {
        socketId: socket.id,
        userName,
      });

      if (userId) {
        await markParticipantLeft(roomId, userId);
      }

      console.log(`👋 Notified ${roomId} about ${socket.id}`);
    }
  });
};

module.exports = meetingSocket;
