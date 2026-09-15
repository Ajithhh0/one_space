"use client";

import { useMemo, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { CheckSquare, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TodoItem } from "@/components/todos/todo-item";
import { TodoDialog, type TodoDialogTodo } from "@/components/todos/todo-dialog";

type Todo = TodoDialogTodo & { completed: boolean };

export function TodosView({ todos }: { todos: Todo[] }) {
  const [filter, setFilter] = useState<"all" | "active" | "completed">("active");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<TodoDialogTodo | null>(null);

  const filtered = useMemo(() => {
    if (filter === "active") return todos.filter((t) => !t.completed);
    if (filter === "completed") return todos.filter((t) => t.completed);
    return todos;
  }, [todos, filter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={filter} onValueChange={(v) => setFilter(v as typeof filter)}>
          <TabsList>
            <TabsTrigger value="active">Active</TabsTrigger>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="completed">Completed</TabsTrigger>
          </TabsList>
        </Tabs>
        <Button
          onClick={() => {
            setEditing(null);
            setDialogOpen(true);
          }}
        >
          <Plus className="size-4" />
          New to-do
        </Button>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border py-20 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <CheckSquare className="size-6" />
          </span>
          <p className="text-sm text-muted-foreground">
            {filter === "completed" ? "Nothing completed yet." : "Nothing here — add a to-do."}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          <AnimatePresence mode="popLayout">
            {filtered.map((todo) => (
              <TodoItem
                key={todo.id}
                todo={todo}
                completed={todo.completed}
                onEdit={(t) => {
                  setEditing(t);
                  setDialogOpen(true);
                }}
              />
            ))}
          </AnimatePresence>
        </div>
      )}

      <TodoDialog open={dialogOpen} onOpenChange={setDialogOpen} todo={editing} />
    </div>
  );
}
