import Image from "next/image";
import { cn } from "@/lib/utils";

export function Logo({
  size = 32,
  showText = true,
  className,
}: {
  size?: number;
  showText?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("flex items-center gap-2 font-semibold tracking-tight", className)}>
      <Image
        src="/logo_light.png"
        alt="One Space"
        width={size}
        height={size}
        className="shrink-0 dark:hidden"
        priority
      />
      <Image
        src="/logo_dark.png"
        alt="One Space"
        width={size}
        height={size}
        className="hidden shrink-0 dark:block"
        priority
      />
      {showText && "One Space"}
    </span>
  );
}
