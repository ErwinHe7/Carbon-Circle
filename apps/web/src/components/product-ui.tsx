import * as React from "react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function Card({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-[28px] border border-black/6 bg-white shadow-[0_24px_60px_rgba(15,23,42,0.06)]",
        className,
      )}
      {...props}
    />
  );
}

export function Badge({
  className,
  children,
}: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border border-black/6 bg-[#f8f5ef] px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-slate-600",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function AvatarStack({
  people,
  className,
}: {
  people: { id: string; initials: string; name: string }[];
  className?: string;
}) {
  return (
    <div className={cn("flex items-center", className)}>
      {people.map((person, index) => (
        <div
          key={person.id}
          title={person.name}
          className={cn(
            "-ml-2 flex h-9 w-9 items-center justify-center rounded-full border border-white bg-slate-950 text-xs font-semibold text-white shadow-[0_12px_24px_rgba(15,23,42,0.12)] first:ml-0",
            index === 0 && "ml-0",
          )}
        >
          {person.initials}
        </div>
      ))}
    </div>
  );
}

export function SubAgentStrip({
  subAgents,
  className,
}: {
  subAgents: { id: string; icon: string; name: string; responsibility: string }[];
  className?: string;
}) {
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
