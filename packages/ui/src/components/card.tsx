import * as React from "react";
import { cn } from "./utils";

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
