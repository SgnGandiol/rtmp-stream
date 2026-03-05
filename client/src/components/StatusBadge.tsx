import { cn } from "@/lib/utils";

interface StatusBadgeProps {
  status: "active" | "inactive";
  showPulse?: boolean;
  className?: string;
}

export function StatusBadge({
  status,
  isLive,
}: {
  status: "active" | "inactive";
  isLive?: boolean;
}) {
  if (isLive) {
    return (
      <div className="flex items-center gap-2">
        <div className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
        </div>
        <span className="text-xs font-medium text-red-400">Live</span>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex items-center gap-2",
        status === "active" ? "text-emerald-400" : "text-slate-400"
      )}
    >
      <div
        className={cn(
          "w-2 h-2 rounded-full",
          status === "active" ? "bg-emerald-400" : "bg-slate-400"
        )}
      />
      <span className="text-xs font-medium capitalize">
        {status === "active" ? "Actif" : "Inactif"}
      </span>
    </div>
  );
}
