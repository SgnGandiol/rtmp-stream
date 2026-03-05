import { useAuth } from "@/_core/hooks/useAuth";
import { DeleteConfirmModal } from "@/components/DeleteConfirmModal";
import { HistoryModal } from "@/components/HistoryModal";
import { StatusBadge } from "@/components/StatusBadge";
import { StreamModal } from "@/components/StreamModal";
import { StreamStats } from "@/components/StreamStats";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import {
  Activity,
  Check,
  Clock,
  Copy,
  Download,
  Edit2,
  Loader2,
  LogOut,
  Plus,
  Power,
  PowerOff,
  Radio,
  Search,
  Trash2,
  Users,
  Wifi,
  WifiOff,
} from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";

type FilterType = "all" | "active" | "inactive";

type Stream = {
  id: number;
  name: string;
  description: string | null;
  streamKey: string;
  status: "active" | "inactive";
  rtmpUrl: string;
  createdAt: Date;
  updatedAt: Date;
  userId: number;
  isLive: number;
  currentViewers: number;
  bitrate: number;
  resolution: string | null;
  frameRate: number | null;
  lastPublishAt: Date | null;
};

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [, navigate] = useLocation();

  // State
  const [filter, setFilter] = useState<FilterType>("all");
  const [search, setSearch] = useState("");
  const [copiedId, setCopiedId] = useState<number | null>(null);

  // Modals
  const [createOpen, setCreateOpen] = useState(false);
  const [editStream, setEditStream] = useState<Stream | null>(null);
  const [deleteStream, setDeleteStream] = useState<{ id: number; name: string } | null>(null);
  const [historyStream, setHistoryStream] = useState<{ id: number; name: string } | null>(null);

  // Data
  const {
    data: streams,
    isLoading,
    refetch,
  } = trpc.streams.list.useQuery({ filter }, { refetchInterval: 5000 });
  const toggleMutation = trpc.streams.toggleStatus.useMutation({
    onSuccess: (data) => {
      const status = data?.status === "active" ? "activé" : "désactivé";
      toast.success(`Flux "${data?.name}" ${status}`);
      refetch();
    },
    onError: (err) => toast.error("Erreur", { description: err.message }),
  });

  // Export CSV
  const { refetch: fetchCsv } = trpc.streams.exportCsv.useQuery(
    { filter },
    { enabled: false }
  );

  const handleExportCsv = useCallback(async () => {
    const result = await fetchCsv();
    if (result.data) {
      const blob = new Blob([result.data.csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `rtmp-streams-${new Date().toISOString().split("T")[0]}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`Export CSV : ${result.data.count} flux exportés`);
    }
  }, [fetchCsv, filter]);

  // Copy RTMP URL
  const handleCopyUrl = useCallback(async (stream: Stream) => {
    try {
      await navigator.clipboard.writeText(stream.rtmpUrl);
      setCopiedId(stream.id);
      toast.success("URL RTMP copiée !", { description: stream.rtmpUrl });
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      toast.error("Impossible de copier l'URL");
    }
  }, []);

  // Filtered streams
  const filteredStreams = useMemo(() => {
    if (!streams) return [];
    if (!search.trim()) return streams;
    const q = search.toLowerCase();
    return streams.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.streamKey.toLowerCase().includes(q) ||
        (s.description ?? "").toLowerCase().includes(q)
    );
  }, [streams, search]);

  const stats = useMemo(() => {
    const all = streams ?? [];
    return {
      total: all.length,
      active: all.filter((s) => s.status === "active").length,
      inactive: all.filter((s) => s.status === "inactive").length,
      live: all.filter((s) => s.isLive).length,
    };
  }, [streams]);

  const canManage = user?.role === "admin" || user?.role === "moderator";

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-card/80 backdrop-blur-sm border-b border-border">
        <div className="container">
          <div className="flex items-center justify-between h-14">
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary/10 border border-primary/20">
                <Radio className="w-4 h-4 text-primary" />
              </div>
              <div>
                <span className="font-semibold text-foreground text-sm">RTMP Stream Manager</span>
                <span className="hidden sm:inline text-muted-foreground text-xs ml-2">
                  Multi-Live Dashboard
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden sm:flex items-center gap-2 text-sm">
                <div className={cn("w-2 h-2 rounded-full", stats.live > 0 ? "bg-red-500 animate-pulse" : "bg-emerald-400")} />
                <span className="text-muted-foreground">
                  {stats.live > 0 ? `${stats.live} live` : `${stats.active} actif${stats.active > 1 ? "s" : ""}`}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {user?.role === "admin" && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => navigate("/users")}
                    className="text-muted-foreground hover:text-foreground gap-2"
                  >
                    <Users className="w-4 h-4" />
                    <span className="hidden sm:inline text-xs">Utilisateurs</span>
                  </Button>
                )}
                <div className="text-right hidden sm:block">
                  <p className="text-xs font-medium text-foreground">{user?.name}</p>
                  <p className="text-xs text-muted-foreground capitalize">{user?.role}</p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleLogout}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <LogOut className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="container py-6 space-y-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              label: "Total flux",
              value: stats.total,
              icon: Activity,
              color: "text-blue-400",
              bg: "bg-blue-500/10",
              border: "border-blue-500/20",
              active: filter === "all",
              onClick: () => setFilter("all"),
            },
            {
              label: "En direct",
              value: stats.live,
              icon: Radio,
              color: "text-red-400",
              bg: "bg-red-500/10",
              border: "border-red-500/20",
              active: false,
            },
            {
              label: "Actifs",
              value: stats.active,
              icon: Wifi,
              color: "text-emerald-400",
              bg: "bg-emerald-500/10",
              border: "border-emerald-500/20",
              active: filter === "active",
              onClick: () => setFilter("active"),
            },
            {
              label: "Inactifs",
              value: stats.inactive,
              icon: WifiOff,
              color: "text-slate-400",
              bg: "bg-slate-500/10",
              border: "border-slate-500/20",
              active: filter === "inactive",
              onClick: () => setFilter("inactive"),
            },
          ].map((stat) => (
            <button
              key={stat.label}
              onClick={stat.onClick}
              className={cn(
                "bg-card border rounded-xl p-4 text-left transition-all hover:border-primary/40",
                stat.active ? "border-primary/40 ring-1 ring-primary/20" : "border-border",
                stat.onClick ? "cursor-pointer" : "cursor-default"
              )}
              disabled={!stat.onClick}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">{stat.label}</p>
                  <p className="text-2xl font-bold text-foreground mt-1">{stat.value}</p>
                </div>
                <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center border", stat.bg, stat.border)}>
                  <stat.icon className={cn("w-5 h-5", stat.color)} />
                </div>
              </div>
            </button>
          ))}
        </div>

        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
          <div className="flex flex-1 gap-3 w-full sm:w-auto">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher un flux..."
                className="pl-9 bg-input border-border text-foreground placeholder:text-muted-foreground"
              />
            </div>
            <Select value={filter} onValueChange={(v) => setFilter(v as FilterType)}>
              <SelectTrigger className="w-36 bg-input border-border text-foreground">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-popover border-border">
                <SelectItem value="all">Tous les flux</SelectItem>
                <SelectItem value="active">Actifs</SelectItem>
                <SelectItem value="inactive">Inactifs</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportCsv}
              className="border-border text-foreground hover:bg-accent gap-2"
            >
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">Export CSV</span>
            </Button>
            {canManage && (
              <Button
                size="sm"
                onClick={() => setCreateOpen(true)}
                className="bg-primary hover:bg-primary/90 text-primary-foreground gap-2"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">Créer un flux</span>
                <span className="sm:hidden">Créer</span>
              </Button>
            )}
          </div>
        </div>

        {/* Streams Table */}
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-border flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">
              Flux RTMP{" "}
              <span className="text-muted-foreground font-normal">
                ({filteredStreams.length})
              </span>
            </h2>
            {isLoading && <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />}
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-16">
              <div className="flex items-center gap-3 text-muted-foreground">
                <Loader2 className="w-5 h-5 animate-spin" />
                <span className="text-sm">Chargement des flux...</span>
              </div>
            </div>
          ) : filteredStreams.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
              <Radio className="w-12 h-12 mb-4 opacity-20" />
              <p className="text-sm font-medium">Aucun flux trouvé</p>
              <p className="text-xs mt-1 opacity-70">
                {search ? "Modifiez votre recherche" : "Créez votre premier flux RTMP"}
              </p>
              {canManage && !search && (
                <Button
                  size="sm"
                  onClick={() => setCreateOpen(true)}
                  className="mt-4 bg-primary hover:bg-primary/90 text-primary-foreground gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Créer un flux
                </Button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-border hover:bg-transparent">
                    <TableHead className="text-muted-foreground font-medium">Nom</TableHead>
                    <TableHead className="text-muted-foreground font-medium hidden md:table-cell">
                      Stream Key
                    </TableHead>
                    <TableHead className="text-muted-foreground font-medium">Statut</TableHead>
                    <TableHead className="text-muted-foreground font-medium hidden lg:table-cell">
                      Statistiques
                    </TableHead>
                    <TableHead className="text-muted-foreground font-medium hidden lg:table-cell">
                      URL RTMP
                    </TableHead>
                    <TableHead className="text-muted-foreground font-medium hidden xl:table-cell">
                      Créé le
                    </TableHead>
                    <TableHead className="text-muted-foreground font-medium text-right">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredStreams.map((stream) => (
                    <TableRow
                      key={stream.id}
                      className="border-border hover:bg-accent/30 transition-colors"
                    >
                      <TableCell>
                        <div>
                          <p className="font-medium text-foreground text-sm">{stream.name}</p>
                          {stream.description && (
                            <p className="text-xs text-muted-foreground mt-0.5 truncate max-w-[200px]">
                              {stream.description}
                            </p>
                          )}
                        </div>
                      </TableCell>

                      <TableCell className="hidden md:table-cell">
                        <code className="text-xs font-mono text-primary/80 bg-primary/5 px-2 py-1 rounded border border-primary/10">
                          {stream.streamKey}
                        </code>
                      </TableCell>

                      <TableCell>
                        <StatusBadge status={stream.status} isLive={!!stream.isLive} />
                      </TableCell>

                      <TableCell className="hidden lg:table-cell">
                        <StreamStats
                          isLive={!!stream.isLive}
                          currentViewers={stream.currentViewers}
                          bitrate={stream.bitrate}
                          resolution={stream.resolution ?? undefined}
                          frameRate={stream.frameRate ?? undefined}
                        />
                      </TableCell>

                      <TableCell className="hidden lg:table-cell">
                        <div className="flex items-center gap-2 max-w-xs">
                          <code className="text-xs font-mono text-muted-foreground truncate">
                            {stream.rtmpUrl}
                          </code>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 w-6 p-0 flex-shrink-0 hover:bg-primary/10 hover:text-primary"
                                onClick={() => handleCopyUrl(stream)}
                              >
                                {copiedId === stream.id ? (
                                  <Check className="w-3 h-3 text-emerald-400" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Copier l'URL RTMP</TooltipContent>
                          </Tooltip>
                        </div>
                      </TableCell>

                      <TableCell className="hidden xl:table-cell">
                        <span className="text-xs text-muted-foreground">
                          {new Date(stream.createdAt).toLocaleDateString("fr-FR", {
                            day: "2-digit",
                            month: "2-digit",
                            year: "numeric",
                          })}
                        </span>
                      </TableCell>

                      <TableCell>
                        <div className="flex items-center justify-end gap-1">
                          {/* Copy URL (mobile) */}
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0 lg:hidden hover:bg-primary/10 hover:text-primary"
                                onClick={() => handleCopyUrl(stream)}
                              >
                                {copiedId === stream.id ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Copier URL RTMP</TooltipContent>
                          </Tooltip>

                          {/* History */}
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0 hover:bg-accent text-muted-foreground hover:text-foreground"
                                onClick={() => setHistoryStream({ id: stream.id, name: stream.name })}
                              >
                                <Clock className="w-3.5 h-3.5" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Historique</TooltipContent>
                          </Tooltip>

                          {canManage && (
                            <>
                              {/* Toggle status */}
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className={cn(
                                      "h-8 w-8 p-0",
                                      stream.status === "active"
                                        ? "hover:bg-amber-500/10 hover:text-amber-400 text-muted-foreground"
                                        : "hover:bg-emerald-500/10 hover:text-emerald-400 text-muted-foreground"
                                    )}
                                    onClick={() => toggleMutation.mutate({ id: stream.id })}
                                    disabled={toggleMutation.isPending}
                                  >
                                    {stream.status === "active" ? (
                                      <PowerOff className="w-3.5 h-3.5" />
                                    ) : (
                                      <Power className="w-3.5 h-3.5" />
                                    )}
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  {stream.status === "active" ? "Désactiver" : "Activer"}
                                </TooltipContent>
                              </Tooltip>

                              {/* Edit */}
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-8 w-8 p-0 hover:bg-primary/10 hover:text-primary text-muted-foreground"
                                    onClick={() => setEditStream(stream as Stream)}
                                  >
                                    <Edit2 className="w-3.5 h-3.5" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Modifier</TooltipContent>
                              </Tooltip>

                              {/* Delete (admin only) */}
                              {user?.role === "admin" && (
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-8 w-8 p-0 hover:bg-destructive/10 hover:text-destructive text-muted-foreground"
                                      onClick={() =>
                                        setDeleteStream({ id: stream.id, name: stream.name })
                                      }
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>Supprimer</TooltipContent>
                                </Tooltip>
                              )}
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>

        {/* Footer info */}
        <div className="flex items-center justify-between text-xs text-muted-foreground pb-4">
          <span>
            Serveur RTMP :{" "}
            <code className="text-primary/80 bg-primary/5 px-1.5 py-0.5 rounded">
              rtmp://172.25.57.135/live
            </code>
          </span>
          <span>{filteredStreams.length} flux affichés</span>
        </div>
      </main>

      {/* Modals */}
      <StreamModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSuccess={refetch}
      />
      <StreamModal
        open={!!editStream}
        onClose={() => setEditStream(null)}
        onSuccess={refetch}
        editStream={editStream}
      />
      <DeleteConfirmModal
        open={!!deleteStream}
        onClose={() => setDeleteStream(null)}
        onSuccess={refetch}
        stream={deleteStream}
      />
      <HistoryModal
        open={!!historyStream}
        onClose={() => setHistoryStream(null)}
        stream={historyStream}
      />
    </div>
  );
}
