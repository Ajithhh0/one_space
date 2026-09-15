import { cn } from "@/lib/utils";
import type { Priority } from "@/lib/validations/todo";

const styles: Record<Priority, string> = {
  LOW: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
  MEDIUM: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  HIGH: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
};

const labels: Record<Priority, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
};

export function PriorityBadge({ priority }: { priority: Priority }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
        styles[priority],
      )}
    >
      {labels[priority]}
    </span>
  );
}
