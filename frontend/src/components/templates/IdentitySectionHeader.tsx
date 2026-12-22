import { cn } from "@/lib/utils";
import { IP, IP_TYPE } from "@/lib/identity-page-tokens";

type Props = {
  eyebrow: string;
  title: string;
  description?: string;
  align?: "left" | "center";
  className?: string;
};

export function IdentitySectionHeader({
  eyebrow,
  title,
  description,
  align = "center",
  className,
}: Props) {
  return (
    <div
      className={cn(
        "max-w-2xl",
        align === "center" && "mx-auto text-center",
        className,
      )}
    >
      <p className={cn(IP_TYPE.eyebrow)} style={{ color: IP.link }}>
        {eyebrow}
      </p>
      <h2 className={cn("mt-4", IP_TYPE.section)} style={{ color: IP.heading }}>
        {title}
      </h2>
      {description && (
        <p className={cn("mt-4", IP_TYPE.body)} style={{ color: IP.body }}>
          {description}
        </p>
      )}
    </div>
  );
}
