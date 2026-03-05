import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import { Loader2, Radio } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

interface StreamModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  editStream?: {
    id: number;
    name: string;
    description: string | null;
    status: "active" | "inactive";
  } | null;
}

export function StreamModal({ open, onClose, onSuccess, editStream }: StreamModalProps) {
  const isEdit = !!editStream;
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  useEffect(() => {
    if (editStream) {
      setName(editStream.name);
      setDescription(editStream.description ?? "");
    } else {
      setName("");
      setDescription("");
    }
  }, [editStream, open]);

  const utils = trpc.useUtils();

  const createMutation = trpc.streams.create.useMutation({
    onSuccess: (data) => {
      toast.success(`Flux "${data.name}" créé avec succès`, {
        description: `Stream Key : ${data.streamKey}`,
      });
      utils.streams.list.invalidate();
      onSuccess();
      onClose();
    },
    onError: (err) => {
      toast.error("Erreur lors de la création", { description: err.message });
    },
  });

  const updateMutation = trpc.streams.update.useMutation({
    onSuccess: (data) => {
      toast.success(`Flux "${data?.name}" mis à jour`);
      utils.streams.list.invalidate();
      onSuccess();
      onClose();
    },
    onError: (err) => {
      toast.error("Erreur lors de la modification", { description: err.message });
    },
  });

  const isLoading = createMutation.isPending || updateMutation.isPending;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    if (isEdit && editStream) {
      updateMutation.mutate({
        id: editStream.id,
        name: name.trim(),
        description: description.trim() || null,
      });
    } else {
      createMutation.mutate({
        name: name.trim(),
        description: description.trim() || undefined,
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-md bg-card border-border">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-foreground">
            <Radio className="w-5 h-5 text-primary" />
            {isEdit ? "Modifier le flux" : "Créer un nouveau flux"}
          </DialogTitle>
          <DialogDescription className="text-muted-foreground">
            {isEdit
              ? "Modifiez les informations du flux RTMP."
              : "Renseignez les informations du flux. La stream key sera générée automatiquement."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="stream-name" className="text-foreground">
              Nom du flux <span className="text-destructive">*</span>
            </Label>
            <Input
              id="stream-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="ex: Conférence principale, Studio A..."
              className="bg-input border-border text-foreground placeholder:text-muted-foreground"
              required
              disabled={isLoading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="stream-desc" className="text-foreground">
              Description{" "}
              <span className="text-muted-foreground text-xs">(optionnel)</span>
            </Label>
            <Textarea
              id="stream-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Description du flux, contexte d'utilisation..."
              className="bg-input border-border text-foreground placeholder:text-muted-foreground resize-none"
              rows={3}
              disabled={isLoading}
            />
          </div>

          {!isEdit && (
            <div className="rounded-lg bg-primary/5 border border-primary/10 p-3">
              <p className="text-xs text-muted-foreground">
                <span className="text-primary font-medium">Auto-génération :</span> Une stream key
                unique et une URL RTMP au format{" "}
                <code className="text-primary/80 bg-primary/10 px-1 rounded text-xs">
                  rtmp://172.25.57.135/live/[key]
                </code>{" "}
                seront créées automatiquement.
              </p>
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isLoading}
              className="border-border text-foreground hover:bg-accent"
            >
              Annuler
            </Button>
            <Button
              type="submit"
              disabled={isLoading || !name.trim()}
              className="bg-primary hover:bg-primary/90 text-primary-foreground"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  {isEdit ? "Modification..." : "Création..."}
                </>
              ) : isEdit ? (
                "Enregistrer"
              ) : (
                "Créer le flux"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
