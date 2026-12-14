"use client";

import { useMemo, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { NotebookPen, Plus, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NoteCard } from "@/components/notes/note-card";
import { NoteDialog, type NoteDialogNote } from "@/components/notes/note-dialog";

type Note = NoteDialogNote & { updatedAt: Date };

function sortNotes(list: Note[]) {
  return [...list].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });
}

export function NotesView({ notes: initialNotes }: { notes: Note[] }) {
  const [notes, setNotes] = useState(initialNotes);
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<NoteDialogNote | null>(null);

  function handleSaved(note: Note) {
    setNotes((prev) => {
      const exists = prev.some((n) => n.id === note.id);
      return sortNotes(exists ? prev.map((n) => (n.id === note.id ? note : n)) : [note, ...prev]);
    });
  }

  function handleDeleted(id: string) {
    setNotes((prev) => prev.filter((n) => n.id !== id));
  }

  function handleToggled(id: string, pinned: boolean) {
    setNotes((prev) => sortNotes(prev.map((n) => (n.id === id ? { ...n, pinned } : n))));
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return notes;
    return notes.filter(
      (n) => n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q),
    );
  }, [notes, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search notes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setDialogOpen(true);
          }}
        >
          <Plus className="size-4" />
          New note
        </Button>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border py-20 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <NotebookPen className="size-6" />
          </span>
          <p className="text-sm text-muted-foreground">
            {notes.length === 0 ? "No notes yet — create your first one." : "No notes match your search."}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {filtered.map((note) => (
              <NoteCard
                key={note.id}
                note={note}
                onEdit={(n) => {
                  setEditing(n);
                  setDialogOpen(true);
                }}
                onDeleted={handleDeleted}
                onToggled={handleToggled}
              />
            ))}
          </AnimatePresence>
        </div>
      )}

      <NoteDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        note={editing}
        onSaved={handleSaved}
      />
    </div>
  );
}
