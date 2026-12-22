import { useState } from "react";
import { profileImageUrl, profileInitials } from "@/lib/api";
import { cn } from "@/lib/utils";

export function ProfileAvatar({
  profile,
  fallbackSrc,
  className,
}: {
  profile: { avatar_url?: string | null; display_name?: string | null; username: string };
  fallbackSrc?: string | null;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const src = profileImageUrl(profile, fallbackSrc);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt=""
        className={cn("object-cover", className)}
        onError={() => setFailed(true)}
      />
    );
  }
  return (
    <div className={cn("flex items-center justify-center bg-muted text-xs font-semibold text-muted-foreground", className)}>
      {profileInitials(profile)}
    </div>
  );
}
