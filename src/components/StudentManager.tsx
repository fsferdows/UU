import React, { useState } from "react";
import { Users, Trash2, ShieldAlert, KeyRound, Key, Plus, ShieldCheck } from "lucide-react";
import { Student } from "../types";

interface StudentManagerProps {
  students: Student[];
  onTriggerPunch: (studentId: string, name: string, method: "ID_CARD_SCAN" | "FACE_RECOGNITION") => void;
  onRefreshDB: () => void;
}

export default function StudentManager({ students, onTriggerPunch, onRefreshDB }: StudentManagerProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newID, setNewID] = useState("");
  const [newName, setNewName] = useState("");
  const [needsFace, setNeedsFace] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!newID.trim() || !newName.trim()) {
      setError("Please fill out both Student ID and Full Name.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/add-student", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          student_id: newID,
          full_name: newName,
          requires_face: needsFace
        })
      });

      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || "Failed to create student.");
      }

      setNewID("");
      setNewName("");
      setShowAddForm(false);
      onRefreshDB();
    } catch (err: any) {
      setError(err.message || "Endpoint error.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-xs p-5" id="student-manager-card">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-bold font-display text-slate-800 flex items-center gap-2">
          <Users className="w-5 h-5 text-indigo-600" />
          Student Profiles Registry
        </h3>
        <button
          type="button"
          onClick={() => setShowAddForm(!showAddForm)}
          className="p-1.5 px-3 bg-indigo-50 border border-indigo-100 text-indigo-600 rounded-lg hover:bg-indigo-100 font-semibold text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          {showAddForm ? "Collapse" : "Enlist Override"}
        </button>
      </div>

      {showAddForm && (
        <form onSubmit={handleAddStudent} className="mb-4 p-4 border border-indigo-100 bg-indigo-25/50 rounded-xl" id="add-student-form">
          <h4 className="text-xs font-bold text-indigo-800 uppercase tracking-wider mb-2.5">
            Admin Profile Override
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
            <div>
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest block mb-1">
                Student ID Designation
              </label>
              <input
                type="text"
                value={newID}
                onChange={(e) => setNewID(e.target.value)}
                placeholder="e.g. STUD202688"
                className="w-full text-xs px-3 py-2 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-slate-850"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest block mb-1">
                Full Name Alphabetics
              </label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. John Doe"
                className="w-full text-xs px-3 py-2 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-slate-850"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 mb-3.5 select-none cursor-pointer">
            <input
              type="checkbox"
              checked={needsFace}
              onChange={(e) => setNeedsFace(e.target.checked)}
              className="rounded border-slate-350 text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
            />
            <span className="text-xs text-slate-600 font-medium pb-0.5">
              Require separate biometric Face enrollment scan on first visit
            </span>
          </label>

          {error && <p className="text-[11px] text-red-650 bg-red-50 p-2 rounded mb-3 font-medium">{error}</p>}

          <div className="flex justify-end gap-2 text-xs">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="py-1.5 px-3 bg-slate-100 text-slate-600 rounded-lg hover:bg-slate-200 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="py-1.5 px-4 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-semibold disabled:opacity-50"
            >
              {submitting ? "Saving..." : "Create Student Candidate"}
            </button>
          </div>
        </form>
      )}

      {students.length === 0 ? (
        <div className="py-8 text-center text-slate-400 text-xs">
          No student profiles returned. Trigger OCR above.
        </div>
      ) : (
        <div className="overflow-hidden border border-slate-100 rounded-xl" id="registry-table-wrapper">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                  <th className="p-3.5">Student Info</th>
                  <th className="p-3.5">Biometrics Status</th>
                  <th className="p-3.5">Enrolled On</th>
                  <th className="p-3.5 text-right">Instant Terminal Simulator</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-600">
                {students.map((student) => (
                  <tr key={student.student_id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="p-3.5">
                      <div className="flex items-center gap-3">
                        <img
                          src={student.photo_url || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&h=150&fit=crop"}
                          alt={student.full_name}
                          className="w-10 h-10 rounded-full object-cover border border-slate-100 flex-shrink-0"
                          referrerPolicy="no-referrer"
                        />
                        <div>
                          <span className="font-bold text-slate-800 text-sm block leading-normal">{student.full_name}</span>
                          <span className="font-mono text-[11px] text-indigo-500 font-medium block mt-0.5">{student.student_id}</span>
                        </div>
                      </div>
                    </td>
                    <td className="p-3.5">
                      {student.requires_face_capture ? (
                        <span className="inline-flex items-center gap-1.5 text-amber-700 bg-amber-50 px-2 py-1 rounded-md font-medium text-[11px] border border-amber-100">
                          <span className="w-1.5 h-1.5 bg-amber-500 rounded-full"></span>
                          Pending Face ID
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-emerald-700 bg-emerald-50 px-2 py-1 rounded-md font-medium text-[11px] border border-emerald-100">
                          <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></span>
                          Facial Enrolled
                        </span>
                      )}
                    </td>
                    <td className="p-3.5 text-slate-400 font-mono text-[11px]">
                      {new Date(student.registered_at).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric"
                      })}
                    </td>
                    <td className="p-3.5 text-right">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onTriggerPunch(student.student_id, student.full_name, "ID_CARD_SCAN")}
                          className="px-2.5 py-1.5 hover:bg-indigo-50 text-indigo-600 rounded-lg hover:text-indigo-700 font-semibold border border-transparent hover:border-indigo-100 transition-colors text-[11px] cursor-pointer"
                        >
                          Scan Card
                        </button>
                        <button
                          disabled={student.requires_face_capture}
                          type="button"
                          onClick={() => onTriggerPunch(student.student_id, student.full_name, "FACE_RECOGNITION")}
                          className="px-2.5 py-1.5 hover:bg-emerald-50 text-emerald-600 rounded-lg hover:text-emerald-700 font-semibold border border-transparent hover:border-emerald-100 transition-colors disabled:opacity-40 disabled:pointer-events-none text-[11px] cursor-pointer"
                        >
                          Face Match
                        </button>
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
