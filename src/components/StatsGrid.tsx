import React from "react";
import { Users, LogIn, LogOut, ShieldCheck } from "lucide-react";
import { FacilityStats } from "../types";

interface StatsGridProps {
  stats: FacilityStats;
  totalRegistered: number;
}

export default function StatsGrid({ stats, totalRegistered }: StatsGridProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4" id="stats-grid-container">
      {/* Card 1 - Current Occupancy */}
      <div 
        id="stat-card-occupancy"
        className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs flex items-center justify-between transition-all hover:shadow-md"
      >
        <div>
          <span className="text-xs font-medium text-slate-400 uppercase tracking-wider block">Inside Facility</span>
          <span className="text-3xl font-bold font-display text-slate-800 mt-1 block">{stats.current_occupancy}</span>
          <span className="text-xs text-indigo-500 font-medium mt-1 inline-flex items-center gap-1">
            Active Occupants
          </span>
        </div>
        <div className="p-3.5 bg-indigo-50 rounded-xl text-indigo-600">
          <Users className="w-6 h-6" />
        </div>
      </div>

      {/* Card 2 - Total Today's Entries */}
      <div 
        id="stat-card-entries"
        className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs flex items-center justify-between transition-all hover:shadow-md"
      >
        <div>
          <span className="text-xs font-medium text-slate-400 uppercase tracking-wider block">Today's Entries</span>
          <span className="text-3xl font-bold font-display text-emerald-600 mt-1 block">{stats.total_entries_today}</span>
          <span className="text-xs text-emerald-500 font-medium mt-1 inline-flex items-center gap-1">
            Checked-in Logs
          </span>
        </div>
        <div className="p-3.5 bg-emerald-50 rounded-xl text-emerald-600">
          <LogIn className="w-6 h-6" />
        </div>
      </div>

      {/* Card 3 - Total Today's Exits */}
      <div 
        id="stat-card-exits"
        className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs flex items-center justify-between transition-all hover:shadow-md"
      >
        <div>
          <span className="text-xs font-medium text-slate-400 uppercase tracking-wider block font-sans">Today's Exits</span>
          <span className="text-3xl font-bold font-display text-amber-600 mt-1 block">{stats.total_exits_today}</span>
          <span className="text-xs text-amber-500 font-medium mt-1 inline-flex items-center gap-1">
            Checked-out Logs
          </span>
        </div>
        <div className="p-3.5 bg-amber-50 rounded-xl text-amber-600">
          <LogOut className="w-6 h-6" />
        </div>
      </div>

      {/* Card 4 - Total Registered Students */}
      <div 
        id="stat-card-registered"
        className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs flex items-center justify-between transition-all hover:shadow-md"
      >
        <div>
          <span className="text-xs font-medium text-slate-400 uppercase tracking-wider block">Authorized Base</span>
          <span className="text-3xl font-bold font-display text-slate-800 mt-1 block">{totalRegistered}</span>
          <span className="text-xs text-indigo-500 font-medium mt-1 inline-flex items-center gap-1">
            Enrolled Profiles
          </span>
        </div>
        <div className="p-3.5 bg-indigo-50 rounded-xl text-indigo-600">
          <ShieldCheck className="w-6 h-6" />
        </div>
      </div>
    </div>
  );
}
