"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Pin, PinOff, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { noteColorMap } from "@/components/notes/note-colors";
import { ConfirmDeleteDialog } from "@/components/shared/confirm-delete-dialog";
import { deleteNote, togglePinNote } from "@/actions/notes";
import type { NoteDialogNote } from "@/components/notes/note-dialog";

export function NoteCard({
  note,
  onEdit,
  onDeleted,
  onToggled,
}: {
  note: NoteDialogNote & { updatedAt: Date };
  onEdit: (note: NoteDialogNote) => void;
  onDeleted: (id: string) => void;
  onToggled: (id: string, pinned: boolean) => void;
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      whileHover={{ y: -4 }}
      transition={{ type: "spring", stiffness: 350, damping: 28 }}
      className={cn(
        "group flex h-full flex-col rounded-2xl border border-l-4 bg-card p-4 shadow-sm hover:shadow-lg",
        noteColorMap[note.color].ring,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <h3
          className={cn("cursor-pointer font-semibold", !expanded && "line-clamp-2")}
          onClick={() => setExpanded((v) => !v)}
        >
          {note.title}
        </h3>
        <button
          type="button"
          onClick={async () => {
            const next = !note.pinned;
            await togglePinNote(note.id, next);
            onToggled(note.id, next);
            toast.success(next ? "Pinned" : "Unpinned");
          }}
          className="shrink-0 text-muted-foreground hover:text-primary"
          aria-label={note.pinned ? "Unpin" : "Pin"}
        >
          {note.pinned ? <Pin className="size-4 fill-current" /> : <PinOff className="size-4" />}
        </button>
      </div>

      {note.content && (
        <p
          className={cn(
            "mt-2 flex-1 cursor-pointer whitespace-pre-wrap text-sm text-muted-foreground",
            !expanded && "line-clamp-6",
          )}
          onClick={() => setExpanded((v) => !v)}
        >
          {note.content}
        </p>
      )}

      <div className="mt-4 flex items-center justify-between border-t border-border/60 pt-3">
        <span className="text-xs text-muted-foreground">
          {new Date(note.updatedAt).toLocaleDateString(undefined, {
            month: "short",
            day: "numeric",
          })}
        </span>
        <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
          <Button variant="ghost" size="icon-sm" onClick={() => onEdit(note)} aria-label="Edit">
            <Pencil className="size-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setConfirmOpen(true)}
            aria-label="Delete"
          >
            <Trash2 className="size-3.5" />
          </Button>
        </div>
      </div>

      <ConfirmDeleteDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete this note?"
        description="This note will be permanently removed."
        onConfirm={async () => {
          await deleteNote(note.id);
          toast.success("Note deleted");
          onDeleted(note.id);
        }}
      />
    </motion.div>
  );
}
