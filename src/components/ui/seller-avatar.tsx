import { ShieldCheck } from "lucide-react";

import { cn, getInitials } from "@/lib/utils";

type AvatarSize = "sm" | "md" | "lg" | "xl";

const sizeMap: Record<AvatarSize, { box: string; text: string; badge: string }> = {
  sm: { box: "h-8 w-8 text-[0.65rem]", text: "text-[0.65rem]", badge: "h-3 w-3 -bottom-0.5 -right-0.5" },
  md: { box: "h-11 w-11 text-xs", text: "text-xs", badge: "h-4 w-4 -bottom-0.5 -right-0.5" },
  lg: { box: "h-14 w-14 text-sm", text: "text-sm", badge: "h-5 w-5 -bottom-0.5 -right-0.5" },
  xl: { box: "h-[4.5rem] w-[4.5rem] text-lg", text: "text-lg", badge: "h-5 w-5 bottom-0 right-0" },
};

const palettes = [
  "bg-accent-soft text-accent-strong",
  "bg-signal-soft text-[#0B6E68] dark:text-[#5EEAD4]",
  "bg-warning-soft text-warning",
  "bg-success-soft text-success",
  "bg-[#F3E7DB] text-[#8A5A2B] dark:bg-[#33271A] dark:text-[#D9AE7E]",
  "bg-[#E7EAF6] text-[#4A5A9E] dark:bg-[#20263A] dark:text-[#A9B8F5]",
];

function paletteFor(name: string) {
  let hash = 0;
  for (let index = 0; index < name.length; index += 1) {
    hash = (hash * 31 + name.charCodeAt(index)) % 997;
  }
  return palettes[hash % palettes.length] ?? palettes[0]!;
}

export interface SellerAvatarProps {
  name: string;
  size?: AvatarSize;
  verified?: boolean;
  className?: string;
}

/** Аватар продавца из инициалов с детерминированным цветом. */
export function SellerAvatar({ name, size = "md", verified = false, className }: SellerAvatarProps) {
  const initials = getInitials(name) || "?";
  const palette = paletteFor(name);

  return (
    <span className={cn("relative inline-flex w-fit shrink-0", className)}>
      <span
        aria-hidden="true"
        className={cn(
          "flex items-center justify-center rounded-full font-display font-bold uppercase tracking-tight ring-1 ring-inset ring-border/60",
          sizeMap[size].box,
          sizeMap[size].text,
          palette,
        )}
      >
        {initials}
      </span>
      {verified ? (
        <>
          <span
            aria-hidden="true"
            className={cn(
              "absolute flex items-center justify-center rounded-full border-2 border-surface bg-success text-white",
              sizeMap[size].badge,
            )}
          >
            <ShieldCheck className="h-2.5 w-2.5" strokeWidth={3} />
          </span>
          <span className="sr-only">Проверенный продавец</span>
        </>
      ) : null}
    </span>
  );
}
