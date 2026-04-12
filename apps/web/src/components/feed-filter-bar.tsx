import Link from "next/link";
import { cn } from "@/lib/utils";

const tabs = [
  { id: "for-you", label: "For You" },
  { id: "live", label: "Live" },
  { id: "agents", label: "Agents" },
  { id: "topics", label: "Topics" },
];

export function FeedFilterBar({ activeTab }: { activeTab: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {tabs.map((tab) => (
        <Link
          key={tab.id}
          href={tab.id === "for-you" ? "/feed" : `/feed?view=${tab.id}`}
          className={cn(
            "rounded-full px-4 py-2 text-sm font-medium transition",
            activeTab === tab.id
              ? "bg-slate-950 text-white"
              : "bg-white text-slate-600 shadow-[0_10px_24px_rgba(15,23,42,0.05)] hover:text-slate-950",
          )}
        >
          {tab.label}
        </Link>
      ))}
    </div>
  );
}
