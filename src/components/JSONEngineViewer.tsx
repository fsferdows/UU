import React, { useState } from "react";
import { FileCode, Clipboard, Check, Sparkles } from "lucide-react";
import { ScanResult } from "../types";

interface JSONEngineViewerProps {
  lastResult: ScanResult | null;
}

export default function JSONEngineViewer({ lastResult }: JSONEngineViewerProps) {
  const [copied, setCopied] = useState(false);

  // Generate fallback placeholder JSON if no scans have been performed yet
  const displayJSON = lastResult
    ? JSON.stringify(lastResult, null, 2)
    : JSON.stringify(
        {
          event_type: "REGISTRATION",
          student_metadata: {
            student_id: "STUD20268841",
            full_name: "Alex Rivera",
            is_new_student: true,
            identification_method: "ID_CARD_SCAN"
          },
          attendance_log: null,
          facility_stats: {
            current_occupancy: 43,
            total_entries_today: 112,
            total_exits_today: 69
          },
          system_flags: {
            requires_face_capture: true,
            confidence_score: 0.98
          }
        },
        null,
        2
      );

  const handleCopy = () => {
    navigator.clipboard.writeText(displayJSON);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-slate-900 rounded-2xl border border-slate-950 shadow-lg p-5 text-slate-100 flex flex-col justify-between" id="json-engine-viewer-card">
      <div>
        <div className="flex items-center justify-between mb-4.5">
          <h3 className="text-sm font-bold font-mono tracking-wider text-slate-350 flex items-center gap-2 uppercase">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
            JSON Engine Real-Time Feed
          </h3>
          <button
            type="button"
            onClick={handleCopy}
            className="p-1 px-2 hover:bg-slate-800 text-slate-400 hover:text-white rounded border border-slate-800 text-xs transition-colors flex items-center gap-1 cursor-pointer font-mono"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                COPIED!
              </>
            ) : (
              <>
                <Clipboard className="w-3.5 h-3.5" />
                COPY JSON
              </>
            )}
          </button>
        </div>

        <div className="bg-slate-950 p-4 rounded-xl border border-slate-850 overflow-hidden" id="json-viewport-container">
          <pre className="text-xs font-mono text-emerald-400 overflow-x-auto overflow-y-auto max-h-[360px] leading-relaxed select-all scrollbar-thin scrollbar-thumb-slate-800">
            {displayJSON}
          </pre>
        </div>
      </div>

      <div className="mt-4 border-t border-slate-850 pt-3.5" id="json-engine-specifications">
        <div className="flex items-start gap-2 text-slate-400 text-[11px] font-mono leading-normal">
          <Sparkles className="w-4 h-4 text-indigo-400 flex-shrink-0 mt-0.5" />
          <div>
            <span className="font-bold text-slate-300">Format Verification Engine</span>
            <p className="mt-1">
              Conforms strictly to <code>Attendance System JSON Engine</code> specification. Logs contain comprehensive metadata mappings, security flags, and real-time census tallies.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
