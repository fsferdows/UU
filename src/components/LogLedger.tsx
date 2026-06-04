import React from "react";
import { History, ArrowUpRight, ArrowDownLeft, Shield, Sparkles, MonitorSmartphone } from "lucide-react";
import { AttendanceLog } from "../types";

interface LogLedgerProps {
  logs: AttendanceLog[];
}

export default function LogLedger({ logs }: LogLedgerProps) {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-xs p-5" id="log-ledger-card">
      <h3 className="text-lg font-bold font-display text-slate-800 flex items-center gap-2 mb-4">
        <History className="w-5 h-5 text-indigo-600" />
        Activity Ledger & Log Audit Trail
      </h3>

      {logs.length === 0 ? (
        <div className="py-12 text-center text-slate-400 text-xs">
          No entries or exits registered yet. Run an enrollment scan!
        </div>
      ) : (
        <div className="overflow-hidden border border-slate-100 rounded-xl" id="ledger-table-wrapper">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                  <th className="p-3.5">Action</th>
                  <th className="p-3.5">Student Account</th>
                  <th className="p-3.5">Timestamp</th>
                  <th className="p-3.5">Detection Method</th>
                  <th className="p-3.5 text-right">Mete descriptors</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-650">
                {[...logs].reverse().map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="p-3.5">
                      {log.action === "ENTRY" ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full text-[11px] border border-emerald-100">
                          <ArrowDownLeft className="w-3.5 h-3.5" />
                          IN (ENTRY)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-semibold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full text-[11px] border border-amber-100">
                          <ArrowUpRight className="w-3.5 h-3.5" />
                          OUT (EXIT)
                        </span>
                      )}
                    </td>
                    <td className="p-3.5">
                      <div>
                        <span className="font-bold text-slate-800 text-sm block">{log.full_name}</span>
                        <span className="font-mono text-[11px] text-slate-400 block mt-0.5">{log.student_id}</span>
                      </div>
                    </td>
                    <td className="p-3.5 text-slate-550 font-medium">
                      {new Date(log.timestamp).toLocaleTimeString("en-US", {
                        hour: "2-digit",
                        minute: "2-digit",
                        second: "2-digit",
                        hour12: true
                      })}
                      <span className="text-[10px] text-slate-400 block mt-0.5 font-mono">
                        {new Date(log.timestamp).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric"
                        })}
                      </span>
                    </td>
                    <td className="p-3.5">
                      <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-600">
                        {log.method === "FACE_RECOGNITION" ? (
                          <>
                            <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                            Biometric Match
                          </>
                        ) : (
                          <>
                            <MonitorSmartphone className="w-3.5 h-3.5 text-sky-500" />
                            OCR Card Scan
                          </>
                        )}
                      </div>
                    </td>
                    <td className="p-3.5 text-right font-mono text-[10px] text-slate-400">
                      <div className="text-slate-500 font-medium">CONF_SR: {(log.confidence_score * 100).toFixed(0)}%</div>
                      <div className="text-[9px] mt-0.5 max-w-[120px] ml-auto truncate" title={log.image_reference_captured}>
                        {log.image_reference_captured}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
