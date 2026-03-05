import { Users, Activity, Video, Zap } from "lucide-react";
import { Badge } from "./ui/badge";

interface StreamStatsProps {
  isLive: boolean;
  currentViewers: number;
  bitrate: number;
  resolution?: string;
  frameRate?: number;
}

export function StreamStats({
  isLive,
  currentViewers,
  bitrate,
  resolution,
  frameRate,
}: StreamStatsProps) {
  if (!isLive) {
    return (
      <div className="text-xs text-muted-foreground">Hors ligne</div>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Badge variant="outline" className="gap-1">
        <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
        EN DIRECT
      </Badge>

      {currentViewers > 0 && (
        <Badge variant="secondary" className="gap-1">
          <Users className="w-3 h-3" />
          {currentViewers} {currentViewers === 1 ? "spectateur" : "spectateurs"}
        </Badge>
      )}

      {bitrate > 0 && (
        <Badge variant="secondary" className="gap-1">
          <Zap className="w-3 h-3" />
          {(bitrate / 1000).toFixed(1)} Mbps
        </Badge>
      )}

      {resolution && (
        <Badge variant="secondary" className="gap-1">
          <Video className="w-3 h-3" />
          {resolution}
        </Badge>
      )}

      {frameRate && (
        <Badge variant="secondary" className="gap-1">
          <Activity className="w-3 h-3" />
          {frameRate} fps
        </Badge>
      )}
    </div>
  );
}
