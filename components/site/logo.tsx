import Image from "next/image";
import { cn } from "@/lib/utils/cn";

const RATIO = 1376 / 158;

export function Logo({
  variant = "black", height = 22, className,
}: { variant?: "black" | "white"; height?: number; className?: string }) {
  return (
    <Image
      src={variant === "white" ? "/logo-white.png" : "/logo-black.png"}
      alt="Lady Fabrics"
      width={Math.round(height * RATIO)}
      height={height}
      priority
      className={cn("w-auto", className)}
      style={{ height }}
    />
  );
}
