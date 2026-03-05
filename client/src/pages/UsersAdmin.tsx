import { useAuth } from "@/_core/hooks/useAuth";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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
  ArrowLeft,
  Loader2,
  LogOut,
  Radio,
  Search,
  Shield,
  Trash2,
  User,
  Users,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";

type Role = "user" | "moderator" | "admin";

const ROLE_CONFIG: Record<Role, { label: string; color: string; bg: string; border: string; icon: React.ElementType }> = {
  admin: {
    label: "Admin",
    color: "text-red-400",
    bg: "bg-red-500/10",
    border: "border-red-500/20",
    icon: Shield,
  },
  moderator: {
    label: "Modérateur",
    color: "text-amber-400",
    bg: "bg-amber-500/10",
    border: "border-amber-500/20",
    icon: Shield,
  },
  user: {
    label: "Utilisateur",
    color: "text-slate-400",
    bg: "bg-slate-500/10",
    border: "border-slate-500/20",
    icon: User,
  },
};

function RoleBadge({ role }: { role: Role }) {
  const cfg = ROLE_CONFIG[role];
  const Icon = cfg.icon;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border",
        cfg.bg,
        cfg.border,
        cfg.color
      )}
    >
      <Icon className="w-3 h-3" />
      {cfg.label}
    </span>
  );
}

export default function UsersAdmin() {
  const { user, logout } = useAuth();
  const [, navigate] = useLocation();
  const [search, setSearch] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<{ id: number; name: string } | null>(null);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  // Redirect non-admins
  useEffect(() => {
    if (user && user.role !== "admin") {
      navigate("/dashboard");
    }
  }, [user, navigate]);

  const { data: users, isLoading, refetch } = trpc.users.list.useQuery(undefined, {
    enabled: user?.role === "admin",
  });

  const utils = trpc.useUtils();

  const updateRoleMutation = trpc.users.updateRole.useMutation({
    onMutate: ({ id }) => setUpdatingId(id),
    onSuccess: (data) => {
      toast.success(
        `Rôle de ${data?.name ?? "l'utilisateur"} mis à jour : ${ROLE_CONFIG[data?.role as Role]?.label}`
      );
      utils.users.list.invalidate();
      setUpdatingId(null);
    },
    onError: (err) => {
      toast.error("Erreur lors de la mise à jour du rôle", { description: err.message });
      setUpdatingId(null);
    },
  });

  const deleteMutation = trpc.users.delete.useMutation({
    onSuccess: () => {
      toast.success(`Utilisateur "${deleteTarget?.name}" supprimé`);
      utils.users.list.invalidate();
      setDeleteTarget(null);
    },
    onError: (err) => {
      toast.error("Erreur lors de la suppression", { description: err.message });
    },
  });

  const filteredUsers = useMemo(() => {
    if (!users) return [];
    if (!search.trim()) return users;
    const q = search.toLowerCase();
    return users.filter(
      (u) =>
        (u.name ?? "").toLowerCase().includes(q) ||
        (u.email ?? "").toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
    );
  }, [users, search]);

  const stats = useMemo(() => {
    const all = users ?? [];
    return {
      total: all.length,
      admins: all.filter((u) => u.role === "admin").length,
      moderators: all.filter((u) => u.role === "moderator").length,
      users: all.filter((u) => u.role === "user").length,
    };
  }, [users]);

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
                  Gestion des utilisateurs
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate("/dashboard")}
                className="text-muted-foreground hover:text-foreground gap-2"
              >
                <ArrowLeft className="w-4 h-4" />
                <span className="hidden sm:inline">Dashboard</span>
              </Button>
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
      </header>

      <main className="container py-6 space-y-6">
        {/* Page title */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center">
            <Users className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-foreground">Gestion des utilisateurs</h1>
            <p className="text-sm text-muted-foreground">
              Attribuez des rôles et gérez les accès à la plateforme
            </p>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: "Total", value: stats.total, color: "text-blue-400", bg: "bg-blue-500/10", border: "border-blue-500/20" },
            { label: "Admins", value: stats.admins, color: "text-red-400", bg: "bg-red-500/10", border: "border-red-500/20" },
            { label: "Modérateurs", value: stats.moderators, color: "text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/20" },
            { label: "Utilisateurs", value: stats.users, color: "text-slate-400", bg: "bg-slate-500/10", border: "border-slate-500/20" },
          ].map((s) => (
            <div
              key={s.label}
              className={cn("bg-card border rounded-xl p-4", s.border)}
            >
              <p className="text-xs text-muted-foreground">{s.label}</p>
              <p className={cn("text-2xl font-bold mt-1", s.color)}>{s.value}</p>
            </div>
          ))}
        </div>

        {/* Search */}
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher un utilisateur..."
            className="pl-9 bg-input border-border text-foreground placeholder:text-muted-foreground"
          />
        </div>

        {/* Table */}
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-border flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">
              Utilisateurs{" "}
              <span className="text-muted-foreground font-normal">
                ({filteredUsers.length})
              </span>
            </h2>
            {isLoading && <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />}
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-16">
              <div className="flex items-center gap-3 text-muted-foreground">
                <Loader2 className="w-5 h-5 animate-spin" />
                <span className="text-sm">Chargement des utilisateurs...</span>
              </div>
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
              <Users className="w-12 h-12 mb-4 opacity-20" />
              <p className="text-sm font-medium">Aucun utilisateur trouvé</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-border hover:bg-transparent">
                    <TableHead className="text-muted-foreground font-medium">Utilisateur</TableHead>
                    <TableHead className="text-muted-foreground font-medium hidden sm:table-cell">Email</TableHead>
                    <TableHead className="text-muted-foreground font-medium">Rôle actuel</TableHead>
                    <TableHead className="text-muted-foreground font-medium hidden md:table-cell">Inscrit le</TableHead>
                    <TableHead className="text-muted-foreground font-medium hidden lg:table-cell">Dernière connexion</TableHead>
                    <TableHead className="text-muted-foreground font-medium text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredUsers.map((u) => {
                    const isSelf = u.id === user?.id;
                    const isUpdating = updatingId === u.id;

                    return (
                      <TableRow
                        key={u.id}
                        className={cn(
                          "border-border transition-colors",
                          isSelf
                            ? "bg-primary/5 hover:bg-primary/8"
                            : "hover:bg-accent/30"
                        )}
                      >
                        {/* Name */}
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center flex-shrink-0">
                              <span className="text-xs font-semibold text-primary">
                                {(u.name ?? u.email ?? "?").charAt(0).toUpperCase()}
                              </span>
                            </div>
                            <div>
                              <p className="text-sm font-medium text-foreground">
                                {u.name ?? "—"}
                                {isSelf && (
                                  <span className="ml-2 text-xs text-primary/60 font-normal">
                                    (vous)
                                  </span>
                                )}
                              </p>
                              <p className="text-xs text-muted-foreground sm:hidden">
                                {u.email ?? "—"}
                              </p>
                            </div>
                          </div>
                        </TableCell>

                        {/* Email */}
                        <TableCell className="hidden sm:table-cell">
                          <span className="text-sm text-muted-foreground">
                            {u.email ?? "—"}
                          </span>
                        </TableCell>

                        {/* Current role badge */}
                        <TableCell>
                          <RoleBadge role={u.role as Role} />
                        </TableCell>

                        {/* Created at */}
                        <TableCell className="hidden md:table-cell">
                          <span className="text-xs text-muted-foreground">
                            {new Date(u.createdAt).toLocaleDateString("fr-FR", {
                              day: "2-digit",
                              month: "2-digit",
                              year: "numeric",
                            })}
                          </span>
                        </TableCell>

                        {/* Last signed in */}
                        <TableCell className="hidden lg:table-cell">
                          <span className="text-xs text-muted-foreground">
                            {new Date(u.lastSignedIn).toLocaleDateString("fr-FR", {
                              day: "2-digit",
                              month: "2-digit",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </TableCell>

                        {/* Actions */}
                        <TableCell>
                          <div className="flex items-center justify-end gap-2">
                            {/* Role selector */}
                            <div className="relative">
                              {isUpdating && (
                                <div className="absolute inset-0 flex items-center justify-center z-10 bg-card/80 rounded-md">
                                  <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
                                </div>
                              )}
                              <Select
                                value={u.role}
                                onValueChange={(newRole) => {
                                  if (isSelf) {
                                    toast.error("Vous ne pouvez pas modifier votre propre rôle");
                                    return;
                                  }
                                  updateRoleMutation.mutate({
                                    id: u.id,
                                    role: newRole as Role,
                                  });
                                }}
                                disabled={isSelf || isUpdating}
                              >
                                <SelectTrigger
                                  className={cn(
                                    "h-8 w-36 text-xs bg-input border-border text-foreground",
                                    isSelf && "opacity-50 cursor-not-allowed"
                                  )}
                                >
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="bg-popover border-border">
                                  <SelectItem value="user" className="text-xs">
                                    <span className="flex items-center gap-2">
                                      <span className="w-2 h-2 rounded-full bg-slate-400" />
                                      Utilisateur
                                    </span>
                                  </SelectItem>
                                  <SelectItem value="moderator" className="text-xs">
                                    <span className="flex items-center gap-2">
                                      <span className="w-2 h-2 rounded-full bg-amber-400" />
                                      Modérateur
                                    </span>
                                  </SelectItem>
                                  <SelectItem value="admin" className="text-xs">
                                    <span className="flex items-center gap-2">
                                      <span className="w-2 h-2 rounded-full bg-red-400" />
                                      Admin
                                    </span>
                                  </SelectItem>
                                </SelectContent>
                              </Select>
                            </div>

                            {/* Delete button */}
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className={cn(
                                    "h-8 w-8 p-0",
                                    isSelf
                                      ? "opacity-30 cursor-not-allowed"
                                      : "hover:bg-destructive/10 hover:text-destructive text-muted-foreground"
                                  )}
                                  onClick={() => {
                                    if (isSelf) {
                                      toast.error("Vous ne pouvez pas supprimer votre propre compte");
                                      return;
                                    }
                                    setDeleteTarget({ id: u.id, name: u.name ?? u.email ?? String(u.id) });
                                  }}
                                  disabled={isSelf}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>
                                {isSelf ? "Impossible de supprimer votre compte" : "Supprimer"}
                              </TooltipContent>
                            </Tooltip>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </div>

        {/* Role legend */}
        <div className="bg-card border border-border rounded-xl p-4">
          <h3 className="text-sm font-semibold text-foreground mb-3">Permissions par rôle</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {(["admin", "moderator", "user"] as Role[]).map((role) => {
              const cfg = ROLE_CONFIG[role];
              const perms: Record<Role, string[]> = {
                admin: [
                  "Créer des flux RTMP",
                  "Modifier et désactiver des flux",
                  "Supprimer des flux",
                  "Gérer les utilisateurs",
                  "Attribuer des rôles",
                ],
                moderator: [
                  "Créer des flux RTMP",
                  "Modifier et désactiver des flux",
                  "Consulter l'historique",
                  "Exporter en CSV",
                ],
                user: [
                  "Consulter les flux actifs",
                  "Copier les URLs RTMP",
                  "Consulter l'historique",
                  "Exporter en CSV",
                ],
              };
              return (
                <div
                  key={role}
                  className={cn("rounded-lg p-3 border", cfg.bg, cfg.border)}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <RoleBadge role={role} />
                  </div>
                  <ul className="space-y-1">
                    {perms[role].map((p) => (
                      <li key={p} className="text-xs text-muted-foreground flex items-center gap-1.5">
                        <span className={cn("w-1 h-1 rounded-full flex-shrink-0", cfg.color.replace("text-", "bg-"))} />
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      </main>

      {/* Delete confirmation dialog */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(v) => !v && setDeleteTarget(null)}>
        <AlertDialogContent className="bg-card border-border">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-foreground">
              <Trash2 className="w-5 h-5 text-destructive" />
              Supprimer l'utilisateur
            </AlertDialogTitle>
            <AlertDialogDescription className="text-muted-foreground">
              Êtes-vous sûr de vouloir supprimer l'utilisateur{" "}
              <span className="font-semibold text-foreground">"{deleteTarget?.name}"</span> ?
              <br />
              Cette action est irréversible. L'utilisateur perdra immédiatement l'accès à la
              plateforme.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => setDeleteTarget(null)}
              className="border-border text-foreground hover:bg-accent bg-transparent"
            >
              Annuler
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteTarget && deleteMutation.mutate({ id: deleteTarget.id })}
              disabled={deleteMutation.isPending}
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
            >
              {deleteMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Suppression...
                </>
              ) : (
                "Supprimer"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
