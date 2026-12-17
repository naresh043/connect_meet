const crypto = require("crypto");

const Meeting = require("../models/Meeting");
const Participant = require("../models/Participant");
const Message = require("../models/Message");
const SOCKET_EVENTS = require("../sockets/socketEvents");

/*
=====================================================
HELPERS
=====================================================
*/

const generateMeetingId = () => {
  return crypto.randomBytes(4).toString("hex").toUpperCase();
};

const computeDurationSeconds = (startedAt, endedAt, status) => {
  if (!startedAt) return 0;

  const startMs = new Date(startedAt).getTime();
  const endMs = endedAt
    ? new Date(endedAt).getTime()
    : status === "active"
      ? Date.now()
      : startMs;

  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) {
    return 0;
  }

  return Math.floor((endMs - startMs) / 1000);
};

/*
=====================================================
CREATE MEETING
POST /api/meetings
PRIVATE
=====================================================
*/

const createMeeting = async (req, res) => {
  try {
    const { title, scheduledFor, description } = req.body;

    // Validate title
    if (!title || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: "Meeting title is required",
      });
    }

    let parsedScheduledFor = null;
    if (scheduledFor) {
      const candidateDate = new Date(scheduledFor);
      if (Number.isNaN(candidateDate.getTime())) {
        return res.status(400).json({
          success: false,
          message: "Invalid scheduled date and time",
        });
      }
      parsedScheduledFor = candidateDate;
    }

    const isScheduled = Boolean(parsedScheduledFor);

    // Generate meeting ID
    let meetingId;
    let existingMeeting;

    do {
      meetingId = generateMeetingId();

      existingMeeting = await Meeting.findOne({
        meetingId,
      });
    } while (existingMeeting);

    // Create meeting
    const meeting = await Meeting.create({
      meetingId,
      title: title.trim(),
      description: typeof description === "string" ? description.trim().slice(0, 300) : "",
      host: req.user.userId,
      status: isScheduled ? "scheduled" : "active",
      scheduledFor: parsedScheduledFor,
      startedAt: isScheduled ? null : new Date(),
    });

    // Add host as participant
    await Participant.create({
      meeting: meeting._id,
      user: req.user.userId,
      role: "host",
      joinedAt: isScheduled ? null : new Date(),
    });

    return res.status(201).json({
      success: true,
      message: isScheduled
        ? "Meeting scheduled successfully"
        : "Meeting created successfully",
      meeting: {
        id: meeting._id,
        _id: meeting._id,
        meetingId: meeting.meetingId,
        title: meeting.title,
        description: meeting.description,
        host: meeting.host,
        status: meeting.status,
        isLocked: meeting.isLocked,
        scheduledFor: meeting.scheduledFor,
        startedAt: meeting.startedAt,
        createdAt: meeting.createdAt,
        myRole: "host",
        participantCount: 1,
        durationSeconds: 0,
      },
    });
  } catch (error) {
    console.error("Create Meeting Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create meeting",
    });
  }
};

/*
=====================================================
GET ALL USER MEETINGS (HOSTED + PARTICIPATED)
GET /api/meetings
PRIVATE
=====================================================
*/

const getMyMeetings = async (req, res) => {
  try {
    const userId = req.user.userId;

    const myParticipantRecords = await Participant.find({
      user: userId,
    }).lean();

    const participantByMeeting = new Map();
    const participatedMeetingIds = [];

    myParticipantRecords.forEach((record) => {
      const key = record.meeting.toString();
      participantByMeeting.set(key, record);
      participatedMeetingIds.push(record.meeting);
    });

    const meetings = await Meeting.find({
      $or: [{ host: userId }, { _id: { $in: participatedMeetingIds } }],
    })
      .populate("host", "name email")
      .sort({ createdAt: -1 })
      .lean();

    const meetingIds = meetings.map((m) => m._id);

    const participantCounts = await Participant.aggregate([
      { $match: { meeting: { $in: meetingIds } } },
      { $group: { _id: "$meeting", count: { $sum: 1 } } },
    ]);

    const countMap = new Map(
      participantCounts.map((item) => [item._id.toString(), item.count]),
    );

    const enrichedMeetings = meetings.map((meeting) => {
      const key = meeting._id.toString();
      const myRecord = participantByMeeting.get(key);
      const isHost =
        meeting.host?._id?.toString() === userId.toString() ||
        meeting.host?.toString() === userId.toString();

      return {
        ...meeting,
        myRole: isHost ? "host" : myRecord?.role || "participant",
        myJoinedAt: myRecord?.joinedAt || null,
        myLeftAt: myRecord?.leftAt || null,
        participantCount: countMap.get(key) || (isHost ? 1 : 0),
        durationSeconds: computeDurationSeconds(
          meeting.startedAt,
          meeting.endedAt,
          meeting.status,
        ),
      };
    });

    return res.status(200).json({
      success: true,
      count: enrichedMeetings.length,
      meetings: enrichedMeetings,
    });
  } catch (error) {
    console.error("Get Meetings Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to get meetings",
    });
  }
};

/*
=====================================================
GET MEETING BY ID
GET /api/meetings/:meetingId
PRIVATE
=====================================================
*/

const getMeeting = async (req, res) => {
  try {
    const { meetingId } = req.params;

    const meeting = await Meeting.findOne({
      meetingId: meetingId.trim().toUpperCase(),
    })
      .populate("host", "name email")
      .lean();

    if (!meeting) {
      return res.status(404).json({
        success: false,
        message: "Meeting not found",
      });
    }

    const participantCount = await Participant.countDocuments({
      meeting: meeting._id,
    });

    const isHost =
      meeting.host?._id?.toString() === req.user.userId.toString();

    return res.status(200).json({
      success: true,
      meeting: {
        ...meeting,
        isHost,
        participantCount,
        durationSeconds: computeDurationSeconds(
          meeting.startedAt,
          meeting.endedAt,
          meeting.status,
        ),
      },
    });
  } catch (error) {
    console.error("Get Meeting Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to get meeting",
    });
  }
};

/*
=====================================================
JOIN MEETING
POST /api/meetings/:meetingId/join
PRIVATE
=====================================================
*/

const joinMeeting = async (req, res) => {
  try {
    const { meetingId } = req.params;
    const normalizedId = meetingId.trim().toUpperCase();

    const meeting = await Meeting.findOne({
      meetingId: normalizedId,
    }).populate("host", "name email");

    // Meeting doesn't exist
    if (!meeting) {
      return res.status(404).json({
        success: false,
        code: "NOT_FOUND",
        message: "Meeting not found",
      });
    }

    const isHost =
      meeting.host?._id?.toString() === req.user.userId.toString() ||
      meeting.host?.toString() === req.user.userId.toString();

    // Meeting already ended
    if (meeting.status === "ended") {
      return res.status(400).json({
        success: false,
        code: "ENDED",
        message: "This meeting has already ended",
      });
    }

    // Meeting is locked (host is still allowed to enter)
    if (meeting.isLocked && !isHost) {
      return res.status(403).json({
        success: false,
        code: "LOCKED",
        message: "This meeting is locked by the host",
      });
    }

    // Scheduled meeting: host activates it; non-host must wait
    if (meeting.status === "scheduled") {
      if (!isHost) {
        return res.status(403).json({
          success: false,
          code: "SCHEDULED",
          scheduledFor: meeting.scheduledFor,
          message: "This meeting is scheduled and has not been started by the host yet",
        });
      }

      meeting.status = "active";
      meeting.startedAt = meeting.startedAt || new Date();
      await meeting.save();
    }

    // Check if user already joined
    let participant = await Participant.findOne({
      meeting: meeting._id,
      user: req.user.userId,
    });

    if (participant) {
      participant.role = isHost ? "host" : participant.role;
      participant.joinedAt = participant.joinedAt || new Date();
      participant.leftAt = null;

      await participant.save();
    } else {
      participant = await Participant.create({
        meeting: meeting._id,
        user: req.user.userId,
        role: isHost ? "host" : "participant",
        joinedAt: new Date(),
      });
    }

    return res.status(200).json({
      success: true,
      message: "Joined meeting successfully",
      meeting: {
        id: meeting._id,
        _id: meeting._id,
        meetingId: meeting.meetingId,
        title: meeting.title,
        description: meeting.description,
        status: meeting.status,
        isLocked: meeting.isLocked,
        host: meeting.host,
        isHost,
        scheduledFor: meeting.scheduledFor,
        startedAt: meeting.startedAt,
      },
      participant: {
        id: participant._id,
        user: participant.user,
        role: participant.role,
        joinedAt: participant.joinedAt,
      },
    });
  } catch (error) {
    console.error("Join Meeting Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to join meeting",
    });
  }
};

/*
=====================================================
LEAVE MEETING
POST /api/meetings/:meetingId/leave
PRIVATE
=====================================================
*/

const leaveMeeting = async (req, res) => {
  try {
    const { meetingId } = req.params;

    const meeting = await Meeting.findOne({
      meetingId: meetingId.trim().toUpperCase(),
    });

    if (!meeting) {
      return res.status(404).json({
        success: false,
        message: "Meeting not found",
      });
    }

    const participant = await Participant.findOne({
      meeting: meeting._id,
      user: req.user.userId,
    });

    if (!participant) {
      return res.status(404).json({
        success: false,
        message: "You are not a participant of this meeting",
      });
    }

    participant.leftAt = new Date();

    await participant.save();

    return res.status(200).json({
      success: true,
      message: "Left meeting successfully",
    });
  } catch (error) {
    console.error("Leave Meeting Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to leave meeting",
    });
  }
};

/*
=====================================================
END MEETING
DELETE /api/meetings/:meetingId
PRIVATE - HOST ONLY
=====================================================
*/

const endMeeting = async (req, res) => {
  try {
    const { meetingId } = req.params;

    const meeting = await Meeting.findOne({
      meetingId: meetingId.trim().toUpperCase(),
    });

    if (!meeting) {
      return res.status(404).json({
        success: false,
        message: "Meeting not found",
      });
    }

    // Check host
    if (meeting.host.toString() !== req.user.userId.toString()) {
      return res.status(403).json({
        success: false,
        message: "Only the meeting host can end the meeting",
      });
    }

    // Already ended
    if (meeting.status === "ended") {
      return res.status(400).json({
        success: false,
        message: "Meeting is already ended",
      });
    }

    const endedAt = new Date();

    meeting.status = "ended";
    meeting.startedAt = meeting.startedAt || endedAt;
    meeting.endedAt = endedAt;

    await meeting.save();

    await scheduleChatExpiration(meeting._id, endedAt);

    // Mark active participants as left
    await Participant.updateMany(
      {
        meeting: meeting._id,
        leftAt: null,
      },
      {
        $set: {
          leftAt: endedAt,
        },
      },
    );

    const io = req.app.get("io");
    if (io) {
      io.to(meeting.meetingId).emit(SOCKET_EVENTS.MEETING_ENDED, {
        meetingId: meeting.meetingId,
        endedAt: meeting.endedAt,
        endedBy: req.user.userId,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Meeting ended successfully",
      meeting: {
        meetingId: meeting.meetingId,
        status: meeting.status,
        endedAt: meeting.endedAt,
      },
    });
  } catch (error) {
    console.error("End Meeting Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to end meeting",
    });
  }
};

/*
=====================================================
GET PARTICIPANTS
GET /api/meetings/:meetingId/participants
PRIVATE
=====================================================
*/

const getParticipants = async (req, res) => {
  try {
    const { meetingId } = req.params;

    const meeting = await Meeting.findOne({
      meetingId: meetingId.trim().toUpperCase(),
    });

    if (!meeting) {
      return res.status(404).json({
        success: false,
        message: "Meeting not found",
      });
    }

    const participants = await Participant.find({
      meeting: meeting._id,
    })
      .populate("user", "name email")
      .sort({ joinedAt: 1 });

    return res.status(200).json({
      success: true,
      count: participants.length,
      participants,
    });
  } catch (error) {
    console.error("Get Participants Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to get participants",
    });
  }
};

/*
=====================================================
LOCK / UNLOCK MEETING
PATCH /api/meetings/:meetingId/lock
PRIVATE - HOST ONLY
=====================================================
*/

const toggleMeetingLock = async (req, res) => {
  try {
    const { meetingId } = req.params;

    const meeting = await Meeting.findOne({
      meetingId: meetingId.trim().toUpperCase(),
    });

    if (!meeting) {
      return res.status(404).json({
        success: false,
        message: "Meeting not found",
      });
    }

    // Host check
    if (meeting.host.toString() !== req.user.userId.toString()) {
      return res.status(403).json({
        success: false,
        message: "Only the meeting host can lock or unlock the meeting",
      });
    }

    if (meeting.status === "ended") {
      return res.status(400).json({
        success: false,
        message: "Cannot change lock state of an ended meeting",
      });
    }

    meeting.isLocked = !meeting.isLocked;

    await meeting.save();

    const io = req.app.get("io");
    if (io) {
      io.to(meeting.meetingId).emit(SOCKET_EVENTS.MEETING_LOCK_CHANGED, {
        meetingId: meeting.meetingId,
        isLocked: meeting.isLocked,
      });
    }

    return res.status(200).json({
      success: true,
      message: meeting.isLocked
        ? "Meeting locked successfully"
        : "Meeting unlocked successfully",
      isLocked: meeting.isLocked,
    });
  } catch (error) {
    console.error("Toggle Meeting Lock Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update meeting lock",
    });
  }
};

/*
=====================================================
GET MEETING ANALYTICS & ATTENDANCE
GET /api/meetings/:meetingId/analytics
PRIVATE - HOST OR PARTICIPANT
=====================================================
*/

const getMeetingAnalytics = async (req, res) => {
  try {
    const { meetingId } = req.params;
    const userId = req.user.userId;

    const meeting = await Meeting.findOne({
      meetingId: meetingId.trim().toUpperCase(),
    })
      .populate("host", "name email")
      .lean();

    if (!meeting) {
      return res.status(404).json({
        success: false,
        message: "Meeting not found",
      });
    }

    const isHost =
      meeting.host?._id?.toString() === userId.toString() ||
      meeting.host?.toString() === userId.toString();

    const participants = await Participant.find({
      meeting: meeting._id,
    })
      .populate("user", "name email")
      .sort({ joinedAt: 1, createdAt: 1 })
      .lean();

    const isParticipant = participants.some(
      (p) => p.user?._id?.toString() === userId.toString(),
    );

    if (!isHost && !isParticipant) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to view analytics for this meeting",
      });
    }

    const attendance = participants.map((p) => {
      const joinedAt = p.joinedAt || p.createdAt;
      const leftAt = p.leftAt || meeting.endedAt || null;
      const durationSeconds = computeDurationSeconds(
        joinedAt,
        leftAt,
        meeting.status,
      );

      return {
        id: p._id,
        userId: p.user?._id || null,
        name: p.user?.name || "Participant",
        email: p.user?.email || "",
        role: p.role,
        joinedAt: p.joinedAt,
        leftAt: p.leftAt,
        isActive: Boolean(p.joinedAt && !p.leftAt && meeting.status === "active"),
        durationSeconds,
      };
    });

    const activeParticipants = attendance.filter((a) => a.isActive).length;
    const messageCount = await Message.countDocuments({ meeting: meeting._id });

    return res.status(200).json({
      success: true,
      analytics: {
        meetingId: meeting.meetingId,
        title: meeting.title,
        description: meeting.description || "",
        status: meeting.status,
        isLocked: meeting.isLocked,
        host: meeting.host,
        scheduledFor: meeting.scheduledFor,
        startedAt: meeting.startedAt,
        endedAt: meeting.endedAt,
        durationSeconds: computeDurationSeconds(
          meeting.startedAt,
          meeting.endedAt,
          meeting.status,
        ),
        totalParticipants: attendance.length,
        activeParticipants,
        messageCount,
        attendance,
      },
    });
  } catch (error) {
    console.error("Get Meeting Analytics Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to get meeting analytics",
    });
  }
};

const getChatRetentionDays = () => {
  const days = Number(process.env.CHAT_RETENTION_DAYS || 30);

  if (!Number.isFinite(days) || days < 0) {
    return 30;
  }

  return days;
};

const scheduleChatExpiration = async (meetingObjectId, endedAt) => {
  const retentionDays = getChatRetentionDays();

  const expiresAt = new Date(
    endedAt.getTime() + retentionDays * 24 * 60 * 60 * 1000,
  );

  await Message.updateMany(
    {
      meeting: meetingObjectId,
      $or: [
        {
          expiresAt: null,
        },
        {
          expiresAt: {
            $gt: endedAt,
          },
        },
      ],
    },
    {
      $set: {
        expiresAt,
      },
    },
  );

  console.log(
    `🗑️ Chat retention scheduled | meeting=${meetingObjectId} | expires=${expiresAt.toISOString()}`,
  );

  return expiresAt;
};
module.exports = {
  createMeeting,
  getMyMeetings,
  getMeeting,
  joinMeeting,
  leaveMeeting,
  endMeeting,
  getParticipants,
  toggleMeetingLock,
  getMeetingAnalytics,
};
