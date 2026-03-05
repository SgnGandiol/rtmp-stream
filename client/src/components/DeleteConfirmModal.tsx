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
import { trpc } from "@/lib/trpc";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";

interface DeleteConfirmModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  stream: { id: number; name: string } | null;
}

export function DeleteConfirmModal({
  open,
  onClose,
  onSuccess,
  stream,
}: DeleteConfirmModalProps) {
  const utils = trpc.useUtils();

  const deleteMutation = trpc.streams.delete.useMutation({
    onSuccess: () => {
      toast.success(`Flux "${stream?.name}" supprimé`);
      utils.streams.list.invalidate();
      onSuccess();
      onClose();
    },
    onError: (err) => {
      toast.error("Erreur lors de la suppression", { description: err.message });
    },
  });

  return (
    <AlertDialog open={open} onOpenChange={(v) => !v && onClose()}>
      <AlertDialogContent className="bg-card border-border">
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2 text-foreground">
            <Trash2 className="w-5 h-5 text-destructive" />
            Supprimer le flux
          </AlertDialogTitle>
          <AlertDialogDescription className="text-muted-foreground">
            Êtes-vous sûr de vouloir supprimer le flux{" "}
            <span className="font-semibold text-foreground">"{stream?.name}"</span> ?
            <br />
            Cette action est irréversible. La stream key sera définitivement invalidée.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel
            onClick={onClose}
            className="border-border text-foreground hover:bg-accent bg-transparent"
          >
            Annuler
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={() => stream && deleteMutation.mutate({ id: stream.id })}
            disabled={deleteMutation.isPending}
            className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
          >
            {deleteMutation.isPending ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Suppression...
              </>
            ) : (
              "Supprimer définitivement"
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
