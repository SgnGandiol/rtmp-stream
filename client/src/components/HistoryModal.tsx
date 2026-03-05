import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import { Activity, CheckCircle, Clock, Loader2, PlusCircle, Trash2, XCircle } from "lucide-react";

interface HistoryModalProps {
  open: boolean;
  onClose: () => void;
  stream: { id: number; name: string } | null;
}

const EVENT_CONFIG = {
  created: {
    label: "Créé",
    icon: PlusCircle,
    color: "text-blue-400",
    bg: "bg-blue-500/10",
    border: "border-blue-500/20",
  },
  activated: {
    label: "Activé",
    icon: CheckCircle,
    color: "text-emerald-400",
    bg: "bg-emerald-500/10",
    border: "border-emerald-500/20",
  },
  deactivated: {
    label: "Désactivé",
    icon: XCircle,
    color: "text-amber-400",
    bg: "bg-amber-500/10",
    border: "border-amber-500/20",
  },
  updated: {
    label: "Modifié",
    icon: Activity,
    color: "text-violet-400",
    bg: "bg-violet-500/10",
    border: "border-violet-500/20",
  },
  deleted: {
    label: "Supprimé",
    icon: Trash2,
    color: "text-red-400",
    bg: "bg-red-500/10",
    border: "border-red-500/20",
  },
};

export function HistoryModal({ open, onClose, stream }: HistoryModalProps) {
  const { data: history, isLoading } = trpc.streams.getHistory.useQuery(
    { streamId: stream?.id ?? 0 },
    { enabled: open && !!stream?.id }
  );

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-lg bg-card border-border">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-foreground">
            <Clock className="w-5 h-5 text-primary" />
            Historique du flux
          </DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Événements de publication pour{" "}
            <span className="font-medium text-foreground">"{stream?.name}"</span>
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="max-h-96">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          ) : !history || history.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Clock className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p className="text-sm">Aucun événement enregistré</p>
            </div>
          ) : (
            <div className="space-y-2 pr-4">
              {history.map((event) => {
                const config =
                  EVENT_CONFIG[event.eventType as keyof typeof EVENT_CONFIG];
                const Icon = config?.icon ?? Activity;

                return (
                  <div
                    key={event.id}
                    className={cn(
                      "flex items-start gap-3 p-3 rounded-lg border",
                      config?.bg ?? "bg-muted",
                      config?.border ?? "border-border"
                    )}
                  >
                    <div
                      className={cn(
                        "flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center",
                        config?.bg ?? "bg-muted"
                      )}
                    >
                      <Icon
                        className={cn("w-4 h-4", config?.color ?? "text-muted-foreground")}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={cn(
                            "text-sm font-medium",
                            config?.color ?? "text-foreground"
                          )}
                        >
                          {config?.label ?? event.eventType}
                        </span>
                        <span className="text-xs text-muted-foreground whitespace-nowrap">
                          {new Date(event.createdAt).toLocaleString("fr-FR", {
                            day: "2-digit",
                            month: "2-digit",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                      {event.metadata && (
                        <p className="text-xs text-muted-foreground mt-0.5 truncate">
                          {(() => {
                            try {
                              const meta = JSON.parse(event.metadata);
                              if (meta.rtmpUrl) return `URL : ${meta.rtmpUrl}`;
                              if (meta.previousStatus)
                                return `Statut précédent : ${meta.previousStatus}`;
                              if (meta.streamKey) return `Key : ${meta.streamKey}`;
                              return JSON.stringify(meta);
                            } catch {
                              return event.metadata;
                            }
                          })()}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
