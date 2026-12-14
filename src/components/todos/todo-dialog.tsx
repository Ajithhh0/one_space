"use client";

import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarIcon, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { priorities, todoSchema, type TodoInput } from "@/lib/validations/todo";
import { createTodo, updateTodo } from "@/actions/todos";

export type TodoDialogTodo = {
  id: string;
  title: string;
  notes: string | null;
  priority: TodoInput["priority"];
  dueDate: Date | null;
};

type SavedTodo = TodoDialogTodo & { completed: boolean; createdAt: Date };

function TodoForm({
  todo,
  onSaved,
}: {
  todo: TodoDialogTodo | null;
  onSaved: (todo: SavedTodo) => void;
}) {
  const [datePopoverOpen, setDatePopoverOpen] = useState(false);
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<TodoInput>({
    resolver: zodResolver(todoSchema),
    defaultValues: todo
      ? { title: todo.title, notes: todo.notes ?? "", priority: todo.priority, dueDate: todo.dueDate }
      : { title: "", notes: "", priority: "MEDIUM", dueDate: null },
  });

  async function onSubmit(data: TodoInput) {
    try {
      const saved = todo ? await updateTodo(todo.id, data) : await createTodo(data);
      toast.success(todo ? "To-do updated" : "To-do added");
      onSaved({
        id: saved.id,
        completed: saved.completed,
        createdAt: saved.createdAt,
        title: data.title,
        priority: data.priority,
        notes: data.notes ?? null,
        dueDate: data.dueDate ?? null,
      });
    } catch {
      toast.error("Something went wrong. Please try again.");
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="title">Title</Label>
        <Input id="title" autoFocus defaultValue={todo?.title ?? ""} {...register("title")} />
        {errors.title && <p className="text-sm text-destructive">{errors.title.message}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes">Notes</Label>
        <Textarea id="notes" rows={3} defaultValue={todo?.notes ?? ""} {...register("notes")} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Priority</Label>
          <Controller
            control={control}
            name="priority"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {priorities.map((p) => (
                    <SelectItem key={p} value={p}>
                      {p.charAt(0) + p.slice(1).toLowerCase()}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </div>

        <div className="space-y-2">
          <Label>Due date</Label>
          <Controller
            control={control}
            name="dueDate"
            render={({ field }) => (
              <Popover open={datePopoverOpen} onOpenChange={setDatePopoverOpen}>
                <PopoverTrigger
                  render={
                    <Button
                      type="button"
                      variant="outline"
                      className={cn(
                        "w-full justify-start font-normal",
                        !field.value && "text-muted-foreground",
                      )}
                    />
                  }
                >
                  <CalendarIcon className="size-4" />
                  {field.value ? format(field.value, "PPP") : "No due date"}
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={field.value ?? undefined}
                    onSelect={(date) => {
                      field.onChange(date ?? null);
                      setDatePopoverOpen(false);
                    }}
                    autoFocus
                  />
                </PopoverContent>
              </Popover>
            )}
          />
        </div>
      </div>

      <DialogFooter>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="size-4 animate-spin" />}
          {todo ? "Save changes" : "Add to-do"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function TodoDialog({
  open,
  onOpenChange,
  todo,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  todo: TodoDialogTodo | null;
  onSaved: (todo: SavedTodo) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{todo ? "Edit to-do" : "New to-do"}</DialogTitle>
        </DialogHeader>

        {open && (
          <TodoForm
            key={todo?.id ?? "new"}
            todo={todo}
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
