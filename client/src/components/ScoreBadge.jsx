import React, { useState } from "react";

export default function ScoreBadge({ score }) {
  const [hovered, setHovered] = useState(false);

  if (!score) return (
    <div className="rounded border border-slate-200 bg-white px-4 py-2 text-sm shadow-soft">
      Financial score <span className="font-bold text-mint">Pending</span>
    </div>
  );

  // score is an object { daily, weekly, monthly }
  const { daily, weekly, monthly } = score || {};
  
  const values = [daily, weekly, monthly].filter(v => typeof v === 'number' && !isNaN(v));
  const average = values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : 0;

  return (
    <div 
      className="relative group rounded border border-slate-200 bg-white px-4 py-2 text-sm shadow-soft cursor-help transition-all hover:border-mint/30 hover:bg-mint/5"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="flex items-center gap-2">
        <span className="text-slate-500 font-medium">Financial score</span>
        <span className="font-bold text-mint text-base">{hovered ? "Breakdown" : average}</span>
      </div>

      {hovered && (
        <div className="absolute top-full right-0 mt-2 w-48 z-30 rounded-xl border border-slate-200 bg-white p-3 shadow-xl animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="space-y-2">
            <ScoreRow label="Daily" value={daily} />
            <ScoreRow label="Weekly" value={weekly} />
            <ScoreRow label="Monthly" value={monthly} />
            <div className="pt-2 mt-1 border-t border-slate-100 flex justify-between items-center">
              <span className="text-[10px] font-bold uppercase text-slate-400">Average</span>
              <span className="text-sm font-bold text-mint">{average}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ScoreRow({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-xs font-medium text-slate-600">{label}</span>
      <div className="flex items-center gap-2">
        <div className="w-16 h-1.5 rounded-full bg-slate-100 overflow-hidden">
          <div 
            className="h-full bg-mint transition-all duration-500" 
            style={{ width: `${value || 0}%` }} 
          />
        </div>
        <span className="text-xs font-bold text-slate-900 w-6 text-right">{value ?? "-"}</span>
      </div>
    </div>
  );
}
