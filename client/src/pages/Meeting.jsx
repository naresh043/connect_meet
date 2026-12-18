import {
  AlertTriangle,
  CalendarClock,
  Home,
  Keyboard,
  Loader2,
  Lock,
  Mic,
  PhoneOff,
  Power,
  RefreshCw,
  SlidersHorizontal,
  Video,
  Wifi,
  X,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import useWebRTC from "../hooks/useWebRTC";
import useMeetingTimer from "../hooks/useMeetingTimer";
import meetingService from "../services/meetingService";
import SOCKET_EVENTS from "../socket/socketEvents";
import { useToast } from "../context/toastContextValue";
import { formatDateTime } from "../utils/meetingUtils";

import PreJoinMeeting from "../components/meeting/PreJoinMeeting";
import MeetingHeader from "../components/meeting/MeetingHeader";
import ParticipantPanel from "../components/meeting/ParticipantPanel";
import VideoGrid from "../components/meeting/VideoGrid";
import MeetingControls from "../components/meeting/MeetingControls";
import ChatPanel from "../components/meeting/chat/ChatPanel";
import MeetingLoading from "../components/meeting/MeetingLoading";
import MeetingEnded from "../components/meeting/MeetingEnded";

const Meeting = () => {
  const { meetingId: rawMeetingId } = useParams();
  const navigate = useNavigate();

  const meetingId = (rawMeetingId || "").trim().toUpperCase();

  const [hasJoined, setHasJoined] = useState(false);
  const [joinSettings, setJoinSettings] = useState({
    isMuted: false,
    isCameraOff: false,
    audioDeviceId: "",
    videoDeviceId: "",
  });

  const [meetingInfo, setMeetingInfo] = useState(null);
  const [isValidating, setIsValidating] = useState(true);
  const [accessError, setAccessError] = useState(null);

  const [currentUser] = useState(() => {
    try {
      const storedUser = localStorage.getItem("connectmeet_user");
      return storedUser ? JSON.parse(storedUser) : null;
    } catch {
      return null;
    }
  });

  const validateAndJoinMeeting = useCallback(async () => {
    if (!meetingId) {
      setAccessError({
        code: "NOT_FOUND",
        message: "Invalid meeting ID.",
      });
      setIsValidating(false);
      return;
    }

    try {
      const response = await meetingService.joinMeeting(meetingId);
      setMeetingInfo(response.meeting);
      setAccessError(null);
    } catch (error) {
      const status = error?.response?.status;
      const data = error?.response?.data || {};

      setAccessError({
        code:
          data.code ||
          (status === 404
            ? "NOT_FOUND"
            : status === 403
              ? "LOCKED"
              : "ERROR"),
        message: data.message || "Unable to access this meeting.",
        scheduledFor: data.scheduledFor || null,
      });
    } finally {
      setIsValidating(false);
    }
  }, [meetingId]);

  useEffect(() => {
    let active = true;
    const run = async () => {
      if (!meetingId) {
        if (active) {
          setAccessError({
            code: "NOT_FOUND",
            message: "Invalid meeting ID.",
          });
          setIsValidating(false);
        }
        return;
      }

      try {
        const response = await meetingService.joinMeeting(meetingId);
        if (active) {
          setMeetingInfo(response.meeting);
          setAccessError(null);
        }
      } catch (error) {
        if (!active) return;
        const status = error?.response?.status;
        const data = error?.response?.data || {};

        setAccessError({
          code:
            data.code ||
            (status === 404
              ? "NOT_FOUND"
              : status === 403
                ? "LOCKED"
                : "ERROR"),
          message: data.message || "Unable to access this meeting.",
          scheduledFor: data.scheduledFor || null,
        });
      } finally {
        if (active) {
          setIsValidating(false);
        }
      }
    };

    run();
    return () => {
      active = false;
    };
  }, [meetingId]);

  const handleRetryValidation = useCallback(() => {
    setIsValidating(true);
    setAccessError(null);
    validateAndJoinMeeting();
  }, [validateAndJoinMeeting]);

  const handlePreJoinSubmit = useCallback((settings) => {
    setJoinSettings({
      isMuted: Boolean(settings?.isMuted),
      isCameraOff: Boolean(settings?.isCameraOff),
      audioDeviceId: settings?.audioDeviceId || "",
      videoDeviceId: settings?.videoDeviceId || "",
    });
    setHasJoined(true);
  }, []);

  if (isValidating) {
    return (
      <MeetingLoading
        title="Checking meeting access"
        message="Verifying room availability and permissions..."
      />
    );
  }

  if (accessError) {
    return (
      <MeetingAccessError
        meetingId={meetingId}
        error={accessError}
        onRetry={handleRetryValidation}
        onReturnDashboard={() => navigate("/dashboard")}
      />
    );
  }

  if (!hasJoined) {
    return (
      <PreJoinMeeting
        meetingId={meetingId}
        meetingTitle={meetingInfo?.title}
        currentUser={currentUser}
        onJoin={handlePreJoinSubmit}
      />
    );
  }

  return (
    <MeetingRoom
      meetingId={meetingId}
      meetingInfo={meetingInfo}
      initialSettings={joinSettings}
      currentUser={currentUser}
      navigate={navigate}
    />
  );
};

/*
 * =====================================================
 * ACCESS ERROR SCREEN
 * =====================================================
 */

const MeetingAccessError = ({
  meetingId,
  error,
  onRetry,
  onReturnDashboard,
}) => {
  const isLocked = error?.code === "LOCKED";
  const isScheduled = error?.code === "SCHEDULED";

  const title = isLocked
    ? "Meeting is locked"
    : isScheduled
      ? "Meeting hasn't started yet"
      : error?.code === "ENDED"
        ? "Meeting has ended"
        : error?.code === "NOT_FOUND"
          ? "Meeting not found"
          : "Unable to join meeting";

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-10 text-white">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-7 text-center shadow-2xl">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-red-500/20 bg-red-500/10 text-red-400">
          {isLocked ? (
            <Lock size={24} />
          ) : isScheduled ? (
            <CalendarClock size={24} className="text-indigo-400" />
          ) : (
            <AlertTriangle size={24} />
          )}
        </div>

        <h1 className="mt-5 text-xl font-bold tracking-tight text-white">
          {title}
        </h1>

        <p className="mt-2 text-sm leading-6 text-slate-400">
          {error?.message}
        </p>

        {isScheduled && error?.scheduledFor && (
          <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950 px-4 py-2.5 text-xs text-slate-300">
            Scheduled for:{" "}
            <span className="font-semibold text-white">
              {formatDateTime(error.scheduledFor)}
            </span>
          </div>
        )}

        {meetingId && (
          <p className="mt-4 font-mono text-xs text-slate-500">
            Meeting ID: {meetingId}
          </p>
        )}

        <div className="mt-7 flex flex-col gap-2.5 sm:flex-row">
          {(isLocked || isScheduled || error?.code === "ERROR") && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 text-sm font-medium text-white transition-colors hover:bg-slate-700"
            >
              <RefreshCw size={15} />
              Try again
            </button>
          )}

          <button
            type="button"
            onClick={onReturnDashboard}
            className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
          >
            <Home size={15} />
            Back to Dashboard
          </button>
        </div>
      </div>
    </div>
  );
};

/*
 * =====================================================
 * ACTUAL MEETING ROOM
 * =====================================================
 */

const MeetingRoom = ({
  meetingId,
  meetingInfo,
  initialSettings,
  currentUser,
  navigate,
}) => {
  const { showToast } = useToast();

  const [showParticipants, setShowParticipants] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [showDeviceSettings, setShowDeviceSettings] = useState(false);
  const [pinnedTileKey, setPinnedTileKey] = useState(null);
  const [reactions, setReactions] = useState([]);
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [systemEvents, setSystemEvents] = useState([]);

  const [isLocked, setIsLocked] = useState(Boolean(meetingInfo?.isLocked));
  const [isUpdatingLock, setIsUpdatingLock] = useState(false);

  const [showLeaveConfirmation, setShowLeaveConfirmation] = useState(false);
  const [meetingEndedState, setMeetingEndedState] = useState(null);
  const [isLeaving, setIsLeaving] = useState(false);
  const [isEndingForAll, setIsEndingForAll] = useState(false);

  const isHost = Boolean(meetingInfo?.isHost);

  const pushSystemEvent = useCallback((text) => {
    setSystemEvents((prev) => [
      ...prev.slice(-49),
      {
        id: `sys-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        text,
        timestamp: new Date().toISOString(),
      },
    ]);
  }, []);

  const handleRemoteMeetingEnded = useCallback(() => {
    setShowLeaveConfirmation(false);
    setMeetingEndedState({
      byHost: true,
      title: "Meeting ended by host",
      description:
        "The host has ended this meeting for everyone. Your audio and video have been disconnected.",
    });
  }, []);

  const handleLockChanged = useCallback(
    (nextLocked, silent = false) => {
      setIsLocked(Boolean(nextLocked));
      if (!silent) {
        const msg = nextLocked
          ? "Meeting locked by host"
          : "Meeting unlocked by host";
        pushSystemEvent(msg);
        showToast({
          type: "info",
          title: msg,
        });
      }
    },
    [pushSystemEvent, showToast],
  );

  const handleSocketMeetingError = useCallback(
    (err) => {
      showToast({
        type: "error",
        title: "Meeting error",
        description: err?.message || "Connection rejected by server.",
      });
      setMeetingEndedState({
        byHost: true,
        title: "Disconnected from meeting",
        description: err?.message || "Unable to stay connected to this meeting.",
      });
    },
    [showToast],
  );

  const handleUserJoined = useCallback(
    (name) => {
      pushSystemEvent(`${name} joined the meeting`);
      showToast({
        type: "info",
        title: `${name} joined`,
      });
    },
    [pushSystemEvent, showToast],
  );

  const handleUserLeft = useCallback(
    (name, { removed = false } = {}) => {
      const label = removed
        ? `${name} was removed from the meeting`
        : `${name} left the meeting`;
      pushSystemEvent(label);
      showToast({
        type: removed ? "warning" : "info",
        title: removed ? `${name} was removed` : `${name} left`,
      });
    },
    [pushSystemEvent, showToast],
  );

  const handleHandRaiseChanged = useCallback(
    ({ isLocal, isHandRaised: raised, userName }) => {
      const label = isLocal
        ? raised
          ? "You raised your hand"
          : "You lowered your hand"
        : raised
          ? `${userName} raised their hand`
          : `${userName} lowered their hand`;

      pushSystemEvent(label);

      if (!isLocal && raised) {
        showToast({
          type: "info",
          title: `${userName} raised hand`,
        });
      }
    },
    [pushSystemEvent, showToast],
  );

  const handleReactionReceived = useCallback((reaction) => {
    setReactions((prev) => [...prev.slice(-7), reaction]);
    window.setTimeout(() => {
      setReactions((prev) => prev.filter((item) => item.id !== reaction.id));
    }, 2600);
  }, []);

  const handleForceMuted = useCallback(
    (byName) => {
      pushSystemEvent(`You were muted by ${byName}`);
      showToast({
        type: "warning",
        title: "Microphone muted",
        description: `${byName} muted your microphone.`,
      });
    },
    [pushSystemEvent, showToast],
  );

  const handleRemovedFromMeeting = useCallback(({ byName } = {}) => {
    setShowLeaveConfirmation(false);
    setShowDeviceSettings(false);
    setMeetingEndedState({
      byHost: true,
      title: "Removed from meeting",
      description: `${byName || "The host"} removed you from this meeting. Your audio and video have been disconnected.`,
    });
  }, []);

  const handleScreenShareChanged = useCallback(
    ({ isLocal, isScreenSharing: sharing, userName }) => {
      const label = isLocal
        ? sharing
          ? "You started sharing your screen"
          : "You stopped sharing your screen"
        : sharing
          ? `${userName} started sharing their screen`
          : `${userName} stopped sharing their screen`;

      pushSystemEvent(label);

      if (!isLocal) {
        showToast({
          type: "info",
          title: sharing ? `${userName} is presenting` : `${userName} stopped presenting`,
        });
      }
    },
    [pushSystemEvent, showToast],
  );

  const handleMediaError = useCallback(
    (message) => {
      showToast({
        type: "warning",
        title: "Media notice",
        description: message,
      });
    },
    [showToast],
  );

  const {
    localStream,
    remoteStreams,
    remoteUsers,
    currentUser: meetingUser,
    socket,
    isMuted,
    isCameraOff,
    isScreenSharing,
    isHandRaised,
    isConnected,
    selectedAudioDeviceId,
    selectedVideoDeviceId,
    toggleMicrophone,
    toggleCamera,
    toggleScreenShare,
    toggleHandRaise,
    sendReaction,
    switchAudioDevice,
    switchVideoDevice,
    muteParticipant,
    muteAllParticipants,
    removeParticipant,
    leaveMeeting,
  } = useWebRTC(meetingId, {
    initialMuted: initialSettings.isMuted,
    initialCameraOff: initialSettings.isCameraOff,
    initialAudioDeviceId: initialSettings.audioDeviceId,
    initialVideoDeviceId: initialSettings.videoDeviceId,
    isHost,
    onMeetingEnded: handleRemoteMeetingEnded,
    onMeetingLockChanged: handleLockChanged,
    onMeetingError: handleSocketMeetingError,
    onUserJoined: handleUserJoined,
    onUserLeft: handleUserLeft,
    onScreenShareChanged: handleScreenShareChanged,
    onHandRaiseChanged: handleHandRaiseChanged,
    onReactionReceived: handleReactionReceived,
    onForceMuted: handleForceMuted,
    onRemovedFromMeeting: handleRemovedFromMeeting,
    onMediaError: handleMediaError,
  });

  const meetingTime = useMeetingTimer();
  const participantCount = 1 + Object.keys(remoteUsers || {}).length;

  // Track unread chat count when ChatPanel is closed
  useEffect(() => {
    if (!socket) return;

    const handleIncomingMessage = (message) => {
      if (!message || message.meetingId !== meetingId) return;
      if (!showChat) {
        setUnreadChatCount((prev) => prev + 1);
      }
    };

    socket.on(SOCKET_EVENTS.RECEIVE_MESSAGE, handleIncomingMessage);
    return () => {
      socket.off(SOCKET_EVENTS.RECEIVE_MESSAGE, handleIncomingMessage);
    };
  }, [socket, meetingId, showChat]);

  const handleToggleChat = useCallback(() => {
    setShowChat((previous) => {
      const next = !previous;
      if (next) {
        setUnreadChatCount(0);
      }
      return next;
    });
  }, []);

  const handleTogglePin = useCallback((tileKey) => {
    setPinnedTileKey((prev) => (prev === tileKey ? null : tileKey));
  }, []);

  // Keyboard shortcuts while in meeting room
  useEffect(() => {
    if (!isConnected || meetingEndedState) return;

    const handleKeyDown = (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;

      const target = event.target;
      const tag = target?.tagName;
      if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        target?.isContentEditable
      ) {
        return;
      }

      switch (event.key.toLowerCase()) {
        case "m":
          event.preventDefault();
          toggleMicrophone();
          break;
        case "v":
          event.preventDefault();
          toggleCamera();
          break;
        case "h":
          event.preventDefault();
          toggleHandRaise();
          break;
        case "c":
          event.preventDefault();
          handleToggleChat();
          break;
        case "p":
          event.preventDefault();
          setShowParticipants((prev) => !prev);
          break;
        default:
          break;
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [
    isConnected,
    meetingEndedState,
    toggleMicrophone,
    toggleCamera,
    toggleHandRaise,
    handleToggleChat,
  ]);

  const handleToggleLock = useCallback(async () => {
    if (!isHost || isUpdatingLock) return;

    try {
      setIsUpdatingLock(true);
      const response = await meetingService.toggleMeetingLock(meetingId);
      setIsLocked(Boolean(response.isLocked));
      showToast({
        type: "success",
        title: response.isLocked ? "Meeting locked" : "Meeting unlocked",
        description: response.isLocked
          ? "New participants cannot join while locked."
          : "Anyone with the meeting ID can now join.",
      });
    } catch (error) {
      showToast({
        type: "error",
        title: "Lock update failed",
        description:
          error?.response?.data?.message || "Could not change meeting lock.",
      });
    } finally {
      setIsUpdatingLock(false);
    }
  }, [isHost, isUpdatingLock, meetingId, showToast]);

  const handleLeaveRequest = useCallback(() => {
    if (isLeaving || isEndingForAll || meetingEndedState) return;
    setShowLeaveConfirmation(true);
  }, [isLeaving, isEndingForAll, meetingEndedState]);

  const handleCancelLeave = useCallback(() => {
    if (isLeaving || isEndingForAll) return;
    setShowLeaveConfirmation(false);
  }, [isLeaving, isEndingForAll]);

  const handleConfirmLeave = useCallback(async () => {
    if (isLeaving || isEndingForAll || meetingEndedState) return;

    setIsLeaving(true);
    setShowLeaveConfirmation(false);

    try {
      await meetingService.leaveMeeting(meetingId);
    } catch (error) {
      console.error("Leave API error:", error);
    }

    try {
      leaveMeeting();
    } catch (error) {
      console.error("Error while leaving meeting:", error);
    }

    setMeetingEndedState({
      byHost: false,
      title: "You left the meeting",
      description:
        "You have left the meeting successfully. Your camera and microphone have been disconnected.",
    });
    setIsLeaving(false);
  }, [isLeaving, isEndingForAll, meetingEndedState, meetingId, leaveMeeting]);

  const handleEndMeetingForAll = useCallback(async () => {
    if (!isHost || isLeaving || isEndingForAll || meetingEndedState) return;

    setIsEndingForAll(true);
    setShowLeaveConfirmation(false);

    try {
      await meetingService.endMeeting(meetingId);
    } catch (error) {
      showToast({
        type: "error",
        title: "Failed to end meeting",
        description:
          error?.response?.data?.message || "Please try again.",
      });
      setIsEndingForAll(false);
      return;
    }

    try {
      leaveMeeting();
    } catch (error) {
      console.error("Error cleaning up ended meeting:", error);
    }

    setMeetingEndedState({
      byHost: true,
      title: "Meeting ended for everyone",
      description:
        "You ended the meeting. All participants have been disconnected.",
    });
    setIsEndingForAll(false);
  }, [
    isHost,
    isLeaving,
    isEndingForAll,
    meetingEndedState,
    meetingId,
    leaveMeeting,
    showToast,
  ]);

  useEffect(() => {
    return () => {
      try {
        leaveMeeting();
      } catch (error) {
        console.error("Meeting cleanup error:", error);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleReturnDashboard = useCallback(() => {
    navigate("/dashboard");
  }, [navigate]);

  const handleRejoin = useCallback(() => {
    window.location.reload();
  }, []);

  if (meetingEndedState) {
    return (
      <MeetingEnded
        meetingId={meetingId}
        title={meetingEndedState.title}
        description={meetingEndedState.description}
        onRejoin={meetingEndedState.byHost ? null : handleRejoin}
        onReturnHome={handleReturnDashboard}
      />
    );
  }

  if (!isConnected) {
    return (
      <>
        <ConnectingScreen meetingId={meetingId} onLeave={handleLeaveRequest} />

        {showLeaveConfirmation && (
          <LeaveConfirmationModal
            isHost={isHost}
            onCancel={handleCancelLeave}
            onConfirmLeave={handleConfirmLeave}
            onEndForAll={handleEndMeetingForAll}
            isLeaving={isLeaving}
            isEndingForAll={isEndingForAll}
          />
        )}
      </>
    );
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-slate-950 text-white">
      <MeetingHeader
        meetingId={meetingId}
        meetingTitle={meetingInfo?.title}
        participantCount={participantCount}
        isConnected={isConnected}
        isHost={isHost}
        isLocked={isLocked}
        isUpdatingLock={isUpdatingLock}
        meetingTime={meetingTime}
        onParticipants={() => setShowParticipants((previous) => !previous)}
        onToggleLock={handleToggleLock}
      />

      {showParticipants && (
        <ParticipantPanel
          currentUser={currentUser}
          remoteUsers={remoteUsers}
          remoteStreams={remoteStreams}
          isMuted={isMuted}
          isCameraOff={isCameraOff}
          isScreenSharing={isScreenSharing}
          isHandRaised={isHandRaised}
          isHost={isHost}
          onMuteParticipant={muteParticipant}
          onMuteAll={muteAllParticipants}
          onRemoveParticipant={removeParticipant}
          onClose={() => setShowParticipants(false)}
        />
      )}

      <VideoGrid
        currentUser={currentUser}
        localStream={localStream}
        remoteStreams={remoteStreams}
        remoteUsers={remoteUsers}
        isMuted={isMuted}
        isCameraOff={isCameraOff}
        isScreenSharing={isScreenSharing}
        isHandRaised={isHandRaised}
        isHost={isHost}
        meetingId={meetingId}
        pinnedTileKey={pinnedTileKey}
        onTogglePin={handleTogglePin}
      />

      {reactions.length > 0 && (
        <div
          aria-live="polite"
          className="pointer-events-none fixed bottom-24 left-1/2 z-[120] flex -translate-x-1/2 flex-wrap items-center justify-center gap-2 px-4"
        >
          {reactions.map((item) => (
            <div
              key={item.id}
              className="animate-in fade-in-0 zoom-in-95 flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-900/90 px-3 py-1.5 text-sm shadow-lg backdrop-blur-md"
            >
              <span className="text-base leading-none">{item.emoji}</span>
              <span className="max-w-28 truncate text-xs font-medium text-slate-200">
                {item.userName}
              </span>
            </div>
          ))}
        </div>
      )}

      <MeetingControls
        isMuted={isMuted}
        isCameraOff={isCameraOff}
        isScreenSharing={isScreenSharing}
        isHandRaised={isHandRaised}
        isHost={isHost}
        unreadChatCount={unreadChatCount}
        onToggleMic={toggleMicrophone}
        onToggleCamera={toggleCamera}
        onToggleScreenShare={toggleScreenShare}
        onToggleHandRaise={toggleHandRaise}
        onSendReaction={sendReaction}
        onOpenSettings={() => setShowDeviceSettings(true)}
        onLeave={handleLeaveRequest}
        onParticipants={() => setShowParticipants((previous) => !previous)}
        onChat={handleToggleChat}
      />

      {showDeviceSettings && (
        <DeviceSettingsModal
          selectedAudioDeviceId={selectedAudioDeviceId}
          selectedVideoDeviceId={selectedVideoDeviceId}
          onSwitchAudio={switchAudioDevice}
          onSwitchVideo={switchVideoDevice}
          onClose={() => setShowDeviceSettings(false)}
        />
      )}

      {showChat && (
        <ChatPanel
          meetingId={meetingId}
          currentUser={meetingUser || currentUser}
          socket={socket}
          systemEvents={systemEvents}
          onClose={() => setShowChat(false)}
        />
      )}

      {showLeaveConfirmation && (
        <LeaveConfirmationModal
          isHost={isHost}
          onCancel={handleCancelLeave}
          onConfirmLeave={handleConfirmLeave}
          onEndForAll={handleEndMeetingForAll}
          isLeaving={isLeaving}
          isEndingForAll={isEndingForAll}
        />
      )}
    </div>
  );
};

/*
 * =====================================================
 * CONNECTING SCREEN
 * =====================================================
 */

const ConnectingScreen = ({ meetingId, onLeave }) => {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950 px-4">
      <div className="w-full max-w-md text-center">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl border border-indigo-500/20 bg-indigo-500/10 shadow-xl shadow-indigo-950/20">
          <div className="relative">
            <Wifi size={32} className="text-indigo-400" />
            <Loader2
              size={16}
              className="absolute -right-3 -top-3 animate-spin text-indigo-300"
            />
          </div>
        </div>

        <h1 className="mt-6 text-xl font-semibold tracking-tight text-white sm:text-2xl">
          Connecting to meeting
        </h1>

        <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-slate-400">
          Setting up your connection. This should only take a moment.
        </p>

        <div className="mt-6 flex items-center justify-center gap-2 text-xs text-slate-500">
          <Loader2 size={14} className="animate-spin" />
          <span>Connecting...</span>
        </div>

        <div className="mx-auto mt-6 w-fit rounded-lg border border-slate-800 bg-slate-900 px-4 py-2">
          <span className="text-[10px] uppercase tracking-wider text-slate-500">
            Meeting ID
          </span>
          <p className="mt-0.5 font-mono text-xs text-slate-300">{meetingId}</p>
        </div>

        <button
          type="button"
          onClick={onLeave}
          className="mt-8 inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-5 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
        >
          <PhoneOff size={15} />
          Leave
        </button>
      </div>
    </div>
  );
};

/*
 * =====================================================
 * LEAVE / END CONFIRMATION MODAL
 * =====================================================
 */

const LeaveConfirmationModal = ({
  isHost,
  onCancel,
  onConfirmLeave,
  onEndForAll,
  isLeaving,
  isEndingForAll,
}) => {
  const busy = isLeaving || isEndingForAll;

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="leave-meeting-title"
    >
      <div className="w-full max-w-sm overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/20 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/50">
        <div className="p-6">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-red-200 bg-red-50 text-red-600 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400">
            <AlertTriangle size={22} />
          </div>

          <h2
            id="leave-meeting-title"
            className="mt-5 text-lg font-semibold text-slate-950 dark:text-white"
          >
            {isHost ? "Leave or end meeting?" : "Leave meeting?"}
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
            {isHost
              ? "You can leave just for yourself, or end this meeting for every participant."
              : "Are you sure you want to leave this meeting? Your camera, microphone and connection will be disconnected."}
          </p>

          <div className="mt-6 flex flex-col gap-2.5">
            {isHost && (
              <button
                type="button"
                onClick={onEndForAll}
                disabled={busy}
                className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-red-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isEndingForAll ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Ending meeting...
                  </>
                ) : (
                  <>
                    <Power size={16} />
                    End meeting for everyone
                  </>
                )}
              </button>
            )}

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={onCancel}
                disabled={busy}
                className="flex h-11 flex-1 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={onConfirmLeave}
                disabled={busy}
                className={`flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                  isHost
                    ? "border border-slate-200 bg-slate-100 text-slate-900 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
                    : "bg-red-600 text-white hover:bg-red-700"
                }`}
              >
                {isLeaving ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Leaving...
                  </>
                ) : (
                  <>
                    <PhoneOff size={16} />
                    Leave
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/*
 * =====================================================
 * DEVICE SETTINGS & SHORTCUTS MODAL
 * =====================================================
 */

const DeviceSettingsModal = ({
  selectedAudioDeviceId,
  selectedVideoDeviceId,
  onSwitchAudio,
  onSwitchVideo,
  onClose,
}) => {
  const [audioDevices, setAudioDevices] = useState([]);
  const [videoDevices, setVideoDevices] = useState([]);

  useEffect(() => {
    let active = true;
    const loadDevices = async () => {
      if (!navigator.mediaDevices?.enumerateDevices) return;
      try {
        const list = await navigator.mediaDevices.enumerateDevices();
        if (!active) return;
        setAudioDevices(list.filter((d) => d.kind === "audioinput"));
        setVideoDevices(list.filter((d) => d.kind === "videoinput"));
      } catch {
        // Ignore enumeration errors
      }
    };

    loadDevices();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      active = false;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  const shortcuts = [
    { key: "M", label: "Mute / unmute microphone" },
    { key: "V", label: "Turn camera on / off" },
    { key: "H", label: "Raise / lower hand" },
    { key: "C", label: "Toggle chat panel" },
    { key: "P", label: "Toggle participants panel" },
  ];

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="device-settings-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/20 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/50"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
              <SlidersHorizontal size={17} />
            </div>
            <div>
              <h2
                id="device-settings-title"
                className="text-sm font-bold text-slate-950 dark:text-white"
              >
                Meeting Settings
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Audio, video devices & keyboard shortcuts
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X size={17} />
          </button>
        </div>

        <div className="space-y-5 p-5">
          <div className="space-y-3">
            <div>
              <label
                htmlFor="in-call-mic"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                <Mic size={13} className="text-indigo-600 dark:text-indigo-400" />
                Microphone
              </label>
              <select
                id="in-call-mic"
                value={selectedAudioDeviceId}
                onChange={(e) => onSwitchAudio(e.target.value)}
                disabled={audioDevices.length === 0}
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
              >
                {audioDevices.length === 0 ? (
                  <option value="">Default microphone</option>
                ) : (
                  audioDevices.map((d, idx) => (
                    <option key={d.deviceId || idx} value={d.deviceId}>
                      {d.label || `Microphone ${idx + 1}`}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label
                htmlFor="in-call-cam"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                <Video size={13} className="text-indigo-600 dark:text-indigo-400" />
                Camera
              </label>
              <select
                id="in-call-cam"
                value={selectedVideoDeviceId}
                onChange={(e) => onSwitchVideo(e.target.value)}
                disabled={videoDevices.length === 0}
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
              >
                {videoDevices.length === 0 ? (
                  <option value="">Default camera</option>
                ) : (
                  videoDevices.map((d, idx) => (
                    <option key={d.deviceId || idx} value={d.deviceId}>
                      {d.label || `Camera ${idx + 1}`}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
            <div className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
              <Keyboard size={13} className="text-indigo-600 dark:text-indigo-400" />
              Keyboard shortcuts
            </div>
            <div className="space-y-1.5">
              {shortcuts.map(({ key, label }) => (
                <div
                  key={key}
                  className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400"
                >
                  <span>{label}</span>
                  <kbd className="rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    {key}
                  </kbd>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Meeting;
