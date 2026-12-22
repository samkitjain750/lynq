import { useEffect } from "react";
import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { extractEmailFromLink, resolvePublicLinkUrl, tryOpenGmailApp } from "@/lib/email-link";
import { NotFoundPage } from "@/pages/NotFoundPage";

/** Tracked redirect for shared /:username/:slug URLs — goes straight to the destination like Linktree. */
export default function PublicLinkPage() {
  const { username, linkSlug } = useParams<{ username: string; linkSlug: string }>();

  const { data, isLoading, isError } = useQuery({
    queryKey: ["public-link", username, linkSlug],
    queryFn: async () => {
      const { data } = await api.get(`/public/profile/${username}/link/${linkSlug}`);
      return data as {
        link: { id: string; url: string };
      };
    },
    enabled: Boolean(username && linkSlug),
  });

  useEffect(() => {
    if (!data?.link?.url) return;
    const destination = resolvePublicLinkUrl(data.link.url);
    const email = extractEmailFromLink(data.link.url);
    api.post(`/public/track/click/${data.link.id}`).catch(() => {});
    if (email && tryOpenGmailApp(email, destination)) return;
    window.location.replace(destination);
  }, [data?.link?.id, data?.link?.url]);

  if (isLoading || data?.link?.url) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background px-4 text-center text-foreground">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        <p className="text-sm text-muted-foreground">Redirecting…</p>
      </div>
    );
  }

  if (isError || !data) {
    return <NotFoundPage variant="link" username={username} linkSlug={linkSlug} />;
  }

  return null;
}
