import React, { useState, useEffect } from "react";
import { 
  Building, 
  RotateCcw,
  CheckCircle, 
  AlertCircle,
  Clock,
  Scan,
  Camera,
  User,
  ArrowDownLeft,
  ArrowUpRight,
  Sparkles
} from "lucide-react";
import { Student, AttendanceLog, FacilityStats, ScanResult } from "./types";
import OCRScanner from "./components/OCRScanner";
import FaceIDPortal from "./components/FaceIDPortal";

export default function App() {
  const [students, setStudents] = useState<Student[]>([]);
  const [logs, setLogs] = useState<AttendanceLog[]>([]);
  const [stats, setStats] = useState<FacilityStats>({
    current_occupancy: 0,
    total_entries_today: 0,
    total_exits_today: 0
  });

  const [activeScreen, setActiveScreen] = useState<"id" | "face">("id");
  const [lastResult, setLastResult] = useState<ScanResult | null>(null);
  const [pendingRegistration, setPendingRegistration] = useState<{ student_id: string; full_name: string } | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [notification, setNotification] = useState<{ type: "success" | "error" | "info"; message: string } | null>(null);

  // Fetch state on load and updates
  const fetchDashboardData = async () => {
    try {
      const res = await fetch("/api/dashboard");
      if (res.ok) {
        const data = await res.json();
        setStudents(data.students || []);
        setLogs(data.logs || []);
        setStats(data.stats || { current_occupancy: 0, total_entries_today: 0, total_exits_today: 0 });
      }
    } catch (err) {
      console.error("Failed to load dashboard data:", err);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleScanResult = (result: ScanResult) => {
    setLastResult(result);
    fetchDashboardData();

    if (result.event_type === "REGISTRATION") {
      if (result.system_flags.requires_face_capture) {
        // Enforce face ID enrollment mapping
        setPendingRegistration({
          student_id: result.student_metadata.student_id,
          full_name: result.student_metadata.full_name
        });
        setNotification({
          type: "info",
          message: `ID card extracted: "${result.student_metadata.full_name}" (${result.student_metadata.student_id}). Please switch to the Face Scanner and capture facial characteristics.`
        });
        // Guide them directly to the face screen for photo registration
        setActiveScreen("face");
      } else {
        setPendingRegistration(null);
        setNotification({
          type: "success",
          message: `Student "${result.student_metadata.full_name}" has been registered successfully!`
        });
      }
    } else if (result.event_type === "ATTENDANCE_PUNCH") {
      setPendingRegistration(null);
      const actionLabel = result.attendance_log?.action === "ENTRY" ? "Entered" : "Exited";
      setNotification({
        type: "success",
        message: `${result.student_metadata.full_name} has successfully ${actionLabel}! Timestamp recorded.`
      });
    } else if (result.event_type === "ERROR") {
      setNotification({
        type: "error",
        message: result.message || "Could not recognize input. Please make sure card or face is clear."
      });
    }
  };

  const clearPendingRegistration = () => {
    setPendingRegistration(null);
    setNotification({
      type: "info",
      message: "Biometric enrollment cancelled."
    });
  };

  // Re-sync base
  const handleResetDB = async () => {
    if (confirm("Reset local database logs and mock students?")) {
      try {
        const response = await fetch("/api/reset", { method: "POST" });
        if (response.ok) {
          setNotification({
            type: "success",
            message: "Database successfully cleared and reverted to standard defaults."
          });
          setLastResult(null);
          setPendingRegistration(null);
          fetchDashboardData();
        }
      } catch (err: any) {
        console.error(err);
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#fcfcfd] flex flex-col justify-between" id="app-root-terminal">
      
      {/* Header Banner */}
      <header className="bg-white border-b border-slate-100" id="terminal-main-header">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-slate-900 rounded-lg text-white">
              <Building className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-bold font-display text-slate-900 tracking-tight leading-none">
                Campus Terminal Console
              </h1>
              <p className="text-[11px] text-slate-400 mt-1 leading-none font-medium">
                University Attendance Gate Integration
              </p>
            </div>
          </div>

          <button
            onClick={handleResetDB}
            className="p-1.5 px-2.5 text-xs font-semibold hover:bg-slate-50 border border-slate-100 rounded-lg transition-all flex items-center gap-1.5 text-slate-500 hover:text-slate-700 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Data
          </button>
        </div>
      </header>

      {/* Main Single Screen Layout Container */}
      <main className="flex-1 max-w-4xl mx-auto px-4 py-6 w-full space-y-6">

        {/* Global Notifications Panel */}
        {notification && (
          <div 
            id="system-banner"
            className={`p-3.5 rounded-xl border flex items-start gap-2.5 ${
              notification.type === "success" 
                ? "bg-emerald-50/70 border-emerald-100 text-emerald-800"
                : notification.type === "error"
                ? "bg-rose-50/70 border-rose-100 text-rose-800"
                : "bg-amber-50/70 border-amber-100 text-amber-900"
            }`}
          >
            {notification.type === "success" ? (
              <CheckCircle className="w-4 h-4 text-emerald-600 mt-0.5 flex-shrink-0" />
            ) : notification.type === "error" ? (
              <AlertCircle className="w-4 h-4 text-rose-600 mt-0.5 flex-shrink-0" />
            ) : (
              <Sparkles className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
            )}
            <div className="text-xs font-medium flex-1">
              {notification.message}
            </div>
            <button
              onClick={() => setNotification(null)}
              className="text-[11px] font-bold text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Option Selectors: Screen Toggle */}
        <div className="grid grid-cols-2 gap-3 p-1.5 bg-slate-100/80 rounded-xl" id="machine-screens-selector">
          <button
            onClick={() => setActiveScreen("id")}
            className={`py-3.5 rounded-lg text-xs font-bold font-display tracking-wide transition-all cursor-pointer flex items-center justify-center gap-2 ${
              activeScreen === "id"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <Scan className="w-4 h-4" />
            [Screen Option A] ID CARD MACHINE
          </button>
          <button
            onClick={() => setActiveScreen("face")}
            className={`py-3.5 rounded-lg text-xs font-bold font-display tracking-wide transition-all cursor-pointer flex items-center justify-center gap-2 ${
              activeScreen === "face"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-500 hover:text-slate-800"
            }`}
            id="face-screen-toggle"
          >
            <Camera className="w-4 h-4" />
            [Screen Option B] FACE SCAN PORTAL
          </button>
        </div>

        {/* Selected Screen View Area */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6" id="dashboard-screens-view">
          
          {/* Main Selected Input Camera Option Area */}
          <div className="md:col-span-7">
            {activeScreen === "id" ? (
              <div className="bg-white rounded-xl border border-slate-100 shadow-xs p-1" id="id-card-view-slot">
                <OCRScanner 
                  onScanResult={handleScanResult} 
                  onScanningState={setIsScanning} 
                />
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-slate-100 shadow-xs p-1" id="face-cam-view-slot">
                <FaceIDPortal 
                  pendingRegistration={pendingRegistration}
                  onScanResult={handleScanResult}
                  onClearPending={clearPendingRegistration}
                  registeredStudents={students.filter(s => s.face_data_url !== null && !s.requires_face_capture)}
                />
              </div>
            )}
          </div>

          {/* Simple Punch Result and Stats Status Panel */}
          <div className="md:col-span-5 flex flex-col gap-4">
            
            {/* Simple Dynamic Live Status Badge */}
            <div className="bg-white border border-slate-100 rounded-2xl p-4.5 flex flex-col justify-between shadow-3xs">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block leading-none">
                  Live Campus Census
                </span>
                <div className="flex items-center gap-1.5 mt-2.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping"></div>
                  <span className="text-3xl font-extrabold font-display text-slate-900 leading-none">
                    {stats.current_occupancy}
                  </span>
                  <span className="text-xs font-semibold text-slate-500 self-end mb-1">
                    students currently inside
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 border-t border-slate-100 pt-3.5 mt-3.5 gap-4">
                <div>
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Today's Entries</span>
                  <span className="text-base font-bold text-emerald-600 mt-1 block leading-none">{stats.total_entries_today}</span>
                </div>
                <div>
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Today's Exits</span>
                  <span className="text-base font-bold text-amber-600 mt-1 block leading-none">{stats.total_exits_today}</span>
                </div>
              </div>
            </div>

            {/* Verification Transaction Receipt Card */}
            <div className="bg-slate-900 text-slate-100 rounded-2xl p-5 border border-slate-950 flex-1 flex flex-col justify-between relative overflow-hidden shadow-md">
              <div className="absolute top-0 right-0 p-8 opacity-5">
                <Building className="w-28 h-28 text-white" />
              </div>

              <div className="relative z-10">
                <span className="text-[10px] font-mono font-bold tracking-wider text-indigo-400 uppercase block">
                  Last Punch Transaction
                </span>

                {lastResult && lastResult.event_type !== "ERROR" && lastResult.student_metadata ? (
                  <div className="mt-4 space-y-4" id="punch-result-sheet">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-slate-800 rounded-full flex items-center justify-center text-slate-400 text-lg border border-slate-750 font-bold overflow-hidden font-display uppercase">
                        {lastResult.student_metadata.full_name?.charAt(0) || "S"}
                      </div>
                      <div>
                        <span className="font-bold text-slate-100 text-sm block leading-none">
                          {lastResult.student_metadata.full_name}
                        </span>
                        <span className="font-mono text-xs text-slate-400 block mt-1 tracking-tight">
                          ID: {lastResult.student_metadata.student_id}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2 border-t border-slate-800 pt-3">
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-slate-400 font-medium">Verify Action:</span>
                        {lastResult.attendance_log ? (
                          lastResult.attendance_log.action === "ENTRY" ? (
                            <span className="inline-flex items-center gap-1 font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded text-[11px]">
                              <ArrowDownLeft className="w-3.5 h-3.5" />
                              ENTRY (IN)
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded text-[11px]">
                              <ArrowUpRight className="w-3.5 h-3.5" />
                              EXIT (OUT)
                            </span>
                          )
                        ) : (
                          <span className="text-indigo-400 font-bold bg-indigo-500/10 px-2 py-0.5 rounded text-[11px]">
                            ENROLLED MATCH
                          </span>
                        )}
                      </div>

                      <div className="flex justify-between items-center text-xs">
                        <span className="text-slate-400 font-medium">Date & Time:</span>
                        <span className="font-mono text-slate-200">
                          {lastResult.attendance_log
                            ? new Date(lastResult.attendance_log.timestamp).toLocaleTimeString("en-US", {
                                hour: "2-digit",
                                minute: "2-digit",
                                second: "2-digit",
                                hour12: true
                              })
                            : new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </div>

                      <div className="flex justify-between items-center text-xs">
                        <span className="text-slate-400 font-medium font-sans">Confidence:</span>
                        <span className="font-mono text-emerald-400 font-bold">
                          {(lastResult.system_flags.confidence_score * 100).toFixed(0)}%
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="py-12 text-center text-slate-500 text-xs font-mono" id="no-punch-message">
                    Waiting for scanner punch event...
                    <p className="mt-1 text-[11px] leading-normal font-sans">
                      Scan an ID Card or align your Face in the camera portal to record university logins
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-slate-800 text-[10px] font-mono text-slate-500 flex items-center justify-between">
                <span>SENSOR: EN-INTEGRATED</span>
                <span>STATUS: 100% ONLINE</span>
              </div>
            </div>

          </div>

        </div>

      </main>

      {/* Footer Info */}
      <footer className="bg-slate-900 border-t border-slate-950 py-4.5 text-slate-500 text-[10px] font-mono text-center uppercase tracking-wider">
        <span>University Attendance Terminal · Port 3000 Active</span>
      </footer>

    </div>
  );
}
