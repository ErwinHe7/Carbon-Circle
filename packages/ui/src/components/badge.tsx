import * as React from "react";
import { cn } from "./utils";

export function Badge({
  className,
  children,
}: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border border-black/6 bg-[#f8f5ef] px-3 py-1 text-xs font-semibold tracking-[0.18em] uppercase text-slate-600",
        className,
      )}
    >
      {children}
    </span>
  );
}
