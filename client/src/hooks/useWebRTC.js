import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSelector } from "react-redux";

import { createSocket } from "../socket/socket";
import SOCKET_EVENTS from "../socket/socketEvents";

const useWebRTC = (meetingId, options = {}) => {
  const {
    initialMuted = false,
    initialCameraOff = false,
    isHost = false,
    onMeetingEnded,
    onMeetingLockChanged,
    onMeetingError,
    onUserJoined,
    onUserLeft,
    onScreenShareChanged,
    onMediaError,
  } = options;

  /*
  =====================================================
  CURRENT USER
  =====================================================
  */

  const authUser = useSelector((state) => state.auth?.user);

  const currentUser = useMemo(
    () => ({
      id: authUser?._id || authUser?.id || null,
      name: authUser?.name || "Guest",
      email: authUser?.email || "",
      isHost,
    }),
    [authUser?._id, authUser?.id, authUser?.name, authUser?.email, isHost],
  );

  /*
  =====================================================
  STATE
  =====================================================
  */

  const [localStream, setLocalStream] = useState(null);
  const [remoteStreams, setRemoteStreams] = useState({});
  const [remoteUsers, setRemoteUsers] = useState({});
  const [socketInstance, setSocketInstance] = useState(null);

  const [isMuted, setIsMuted] = useState(Boolean(initialMuted));
  const [isCameraOff, setIsCameraOff] = useState(Boolean(initialCameraOff));
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [isConnected, setIsConnected] = useState(false);

  /*
  =====================================================
  REFS
  =====================================================
  */

  const socketRef = useRef(null);
  const cameraStreamRef = useRef(null);
  const screenStreamRef = useRef(null);
  const localStreamRef = useRef(null);

  const peerConnectionsRef = useRef({});
  const pendingCandidatesRef = useRef({});

  const meetingStartedRef = useRef(false);

  const currentUserRef = useRef(currentUser);
  const isHostRef = useRef(Boolean(isHost));
  const isMutedRef = useRef(Boolean(initialMuted));
  const isCameraOffRef = useRef(Boolean(initialCameraOff));
  const isScreenSharingRef = useRef(false);

  const callbacksRef = useRef({
    onMeetingEnded,
    onMeetingLockChanged,
    onMeetingError,
    onUserJoined,
    onUserLeft,
    onScreenShareChanged,
    onMediaError,
  });

  useEffect(() => {
    callbacksRef.current = {
      onMeetingEnded,
      onMeetingLockChanged,
      onMeetingError,
      onUserJoined,
      onUserLeft,
      onScreenShareChanged,
      onMediaError,
    };
  }, [
    onMeetingEnded,
    onMeetingLockChanged,
    onMeetingError,
    onUserJoined,
    onUserLeft,
    onScreenShareChanged,
    onMediaError,
  ]);

  useEffect(() => {
    currentUserRef.current = currentUser;
    isHostRef.current = Boolean(isHost);
  }, [currentUser, isHost]);

  /*
  =====================================================
  ADD PENDING ICE CANDIDATES
  =====================================================
  */

  const addPendingCandidates = useCallback(
    async (remoteSocketId, peerConnection) => {
      const candidates = pendingCandidatesRef.current[remoteSocketId];

      if (!candidates || candidates.length === 0) {
        return;
      }

      for (const candidate of candidates) {
        try {
          await peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (error) {
          console.error("❌ Pending ICE candidate error:", error);
        }
      }

      delete pendingCandidatesRef.current[remoteSocketId];
    },
    [],
  );

  /*
  =====================================================
  REMOVE PEER
  =====================================================
  */

  const removePeer = useCallback((socketId) => {
    const peerConnection = peerConnectionsRef.current[socketId];

    if (peerConnection) {
      try {
        peerConnection.close();
      } catch (error) {
        console.error("Peer close error:", error);
      }

      delete peerConnectionsRef.current[socketId];
    }

    delete pendingCandidatesRef.current[socketId];

    setRemoteStreams((previous) => {
      const updated = { ...previous };
      delete updated[socketId];
      return updated;
    });

    setRemoteUsers((previous) => {
      const updated = { ...previous };
      delete updated[socketId];
      return updated;
    });
  }, []);

  /*
  =====================================================
  CREATE OFFER
  =====================================================
  */

  const createOffer = useCallback(async (remoteSocketId, peerConnection) => {
    try {
      if (peerConnection.signalingState !== "stable") {
        return;
      }

      const socket = socketRef.current;

      if (!socket || !socket.connected) {
        return;
      }

      const offer = await peerConnection.createOffer();
      await peerConnection.setLocalDescription(offer);

      socket.emit(SOCKET_EVENTS.OFFER, {
        targetSocketId: remoteSocketId,
        offer: peerConnection.localDescription,
      });
    } catch (error) {
      console.error("❌ Create offer error:", error);
    }
  }, []);

  /*
  =====================================================
  CREATE PEER CONNECTION
  =====================================================
  */

  const createPeerConnection = useCallback(
    (remoteSocketId, shouldCreateOffer = false) => {
      if (peerConnectionsRef.current[remoteSocketId]) {
        return peerConnectionsRef.current[remoteSocketId];
      }

      const peerConnection = new RTCPeerConnection({
        iceServers: [
          {
            urls: "stun:stun.l.google.com:19302",
          },
        ],
      });

      peerConnectionsRef.current[remoteSocketId] = peerConnection;

      // Add active local audio + video tracks (screen track if currently sharing)
      const activeStream = localStreamRef.current || cameraStreamRef.current;

      if (activeStream) {
        activeStream.getTracks().forEach((track) => {
          peerConnection.addTrack(track, activeStream);
        });
      }

      peerConnection.ontrack = (event) => {
        const [remoteStream] = event.streams;

        if (!remoteStream) {
          return;
        }

        setRemoteStreams((previous) => ({
          ...previous,
          [remoteSocketId]: remoteStream,
        }));
      };

      peerConnection.onicecandidate = (event) => {
        if (!event.candidate) {
          return;
        }

        const socket = socketRef.current;

        if (!socket || !socket.connected) {
          return;
        }

        socket.emit(SOCKET_EVENTS.ICE_CANDIDATE, {
          targetSocketId: remoteSocketId,
          candidate: event.candidate,
        });
      };

      peerConnection.onconnectionstatechange = () => {
        if (
          peerConnection.connectionState === "failed" ||
          peerConnection.connectionState === "closed"
        ) {
          removePeer(remoteSocketId);
        }
      };

      if (shouldCreateOffer) {
        createOffer(remoteSocketId, peerConnection);
      }

      return peerConnection;
    },
    [createOffer, removePeer],
  );

  /*
  =====================================================
  HANDLE OFFER / ANSWER / ICE
  =====================================================
  */

  const handleOffer = useCallback(
    async ({ senderSocketId, senderUser, offer }) => {
      try {
        if (senderUser) {
          setRemoteUsers((previous) => ({
            ...previous,
            [senderSocketId]: {
              ...senderUser,
              isHost: Boolean(senderUser.isHost),
              isMuted: Boolean(senderUser.isMuted),
              isCameraOff: Boolean(senderUser.isCameraOff),
              isScreenSharing: Boolean(senderUser.isScreenSharing),
            },
          }));
        }

        let peerConnection = peerConnectionsRef.current[senderSocketId];

        if (!peerConnection) {
          peerConnection = createPeerConnection(senderSocketId, false);
        }

        if (peerConnection.signalingState !== "stable") {
          return;
        }

        await peerConnection.setRemoteDescription(
          new RTCSessionDescription(offer),
        );

        await addPendingCandidates(senderSocketId, peerConnection);

        const answer = await peerConnection.createAnswer();
        await peerConnection.setLocalDescription(answer);

        if (socketRef.current?.connected) {
          socketRef.current.emit(SOCKET_EVENTS.ANSWER, {
            targetSocketId: senderSocketId,
            answer: peerConnection.localDescription,
          });
        }
      } catch (error) {
        console.error("❌ Handle offer error:", error);
      }
    },
    [addPendingCandidates, createPeerConnection],
  );

  const handleAnswer = useCallback(
    async ({ senderSocketId, senderUser, answer }) => {
      try {
        if (senderUser) {
          setRemoteUsers((previous) => ({
            ...previous,
            [senderSocketId]: {
              ...senderUser,
              isHost: Boolean(senderUser.isHost),
              isMuted: Boolean(senderUser.isMuted),
              isCameraOff: Boolean(senderUser.isCameraOff),
              isScreenSharing: Boolean(senderUser.isScreenSharing),
            },
          }));
        }

        const peerConnection = peerConnectionsRef.current[senderSocketId];

        if (!peerConnection || peerConnection.signalingState !== "have-local-offer") {
          return;
        }

        await peerConnection.setRemoteDescription(
          new RTCSessionDescription(answer),
        );

        await addPendingCandidates(senderSocketId, peerConnection);
      } catch (error) {
        console.error("❌ Handle answer error:", error);
      }
    },
    [addPendingCandidates],
  );

  const handleIceCandidate = useCallback(
    async ({ senderSocketId, candidate }) => {
      try {
        if (!candidate) {
          return;
        }

        const peerConnection = peerConnectionsRef.current[senderSocketId];

        if (!peerConnection || !peerConnection.remoteDescription) {
          if (!pendingCandidatesRef.current[senderSocketId]) {
            pendingCandidatesRef.current[senderSocketId] = [];
          }

          pendingCandidatesRef.current[senderSocketId].push(candidate);
          return;
        }

        await peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (error) {
        console.error("❌ ICE error:", error);
      }
    },
    [],
  );

  /*
  =====================================================
  REPLACE VIDEO TRACK ACROSS PEERS
  =====================================================
  */

  const replaceVideoTrackOnPeers = useCallback(async (newTrack) => {
    const peerConnections = Object.values(peerConnectionsRef.current);

    await Promise.all(
      peerConnections.map(async (pc) => {
        const videoSender = pc
          .getSenders()
          .find((sender) => sender.track?.kind === "video");

        if (videoSender) {
          try {
            await videoSender.replaceTrack(newTrack);
          } catch (error) {
            console.error("❌ replaceTrack error:", error);
          }
        }
      }),
    );
  }, []);

  /*
  =====================================================
  STOP SCREEN SHARE
  =====================================================
  */

  const stopScreenShare = useCallback(async () => {
    if (!isScreenSharingRef.current && !screenStreamRef.current) {
      return;
    }

    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((track) => {
        track.onended = null;
        track.stop();
      });
      screenStreamRef.current = null;
    }

    const cameraStream = cameraStreamRef.current;
    const cameraTrack = cameraStream?.getVideoTracks()?.[0] || null;

    if (cameraTrack) {
      cameraTrack.enabled = !isCameraOffRef.current;
      await replaceVideoTrackOnPeers(cameraTrack);
    }

    localStreamRef.current = cameraStream;
    setLocalStream(cameraStream);

    isScreenSharingRef.current = false;
    setIsScreenSharing(false);

    const socket = socketRef.current;
    if (socket && socket.connected && meetingId) {
      socket.emit(SOCKET_EVENTS.SCREEN_SHARE_STOPPED, { meetingId });
    }

    callbacksRef.current.onScreenShareChanged?.({
      isLocal: true,
      isScreenSharing: false,
      userName: currentUserRef.current?.name || "You",
    });
  }, [meetingId, replaceVideoTrackOnPeers]);

  /*
  =====================================================
  START SCREEN SHARE
  =====================================================
  */

  const startScreenShare = useCallback(async () => {
    if (isScreenSharingRef.current) {
      return;
    }

    if (!navigator.mediaDevices?.getDisplayMedia) {
      callbacksRef.current.onMediaError?.(
        "Screen sharing is not supported in this browser.",
      );
      return;
    }

    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          cursor: "always",
        },
        audio: false,
      });

      const screenTrack = displayStream.getVideoTracks()?.[0];

      if (!screenTrack) {
        displayStream.getTracks().forEach((t) => t.stop());
        return;
      }

      screenStreamRef.current = displayStream;

      await replaceVideoTrackOnPeers(screenTrack);

      const audioTracks = cameraStreamRef.current?.getAudioTracks() || [];
      const combinedStream = new MediaStream([screenTrack, ...audioTracks]);

      localStreamRef.current = combinedStream;
      setLocalStream(combinedStream);

      isScreenSharingRef.current = true;
      setIsScreenSharing(true);

      screenTrack.onended = () => {
        stopScreenShare();
      };

      const socket = socketRef.current;
      if (socket && socket.connected && meetingId) {
        socket.emit(SOCKET_EVENTS.SCREEN_SHARE_STARTED, { meetingId });
      }

      callbacksRef.current.onScreenShareChanged?.({
        isLocal: true,
        isScreenSharing: true,
        userName: currentUserRef.current?.name || "You",
      });
    } catch (error) {
      if (error?.name === "NotAllowedError" || error?.name === "AbortError") {
        callbacksRef.current.onMediaError?.("Screen share cancelled.");
      } else {
        console.error("❌ Screen share error:", error);
        callbacksRef.current.onMediaError?.("Unable to start screen sharing.");
      }
    }
  }, [meetingId, replaceVideoTrackOnPeers, stopScreenShare]);

  const toggleScreenShare = useCallback(() => {
    if (isScreenSharingRef.current) {
      stopScreenShare();
    } else {
      startScreenShare();
    }
  }, [startScreenShare, stopScreenShare]);

  /*
  =====================================================
  TOGGLE MICROPHONE
  =====================================================
  */

  const toggleMicrophone = useCallback(() => {
    const stream = cameraStreamRef.current || localStreamRef.current;
    const socket = socketRef.current;

    if (!stream) {
      return;
    }

    const audioTracks = stream.getAudioTracks();
    if (audioTracks.length === 0) {
      return;
    }

    const currentlyEnabled = audioTracks[0].enabled;
    const nextMuted = currentlyEnabled;

    audioTracks.forEach((track) => {
      track.enabled = !nextMuted;
    });

    isMutedRef.current = nextMuted;
    setIsMuted(nextMuted);

    if (socket && socket.connected && meetingId) {
      socket.emit(SOCKET_EVENTS.MIC_TOGGLE, {
        meetingId,
        isMuted: nextMuted,
      });
    }
  }, [meetingId]);

  /*
  =====================================================
  TOGGLE CAMERA
  =====================================================
  */

  const toggleCamera = useCallback(() => {
    const stream = cameraStreamRef.current || localStreamRef.current;
    const socket = socketRef.current;

    if (!stream) {
      return;
    }

    const videoTracks = stream.getVideoTracks();
    if (videoTracks.length === 0) {
      return;
    }

    const currentlyEnabled = videoTracks[0].enabled;
    const nextCameraOff = currentlyEnabled;

    videoTracks.forEach((track) => {
      track.enabled = !nextCameraOff;
    });

    isCameraOffRef.current = nextCameraOff;
    setIsCameraOff(nextCameraOff);

    if (socket && socket.connected && meetingId) {
      socket.emit(SOCKET_EVENTS.CAMERA_TOGGLE, {
        meetingId,
        isCameraOff: nextCameraOff,
      });
    }
  }, [meetingId]);

  /*
  =====================================================
  CLEANUP / LEAVE MEETING
  =====================================================
  */

  const cleanupMediaAndConnections = useCallback(
    (emitLeave = true) => {
      const socket = socketRef.current;

      if (socket) {
        try {
          if (emitLeave && socket.connected) {
            socket.emit(SOCKET_EVENTS.LEAVE_ROOM, meetingId);
          }
        } catch (error) {
          console.error("Leave room error:", error);
        }

        socket.removeAllListeners();
        socket.disconnect();
        socketRef.current = null;
        setSocketInstance(null);
      }

      Object.values(peerConnectionsRef.current).forEach((peerConnection) => {
        try {
          peerConnection.close();
        } catch (error) {
          console.error("Peer cleanup error:", error);
        }
      });

      peerConnectionsRef.current = {};
      pendingCandidatesRef.current = {};

      if (screenStreamRef.current) {
        screenStreamRef.current.getTracks().forEach((track) => {
          track.onended = null;
          track.stop();
        });
        screenStreamRef.current = null;
      }

      if (cameraStreamRef.current) {
        cameraStreamRef.current.getTracks().forEach((track) => {
          track.stop();
        });
        cameraStreamRef.current = null;
      }

      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => {
          track.stop();
        });
        localStreamRef.current = null;
      }

      isScreenSharingRef.current = false;
      setIsScreenSharing(false);
      setLocalStream(null);
      setRemoteStreams({});
      setRemoteUsers({});
      setIsConnected(false);

      meetingStartedRef.current = false;
    },
    [meetingId],
  );

  const leaveMeeting = useCallback(() => {
    cleanupMediaAndConnections(true);
  }, [cleanupMediaAndConnections]);

  /*
  =====================================================
  HANDLER REFS
  =====================================================
  */

  const handleOfferRef = useRef(handleOffer);
  const handleAnswerRef = useRef(handleAnswer);
  const handleIceCandidateRef = useRef(handleIceCandidate);
  const createPeerConnectionRef = useRef(createPeerConnection);
  const removePeerRef = useRef(removePeer);
  const cleanupRef = useRef(cleanupMediaAndConnections);

  useEffect(() => {
    handleOfferRef.current = handleOffer;
    handleAnswerRef.current = handleAnswer;
    handleIceCandidateRef.current = handleIceCandidate;
    createPeerConnectionRef.current = createPeerConnection;
    removePeerRef.current = removePeer;
    cleanupRef.current = cleanupMediaAndConnections;
  }, [
    handleOffer,
    handleAnswer,
    handleIceCandidate,
    createPeerConnection,
    removePeer,
    cleanupMediaAndConnections,
  ]);

  /*
  =====================================================
  START MEETING
  =====================================================
  */

  useEffect(() => {
    if (!meetingId) {
      return;
    }

    if (meetingStartedRef.current) {
      return;
    }

    meetingStartedRef.current = true;

    let isMounted = true;
    let socket = null;
    let stream = null;

    const startMeeting = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true,
        });

        if (!isMounted) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        // Apply pre-join audio/video settings
        stream.getAudioTracks().forEach((track) => {
          track.enabled = !isMutedRef.current;
        });

        stream.getVideoTracks().forEach((track) => {
          track.enabled = !isCameraOffRef.current;
        });

        cameraStreamRef.current = stream;
        localStreamRef.current = stream;
        setLocalStream(stream);

        socket = createSocket();
        socketRef.current = socket;
        setSocketInstance(socket);

        socket.on("connect", () => {
          if (!isMounted || socketRef.current !== socket) {
            return;
          }

          setIsConnected(true);

          socket.emit(SOCKET_EVENTS.JOIN_ROOM, {
            meetingId,
            user: {
              ...currentUserRef.current,
              isHost: isHostRef.current,
              isMuted: isMutedRef.current,
              isCameraOff: isCameraOffRef.current,
              isScreenSharing: isScreenSharingRef.current,
            },
          });
        });

        socket.on(SOCKET_EVENTS.EXISTING_USERS, ({ users, isLocked }) => {
          if (!isMounted) return;

          if (typeof isLocked === "boolean") {
            callbacksRef.current.onMeetingLockChanged?.(isLocked, true);
          }

          if (!Array.isArray(users)) return;

          users.forEach((participant) => {
            const remoteSocketId = participant.socketId;
            const remoteUser = participant.user;

            if (!remoteSocketId || remoteSocketId === socket.id) {
              return;
            }

            setRemoteUsers((previous) => ({
              ...previous,
              [remoteSocketId]: {
                ...(remoteUser || { name: "Participant" }),
                isHost: Boolean(remoteUser?.isHost),
                isMuted: Boolean(remoteUser?.isMuted),
                isCameraOff: Boolean(remoteUser?.isCameraOff),
                isScreenSharing: Boolean(remoteUser?.isScreenSharing),
              },
            }));

            createPeerConnectionRef.current(remoteSocketId, true);
          });
        });

        socket.on(SOCKET_EVENTS.USER_JOINED, ({ socketId, user }) => {
          if (!isMounted || !socketId || socketId === socket.id) {
            return;
          }

          setRemoteUsers((previous) => ({
            ...previous,
            [socketId]: {
              ...(user || { name: "Participant" }),
              isHost: Boolean(user?.isHost),
              isMuted: Boolean(user?.isMuted),
              isCameraOff: Boolean(user?.isCameraOff),
              isScreenSharing: Boolean(user?.isScreenSharing),
            },
          }));

          createPeerConnectionRef.current(socketId, false);
          callbacksRef.current.onUserJoined?.(user?.name || "Participant");
        });

        socket.on(SOCKET_EVENTS.CAMERA_TOGGLE, ({ socketId, isCameraOff: remoteCamOff }) => {
          if (!isMounted) return;

          setRemoteUsers((previous) => {
            if (!previous[socketId]) return previous;
            return {
              ...previous,
              [socketId]: {
                ...previous[socketId],
                isCameraOff: Boolean(remoteCamOff),
              },
            };
          });
        });

        socket.on(SOCKET_EVENTS.MIC_TOGGLE, ({ socketId, isMuted: remoteMuted }) => {
          if (!isMounted) return;

          setRemoteUsers((previous) => {
            if (!previous[socketId]) return previous;
            return {
              ...previous,
              [socketId]: {
                ...previous[socketId],
                isMuted: Boolean(remoteMuted),
              },
            };
          });
        });

        socket.on(
          SOCKET_EVENTS.SCREEN_SHARE_STARTED,
          ({ socketId, userName }) => {
            if (!isMounted || !socketId) return;

            setRemoteUsers((previous) => {
              if (!previous[socketId]) return previous;
              return {
                ...previous,
                [socketId]: {
                  ...previous[socketId],
                  isScreenSharing: true,
                },
              };
            });

            callbacksRef.current.onScreenShareChanged?.({
              isLocal: false,
              isScreenSharing: true,
              userName: userName || "Participant",
            });
          },
        );

        socket.on(
          SOCKET_EVENTS.SCREEN_SHARE_STOPPED,
          ({ socketId, userName }) => {
            if (!isMounted || !socketId) return;

            setRemoteUsers((previous) => {
              if (!previous[socketId]) return previous;
              return {
                ...previous,
                [socketId]: {
                  ...previous[socketId],
                  isScreenSharing: false,
                },
              };
            });

            callbacksRef.current.onScreenShareChanged?.({
              isLocal: false,
              isScreenSharing: false,
              userName: userName || "Participant",
            });
          },
        );

        socket.on(SOCKET_EVENTS.OFFER, (data) => {
          handleOfferRef.current(data);
        });

        socket.on(SOCKET_EVENTS.ANSWER, (data) => {
          handleAnswerRef.current(data);
        });

        socket.on(SOCKET_EVENTS.ICE_CANDIDATE, (data) => {
          handleIceCandidateRef.current(data);
        });

        socket.on(SOCKET_EVENTS.USER_LEFT, ({ socketId, userName, replaced }) => {
          if (!socketId) return;

          removePeerRef.current(socketId);
          if (!replaced) {
            callbacksRef.current.onUserLeft?.(userName || "Participant");
          }
        });

        socket.on(SOCKET_EVENTS.MEETING_ENDED, (payload) => {
          if (!isMounted) return;
          cleanupRef.current(false);
          callbacksRef.current.onMeetingEnded?.(payload);
        });

        socket.on(SOCKET_EVENTS.MEETING_LOCK_CHANGED, ({ isLocked }) => {
          if (!isMounted) return;
          callbacksRef.current.onMeetingLockChanged?.(Boolean(isLocked), false);
        });

        socket.on(SOCKET_EVENTS.MEETING_ERROR, (errorPayload) => {
          if (!isMounted) return;
          cleanupRef.current(false);
          callbacksRef.current.onMeetingError?.(errorPayload);
        });

        socket.on("disconnect", () => {
          if (socketRef.current === socket) {
            setIsConnected(false);
          }
        });

        socket.on("connect_error", (error) => {
          console.error("❌ Socket connection error:", error.message);
        });

        socket.connect();
      } catch (error) {
        console.error("❌ Camera/Microphone error:", error);
        meetingStartedRef.current = false;

        if (stream) {
          stream.getTracks().forEach((track) => track.stop());
        }

        callbacksRef.current.onMediaError?.(
          "Could not access camera or microphone. Please check browser permissions.",
        );
      }
    };

    startMeeting();

    return () => {
      isMounted = false;
      cleanupRef.current(true);
    };
  }, [meetingId]);

  return {
    localStream,
    remoteStreams,
    remoteUsers,

    currentUser,
    socket: socketInstance,

    isMuted,
    isCameraOff,
    isScreenSharing,
    isConnected,

    toggleMicrophone,
    toggleCamera,
    toggleScreenShare,
    startScreenShare,
    stopScreenShare,
    leaveMeeting,
  };
};

export default useWebRTC;
