import { cn } from "@/lib/utils";
import type { IdentityPreviewConfig } from "@/lib/identity-gallery";

type Props = {
  config: IdentityPreviewConfig;
  className?: string;
  size?: "sm" | "md" | "lg";
  glassButtons?: boolean;
};

export function IdentityPhonePreview({ config, className, size = "md", glassButtons }: Props) {
  const frame =
    size === "lg"
      ? "w-[220px] rounded-[2rem] border-[6px] p-2"
      : size === "sm"
        ? "w-[120px] rounded-[1.25rem] border-[4px] p-1"
        : "w-[168px] rounded-[1.75rem] border-[5px] p-1.5";

  const screenPad = size === "lg" ? "px-3 py-4" : size === "sm" ? "px-1.5 py-2" : "px-2.5 py-3";
  const avatar =
    size === "lg" ? "h-12 w-12" : size === "sm" ? "h-6 w-6" : "h-9 w-9";
  const nameText = size === "lg" ? "text-[11px]" : size === "sm" ? "text-[6px]" : "text-[8px]";
  const handleText = size === "lg" ? "text-[9px]" : size === "sm" ? "text-[5px]" : "text-[7px]";
  const linkText = size === "lg" ? "text-[8px] py-2" : size === "sm" ? "text-[5px] py-1" : "text-[6px] py-1.5";
  const gap = size === "lg" ? "gap-1.5" : size === "sm" ? "gap-0.5" : "gap-1";
  const notch = size === "sm" ? "h-1 w-8" : "h-1.5 w-12";

  const useGlass = glassButtons ?? config.buttonBg.includes("rgba");

  return (
    <div
      className={cn(
        "relative shrink-0 border-foreground/90 bg-foreground/90 shadow-2xl",
        frame,
        className,
      )}
      aria-hidden
    >
      <div
        className={cn("relative flex h-full min-h-0 flex-col overflow-hidden rounded-[1.35rem]", screenPad)}
        style={{ background: config.bg, color: config.textColor }}
      >
        <div className={cn("mx-auto rounded-full bg-black/20", notch)} />
        <div className="mt-2 flex flex-col items-center text-center">
          <div
            className={cn("rounded-full shadow-inner", avatar)}
            style={{ background: config.avatarGradient }}
          />
          <p className={cn("mt-1.5 font-bold leading-tight", nameText)}>{config.displayName}</p>
          <p className={cn("opacity-70", handleText)}>{config.handle}</p>
        </div>
        <div className={cn("mt-2 flex flex-1 flex-col", gap)}>
          {config.links.map((label) => (
            <div
              key={label}
              className={cn(
                "truncate rounded-full text-center font-semibold leading-none backdrop-blur-sm",
                linkText,
                useGlass && "border border-white/20",
              )}
              style={{
                background: config.buttonBg,
                color: config.buttonText,
              }}
            >
              {label}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
