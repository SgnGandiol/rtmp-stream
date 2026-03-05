import { cn } from "@/lib/utils";

interface StatusBadgeProps {
  status: "active" | "inactive";
  showPulse?: boolean;
  className?: string;
}

export function StatusBadge({ status, showPulse = true, className }: StatusBadgeProps) {
  const isActive = status === "active";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold",
        isActive
          ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
          : "bg-slate-500/10 text-slate-400 border border-slate-500/20",
        className
      )}
    >
      <span
        className={cn(
          "w-1.5 h-1.5 rounded-full",
          isActive ? "bg-emerald-400" : "bg-slate-500",
          isActive && showPulse && "animate-pulse"
        )}
      />
      {isActive ? "Actif" : "Inactif"}
    </span>
  );
}
