import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import { Eye, EyeOff, KeyRound, Loader2, Lock, Radio, Shield, Wifi } from "lucide-react";
import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";

type Tab = "oauth" | "local";

export default function Login() {
  const { isAuthenticated, loading, refresh } = useAuth();
  const [, navigate] = useLocation();
  const [tab, setTab] = useState<Tab>("local");
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const utils = trpc.useUtils();
  const loginUrl = getLoginUrl();

  useEffect(() => {
    if (!loading && isAuthenticated) {
      navigate("/dashboard");
    }
  }, [isAuthenticated, loading, navigate]);

  const loginMutation = trpc.auth.loginLocal.useMutation({
    onSuccess: async (data) => {
      toast.success(`Bienvenue, ${data.user.name ?? data.user.email ?? "Admin"} !`, {
        description: `Connecté en tant que ${data.user.role}`,
      });
      // Refresh auth state then navigate
      await refresh?.();
      navigate("/dashboard");
    },
    onError: (err) => {
      toast.error("Échec de la connexion", { description: err.message });
      // Invalidate auth cache to ensure fresh state
      utils.auth.me.invalidate();
    },
  });

  const handleLocalLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!login.trim() || !password.trim()) return;
    loginMutation.mutate({ login: login.trim(), password });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex items-center gap-3 text-muted-foreground">
          <Loader2 className="w-5 h-5 animate-spin text-primary" />
          <span className="text-sm">Chargement...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background grid */}
      <div
        className="absolute inset-0 opacity-[0.03] pointer-events-none"
        style={{
          backgroundImage: `linear-gradient(oklch(0.62 0.2 250) 1px, transparent 1px),
            linear-gradient(90deg, oklch(0.62 0.2 250) 1px, transparent 1px)`,
          backgroundSize: "40px 40px",
        }}
      />
      {/* Glow */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-primary/5 rounded-full blur-3xl pointer-events-none" />

      <div className="relative w-full max-w-md">
        {/* Logo & Brand */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 border border-primary/20 mb-4 shadow-lg shadow-primary/10">
            <Radio className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">
            RTMP Stream Manager
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Plateforme de gestion de flux multi-live
          </p>
        </div>

        {/* Card */}
        <div className="bg-card border border-border rounded-xl shadow-2xl overflow-hidden">
          {/* Tabs */}
          <div className="flex border-b border-border">
            <button
              onClick={() => setTab("local")}
              className={cn(
                "flex-1 flex items-center justify-center gap-2 py-3.5 text-sm font-medium transition-colors",
                tab === "local"
                  ? "bg-primary/10 text-primary border-b-2 border-primary"
                  : "text-muted-foreground hover:text-foreground hover:bg-accent/30"
              )}
            >
              <KeyRound className="w-4 h-4" />
              Connexion locale
            </button>
            <button
              onClick={() => setTab("oauth")}
              className={cn(
                "flex-1 flex items-center justify-center gap-2 py-3.5 text-sm font-medium transition-colors",
                tab === "oauth"
                  ? "bg-primary/10 text-primary border-b-2 border-primary"
                  : "text-muted-foreground hover:text-foreground hover:bg-accent/30"
              )}
            >
              <Wifi className="w-4 h-4" />
              OAuth Manus
            </button>
          </div>

          <div className="p-8">
            {/* ── Local login tab ── */}
            {tab === "local" && (
              <form onSubmit={handleLocalLogin} className="space-y-5">
                <div className="space-y-1.5">
                  <h2 className="text-base font-semibold text-foreground">
                    Connexion par identifiants
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Utilisez le compte administrateur local ou vos identifiants personnels.
                  </p>
                </div>

                {/* Default credentials hint */}
                <div className="flex items-start gap-3 bg-primary/5 border border-primary/15 rounded-lg p-3">
                  <Shield className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                  <div className="text-xs text-muted-foreground">
                    <span className="font-semibold text-foreground">Compte admin par défaut</span>
                    <br />
                    Login :{" "}
                    <code className="bg-primary/10 text-primary px-1 rounded">admin</code>
                    {"  "}/ Mot de passe :{" "}
                    <code className="bg-primary/10 text-primary px-1 rounded">admin</code>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="login" className="text-sm text-foreground">
                      Login
                    </Label>
                    <Input
                      id="login"
                      type="text"
                      placeholder="admin"
                      value={login}
                      onChange={(e) => setLogin(e.target.value)}
                      autoComplete="username"
                      disabled={loginMutation.isPending}
                      className="bg-input border-border text-foreground placeholder:text-muted-foreground focus-visible:ring-primary"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="password" className="text-sm text-foreground">
                      Mot de passe
                    </Label>
                    <div className="relative">
                      <Input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        autoComplete="current-password"
                        disabled={loginMutation.isPending}
                        className="bg-input border-border text-foreground placeholder:text-muted-foreground focus-visible:ring-primary pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                        tabIndex={-1}
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-medium"
                  disabled={loginMutation.isPending || !login.trim() || !password.trim()}
                >
                  {loginMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Connexion en cours...
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4 mr-2" />
                      Se connecter
                    </>
                  )}
                </Button>
              </form>
            )}

            {/* ── OAuth tab ── */}
            {tab === "oauth" && (
              <div className="space-y-6">
                <div className="space-y-1.5">
                  <h2 className="text-base font-semibold text-foreground">
                    Connexion via Manus OAuth
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Authentifiez-vous avec votre compte Manus pour accéder au tableau de bord.
                  </p>
                </div>

                <div className="space-y-3">
                  {[
                    { icon: "🎬", text: "Gestion des flux RTMP en temps réel" },
                    { icon: "🔑", text: "Génération automatique des stream keys" },
                    { icon: "📊", text: "Dashboard de monitoring complet" },
                  ].map((item) => (
                    <div
                      key={item.text}
                      className="flex items-center gap-3 text-sm text-muted-foreground"
                    >
                      <span className="text-base">{item.icon}</span>
                      <span>{item.text}</span>
                    </div>
                  ))}
                </div>

                <a
                  href={loginUrl || "#"}
                  onClick={(e) => {
                    if (!loginUrl) {
                      e.preventDefault();
                      toast.error("OAuth non configuré", {
                        description: "Veuillez configurer les variables VITE_APP_ID et VITE_OAUTH_PORTAL_URL",
                      });
                    }
                  }}
                  className={cn(
                    "flex items-center justify-center gap-2 w-full font-medium py-3 px-4 rounded-lg transition-colors duration-200",
                    loginUrl
                      ? "bg-primary hover:bg-primary/90 text-primary-foreground"
                      : "bg-muted text-muted-foreground cursor-not-allowed"
                  )}
                >
                  <Wifi className="w-4 h-4" />
                  Se connecter avec Manus
                </a>

                <p className="text-xs text-center text-muted-foreground">
                  Accès sécurisé — Authentification OAuth 2.0
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <p className="text-center text-xs text-muted-foreground mt-6">
          RTMP Stream Manager v1.0 — Serveur :{" "}
          <code className="text-primary/80">rtmp://172.25.57.135/live</code>
        </p>
      </div>
    </div>
  );
}
