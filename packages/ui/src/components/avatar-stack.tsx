import * as React from "react";
import { cn } from "./utils";

interface AvatarStackProps {
  people: { id: string; initials: string; name: string }[];
  className?: string;
}

export function AvatarStack({ people, className }: AvatarStackProps) {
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
