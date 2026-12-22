import { useEffect } from "react";
import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api, type ProfileSection } from "@/lib/api";
import { ProfilePreview } from "@/components/ProfilePreview";
import { ProfileMobileLayout } from "@/components/ProfileMobileLayout";
import { THEME_DEFAULTS } from "@/lib/theme-styles";
import { NotFoundPage } from "@/pages/NotFoundPage";

export default function PublicProfilePage() {
  const { username } = useParams<{ username: string }>();

  const { data, isLoading, isError } = useQuery({
    queryKey: ["public-profile", username],
    queryFn: async () => {
      const { data } = await api.get(`/public/profile/${username}`);
      return data as {
        profile: { id: string; username: string; display_name: string | null; bio: string | null; avatar_url: string | null; verified: boolean };
        links: Array<{ id: string; title: string; url: string; thumbnail: string | null; thumbnail_fit?: "cover" | "contain"; maps_display?: "embed" | "button"; slug: string | null; featured: boolean }>;
        socials: Array<{ id: string; platform: string; url: string }>;
        theme: Record<string, string | number | boolean | null> | null;
        crm: { enabled: boolean } | null;
        contact_card: { enabled: boolean } | null;
        sections?: ProfileSection[];
        showcase_qr?: { id: string; design_json: string; caption?: string | null } | null;
      };
    },
    enabled: Boolean(username),
  });

  useEffect(() => {
    if (username && data?.profile) {
      api.post(`/public/track/view/${username}`).catch(() => {});
    }
  }, [username, data?.profile]);

  if (isLoading) {
    return <div className="flex min-h-screen items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-2 border-brand border-t-transparent" /></div>;
  }
  if (isError || !data || !username) {
    return <NotFoundPage variant="profile" username={username} />;
  }

  const { profile, links, socials, theme, crm, contact_card, sections, showcase_qr } = data;
  const t = { ...THEME_DEFAULTS, show_footer: true as boolean | undefined, ...theme };
  const showFooter = theme?.show_footer !== false;

  async function shareProfile() {
    const url = `${window.location.origin}/${username}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: profile.display_name ?? username, url });
        return;
      } catch {
        /* fall through */
      }
    }
    await navigator.clipboard.writeText(url);
  }

  return (
    <ProfileMobileLayout
      theme={t}
      onShare={shareProfile}
      desktopChrome
      username={username}
      showcaseQr={showcase_qr}
    >
      <ProfilePreview
        profile={profile}
        links={links ?? []}
        socials={socials}
        theme={t}
        crm={crm}
        contactCard={contact_card}
        showFooter={showFooter}
        username={username}
        embedded
        onLinkClick={(id) => api.post(`/public/track/click/${id}`).catch(() => {})}
        sections={sections}
      />
    </ProfileMobileLayout>
  );
}
