const express = require("express");

const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const { createRateLimiter } = require("../middleware/rateLimitMiddleware");

const {
  createMeeting,
  getMyMeetings,
  getMeeting,
  joinMeeting,
  leaveMeeting,
  endMeeting,
  getParticipants,
  toggleMeetingLock,
  getMeetingAnalytics,
} = require("../controllers/meetingController");

const createMeetingLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 40,
  message: "Too many meetings created. Please wait a few minutes.",
  keyGenerator: (req) => req.user?.userId || req.ip,
});

/*
=====================================================
ALL MEETING ROUTES REQUIRE AUTHENTICATION
=====================================================
*/

router.use(authMiddleware);

/*
=====================================================
MEETING ROUTES
=====================================================
*/

router.post("/", createMeetingLimiter, createMeeting);
router.get("/", getMyMeetings);
router.get("/:meetingId", getMeeting);
router.post("/:meetingId/join", joinMeeting);
router.post("/:meetingId/leave", leaveMeeting);
router.delete("/:meetingId", endMeeting);
router.get("/:meetingId/participants", getParticipants);
router.get("/:meetingId/analytics", getMeetingAnalytics);
router.patch("/:meetingId/lock", toggleMeetingLock);

module.exports = router;
