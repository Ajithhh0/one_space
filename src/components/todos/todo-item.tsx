"use client";

import { useState, useTransition } from "react";
import { motion } from "framer-motion";
import { CalendarIcon, Pencil, Trash2 } from "lucide-react";
import { format, isPast, isToday } from "date-fns";
import { toast } from "sonner";

import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { PriorityBadge } from "@/components/todos/priority-badge";
import { ConfirmDeleteDialog } from "@/components/shared/confirm-delete-dialog";
import { deleteTodo, toggleTodo } from "@/actions/todos";
import type { TodoDialogTodo } from "@/components/todos/todo-dialog";

export function TodoItem({
  todo,
  completed,
  onEdit,
  onDeleted,
  onToggled,
}: {
  todo: TodoDialogTodo;
  completed: boolean;
  onEdit: (todo: TodoDialogTodo) => void;
  onDeleted: (id: string) => void;
  onToggled: (id: string, completed: boolean) => void;
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const overdue = todo.dueDate && !completed && isPast(todo.dueDate) && !isToday(todo.dueDate);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      className="glass group flex items-start gap-3 rounded-xl p-3.5"
    >
      <Checkbox
        checked={completed}
        disabled={pending}
        onCheckedChange={(checked) =>
          startTransition(async () => {
            const next = checked === true;
            await toggleTodo(todo.id, next);
            onToggled(todo.id, next);
          })
        }
        className="mt-0.5"
        aria-label="Toggle complete"
      />

      <div className="min-w-0 flex-1">
        <p className={cn("truncate font-medium", completed && "text-muted-foreground line-through")}>
          {todo.title}
        </p>
        {todo.notes && (
          <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">{todo.notes}</p>
        )}
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <PriorityBadge priority={todo.priority} />
          {todo.dueDate && (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground",
                overdue && "bg-destructive/10 text-destructive",
              )}
            >
              <CalendarIcon className="size-3" />
              {format(todo.dueDate, "MMM d")}
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
        <Button variant="ghost" size="icon-sm" onClick={() => onEdit(todo)} aria-label="Edit">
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

      <ConfirmDeleteDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete this to-do?"
        onConfirm={async () => {
          await deleteTodo(todo.id);
          toast.success("To-do deleted");
          onDeleted(todo.id);
        }}
      />
    </motion.div>
  );
}
