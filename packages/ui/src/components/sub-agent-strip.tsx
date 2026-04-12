import * as React from "react";
import { cn } from "./utils";

interface SubAgentStripProps {
  subAgents: { id: string; icon: string; name: string; responsibility: string }[];
  className?: string;
}

export function SubAgentStrip({ subAgents, className }: SubAgentStripProps) {
  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      {subAgents.map((subAgent) => (
        <div
          key={subAgent.id}
          className="flex items-center gap-2 rounded-full border border-black/6 bg-[#f8f5ef] px-3 py-2 text-sm text-slate-700"
        >
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
            {subAgent.icon}
          </span>
          <span className="font-medium">{subAgent.name}</span>
        </div>
      ))}
    </div>
  );
}
