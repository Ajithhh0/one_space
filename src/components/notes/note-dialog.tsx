"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { noteColors, noteSchema, type NoteInput } from "@/lib/validations/note";
import { noteColorMap } from "@/components/notes/note-colors";
import { createNote, updateNote } from "@/actions/notes";

export type NoteDialogNote = {
  id: string;
  title: string;
  content: string;
  color: NoteInput["color"];
  pinned: boolean;
};

type SavedNote = NoteDialogNote & { updatedAt: Date };

function NoteForm({
  note,
  onSaved,
}: {
  note: NoteDialogNote | null;
  onSaved: (note: SavedNote) => void;
}) {
  const [color, setColor] = useState<NoteInput["color"]>(note?.color ?? "default");
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<NoteInput>({
    resolver: zodResolver(noteSchema),
    defaultValues: note
      ? { title: note.title, content: note.content, color: note.color, pinned: note.pinned }
      : { title: "", content: "", color: "default", pinned: false },
  });

  async function onSubmit(data: NoteInput) {
    try {
      const saved = note ? await updateNote(note.id, data) : await createNote(data);
      toast.success(note ? "Note updated" : "Note created");
      onSaved({ id: saved.id, updatedAt: saved.updatedAt, ...data });
    } catch {
      toast.error("Something went wrong. Please try again.");
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="title">Title</Label>
        <Input id="title" autoFocus defaultValue={note?.title ?? ""} {...register("title")} />
        {errors.title && <p className="text-sm text-destructive">{errors.title.message}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="content">Content</Label>
        <Textarea id="content" rows={6} {...register("content")} />
      </div>

      <div className="space-y-2">
        <Label>Color</Label>
        <div className="flex flex-wrap gap-2">
          {noteColors.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={c}
              onClick={() => {
                setValue("color", c);
                setColor(c);
              }}
              className={cn(
                "size-7 rounded-full border-2 transition-transform",
                noteColorMap[c].dot,
                color === c ? "scale-110 border-foreground" : "border-transparent",
              )}
            />
          ))}
        </div>
      </div>

      <DialogFooter>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="size-4 animate-spin" />}
          {note ? "Save changes" : "Create note"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function NoteDialog({
  open,
  onOpenChange,
  note,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  note: NoteDialogNote | null;
  onSaved: (note: SavedNote) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{note ? "Edit note" : "New note"}</DialogTitle>
          <DialogDescription>
            {note ? "Update your note." : "Jot something down — you can format it later."}
          </DialogDescription>
        </DialogHeader>

        {open && (
          <NoteForm
            key={note?.id ?? "new"}
            note={note}
            onSaved={(saved) => {
              onSaved(saved);
              onOpenChange(false);
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
