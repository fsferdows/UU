import React, { useState, useRef, useEffect } from "react";
import { Camera, RefreshCw, UserCheck, ShieldAlert, BadgeInfo, HelpCircle, Eye } from "lucide-react";
import { ScanResult, Student } from "../types";

interface FaceIDPortalProps {
  pendingRegistration: { student_id: string; full_name: string } | null;
  onScanResult: (result: ScanResult) => void;
  onClearPending: () => void;
  registeredStudents: Student[];
}

export default function FaceIDPortal({
  pendingRegistration,
  onScanResult,
  onClearPending,
  registeredStudents
}: FaceIDPortalProps) {
  const [streamActive, setStreamActive] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [useRealWebcam, setUseRealWebcam] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Initialize Real Webcam stream if supported and requested
  const startCamera = async () => {
    setCameraError(null);
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 400, height: 300, facingMode: "user" }
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        const playPromise = videoRef.current.play();
        if (playPromise !== undefined) {
          playPromise.catch((error) => {
            console.warn("Video playback was temporarily interrupted or prevented:", error);
          });
        }
      }
      setStreamActive(true);
      setUseRealWebcam(true);
    } catch (err: any) {
      console.warn("Could not load local video feed, using simulated environment camera module:", err);
      setCameraError("Real media device block/unavailable. Proceeding with simulated environment portal.");
      setUseRealWebcam(false);
      setStreamActive(true);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setStreamActive(false);
  };

  useEffect(() => {
    // Automatically boot simulated/real stream
    startCamera();
    return () => {
      stopCamera();
    };
  }, []);

  // Handle Capture Action
  const triggerCapture = async () => {
    setIsProcessing(true);
    let finalBase64 = "";

    if (useRealWebcam && videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        canvas.width = video.videoWidth || 400;
        canvas.height = video.videoHeight || 300;
        ctx.scale(-1, 1); // Flip mirror
        ctx.drawImage(video, -canvas.width, 0, canvas.width, canvas.height);
        finalBase64 = canvas.toDataURL("image/jpeg");
        setCapturedImage(finalBase64);
      }
    } else {
      // Simulate rendering beautiful mathematical face nodes representation for simulator
      const simCanvas = document.createElement("canvas");
      simCanvas.width = 400;
      simCanvas.height = 300;
      const ctx = simCanvas.getContext("2d");
      if (ctx) {
        // Gradient fill bg
        const grad = ctx.createRadialGradient(200, 150, 50, 200, 150, 250);
        grad.addColorStop(0, "#4f46e5");
        grad.addColorStop(1, "#0f172a");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 400, 300);

        // Vector Face Outline
        ctx.strokeStyle = "#818cf8";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(200, 140, 55, 75, 0, 0, 2 * Math.PI);
        ctx.stroke();

        // Binary Vector overlay
        ctx.fillStyle = "#38bdf8";
        ctx.font = "10px monospace";
        ctx.fillText("DEC: 99.42%", 150, 40);
        ctx.fillText("LOC_X: 200 LOC_Y: 140", 150, 250);

        // Grid lines overlay
        ctx.strokeStyle = "rgba(56, 189, 248, 0.15)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i < 400; i += 20) {
          ctx.moveTo(i, 0);
          ctx.lineTo(i, 300);
        }
        for (let j = 0; j < 300; j += 20) {
          ctx.moveTo(0, j);
          ctx.lineTo(400, j);
        }
        ctx.stroke();

        finalBase64 = simCanvas.toDataURL("image/jpeg");
        setCapturedImage(finalBase64);
      }
    }

    // Set interactive delay simulating descriptors extraction 
    await new Promise((resolve) => setTimeout(resolve, 1500));

    try {
      if (pendingRegistration) {
        // Mode 1: Register Face
        const response = await fetch("/api/register-face", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            student_id: pendingRegistration.student_id,
            face_image: finalBase64 || "simulated_base64_face_descriptor"
          })
        });

        if (!response.ok) {
          throw new Error("Unable to save facial credentials.");
        }

        const data: ScanResult = await response.json();
        onScanResult(data);
        onClearPending();
      } else {
        // Mode 2: Match template
        const response = await fetch("/api/scan-face", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            face_image: finalBase64 || "simulated_base64_face_descriptor"
          })
        });

        if (!response.ok) {
          throw new Error("Face punch failed.");
        }

        const data: ScanResult = await response.json();
        onScanResult(data);
      }
    } catch (err: any) {
      console.error(err);
    } finally {
      setIsProcessing(false);
      // Wait to clear capture splash for user feedback feel
      setTimeout(() => setCapturedImage(null), 1000);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-xs p-6 flex flex-col justify-between" id="face-id-portal-card">
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold font-display text-slate-800 flex items-center gap-2">
            <Camera className="w-5 h-5 text-indigo-600" />
            Face-ID Bio-Terminal
          </h3>
          <button
            type="button"
            onClick={startCamera}
            className="p-1 px-2.5 bg-slate-50 border border-slate-100 rounded-lg hover:bg-slate-100 text-xs font-semibold text-slate-600 transition-colors flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Restart Stream
          </button>
        </div>

        {/* Dynamic Context Helper Banner */}
        {pendingRegistration ? (
          <div className="mb-4 bg-sky-50 border border-sky-100 rounded-xl p-3 flex items-start gap-2 text-sky-800" id="registration-action-notice">
            <BadgeInfo className="w-5 h-5 text-sky-600 flex-shrink-0 mt-0.5" />
            <div className="text-xs">
              <span className="font-bold">Face Enrollment Required</span>
              <p className="mt-0.5">
                Associating fresh ID <strong>{pendingRegistration.student_id}</strong> (<em>{pendingRegistration.full_name}</em>) with biometric descriptors. Align face in guide oval.
              </p>
            </div>
          </div>
        ) : (
          <div className="mb-4 bg-slate-50 border border-slate-100 rounded-xl p-3 flex items-start gap-2 text-slate-600" id="automatic-facematch-notice">
            <BadgeInfo className="w-5 h-5 text-indigo-500 flex-shrink-0 mt-0.5" />
            <div className="text-xs">
              <span className="font-semibold block text-slate-700">Standard Hands-free Biometrics</span>
              <p className="mt-0.5">
                Automatically matches look-alike profiles. Recommended for quick hands-free arrivals when physical card is missing.
              </p>
            </div>
          </div>
        )}

        {/* Streaming Canvas Viewport Wrapper */}
        <div className="relative aspect-[4/3] bg-slate-950 rounded-xl overflow-hidden shadow-inner border border-slate-900 group" id="webcam-viewport">
          
          {/* Real Webcam Element */}
          <video
            ref={videoRef}
            className={`w-full h-full object-cover transform -scale-x-100 absolute inset-0 ${
              useRealWebcam && !capturedImage ? "block" : "hidden"
            }`}
            muted
            playsInline
          />

          {/* Fallback Animated Mock Stream Container */}
          {(!useRealWebcam || !streamActive) && !capturedImage && (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center text-slate-500" id="simulated-feed">
              {/* Radar Scanner design layout */}
              <div className="absolute inset-0 bg-radial-gradient from-indigo-950/20 to-slate-950"></div>
              
              {/* Spinning particle loop */}
              <div className="relative w-28 h-28 mb-4 border border-indigo-500/20 rounded-full flex items-center justify-center animate-pulse">
                <div className="absolute inset-2 border-2 border-indigo-400/40 border-dashed rounded-full animate-spin"></div>
                <div className="absolute w-20 h-20 bg-indigo-500/10 rounded-full blur-xs"></div>
                <Camera className="w-8 h-8 text-indigo-400 stroke-[1.5]" />
              </div>

              <div className="relative z-10">
                <p className="text-xs font-semibold text-indigo-300 uppercase tracking-widest font-mono">Bio Stream Emulator</p>
                <p className="text-[11px] text-slate-400 mt-1 max-w-[240px] mx-auto leading-normal">
                  {cameraError ? "Webcam blocked or unavailable. Running virtual scan module." : "Loading dynamic bio descriptors tracker..."}
                </p>
              </div>
            </div>
          )}

          {/* Snap/Image Flash Freeze Overlay */}
          {capturedImage && (
            <div className="absolute inset-0 z-30 bg-indigo-950 flex flex-col items-center justify-center" id="captured-splash">
              <img
                src={capturedImage}
                alt="Captured Facials"
                className="w-full h-full object-cover opacity-80"
              />
              <div className="absolute inset-0 bg-indigo-900/60 flex items-center justify-center">
                <div className="flex flex-col items-center gap-2">
                  <div className="animate-ping bg-emerald-400 w-3 h-3 rounded-full"></div>
                  <span className="text-xs font-bold text-white tracking-widest font-mono uppercase">Mapping Face...</span>
                </div>
              </div>
            </div>
          )}

          {/* Visual Overlay Target Marker Oval */}
          <div className="absolute inset-0 pointer-events-none z-10 flex items-center justify-center">
            {/* High Contrast Sci-Fi Face Target Guide */}
            <div className={`w-[170px] h-[210px] rounded-full border-2 border-dashed ${pendingRegistration ? 'border-sky-400 animate-pulse' : 'border-indigo-400'} opacity-60 flex items-center justify-center shadow-[0_0_15px_rgba(79,70,229,0.15)]`}>
              <span className="text-[9px] font-mono font-medium text-slate-400 bg-slate-900/80 px-2 py-0.5 rounded-full uppercase tracking-wider">
                Align Face
              </span>
            </div>
          </div>

          {/* Ambient Technical Status Panel in corners */}
          <div className="absolute bottom-3 left-3 pointer-events-none z-10 bg-slate-900/80 backdrop-blur-xs rounded px-2.5 py-1 text-[10px] font-mono text-slate-400 border border-slate-800">
            FPS: <span className="text-emerald-400 font-semibold">30.0</span> | RESOLUTION: <span className="text-slate-200">UserFacing</span>
          </div>

          <div className="absolute top-3 right-3 pointer-events-none z-10">
            <span className={`inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
              streamActive ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
            }`}>
              <span className="w-1.5 h-1.5 rounded-full bg-current animate-ping"></span>
              {streamActive ? "LIVE" : "OFFLINE"}
            </span>
          </div>

        </div>

        {/* Hidden internal snapshot processing engine context */}
        <canvas ref={canvasRef} className="hidden" />

      </div>

      <div className="mt-5" id="action-trigger-panel">
        <button
          type="button"
          onClick={triggerCapture}
          disabled={isProcessing || !streamActive || (registeredStudents.length === 0 && !pendingRegistration)}
          className={`w-full py-3.5 rounded-xl border font-bold font-display text-sm tracking-wide transition-all shadow-sm active:scale-[0.99] cursor-pointer flex items-center justify-center gap-2 ${
            pendingRegistration
              ? "bg-gradient-to-r from-sky-500 to-indigo-600 border-indigo-500 hover:from-sky-600 hover:to-indigo-700 text-white shadow-sky-100"
              : "bg-indigo-600 border-indigo-700 hover:bg-indigo-750 text-white shadow-indigo-100"
          } disabled:bg-slate-100 disabled:border-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed disabled:shadow-none`}
        >
          {isProcessing ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              Processing desciptors...
            </>
          ) : pendingRegistration ? (
            <>
              <UserCheck className="w-4 h-4" />
              Enroll & Check-In Student
            </>
          ) : (
            <>
              <Camera className="w-4 h-4" />
              Capture Face & Check-In
            </>
          )}
        </button>

        {pendingRegistration && (
          <button
            type="button"
            onClick={onClearPending}
            className="w-full py-1.5 text-center text-xs font-semibold text-slate-400 hover:text-slate-600 mt-2 hover:underline transition-colors cursor-pointer"
          >
            Cancel Pending Enrollment
          </button>
        )}

        {registeredStudents.length === 0 && !pendingRegistration && (
          <p className="text-[11px] text-center text-amber-600 mt-2 font-medium bg-amber-50 rounded-lg p-2 border border-amber-100">
            ⚠️ No registered faces found. Please scan an ID Card first to trigger registration.
          </p>
        )}
      </div>
    </div>
  );
}
