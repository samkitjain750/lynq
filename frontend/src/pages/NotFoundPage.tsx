import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Home, Search, UserPlus } from "lucide-react";
import { LynqLogo } from "@/components/LynqLogo";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { publicSiteHost } from "@/lib/site";
import { suggestUsernames } from "@/lib/username-suggest";

export type NotFoundVariant = "profile" | "link" | "page";

type Props = {
  variant: NotFoundVariant;
  username?: string;
  linkSlug?: string;
};

export function NotFoundPage({ variant, username, linkSlug }: Props) {
  const host = publicSiteHost();

  const { data: suggestions = [] } = useQuery({
    queryKey: ["username-suggest", username],
    queryFn: async () => {
      const { data } = await api.get<{ profiles: string[] }>("/public/spa-routes");
      return suggestUsernames(username ?? "", data.profiles);
    },
    enabled: variant === "profile" && Boolean(username),
    staleTime: 60_000,
  });

  const title =
    variant === "link"
      ? "Link not found"
      : variant === "profile"
        ? "Profile not found"
        : "Page not found";

  const description =
    variant === "link"
      ? linkSlug && username
        ? `We couldn't find ${host}/${username}/${linkSlug}. It may have been removed or renamed.`
        : "This link doesn't exist or has been removed."
      : variant === "profile" && username
        ? `${host}/${username} isn't on LYNQ yet — or the URL may be misspelled. Usernames are case-sensitive.`
        : "The page you're looking for doesn't exist or has moved.";

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-background px-4 py-16 text-foreground">
      <div className="pointer-events-none absolute inset-0 lynq-hero-glow" />

      <div className="relative z-10 w-full max-w-lg text-center">
        <div className="mb-8 flex justify-center">
          <LynqLogo showWordmark theme="light" />
        </div>

        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">404</p>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground sm:text-base">{description}</p>

        {variant === "profile" && username && (
          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Button asChild variant="brand" size="lg">
              <Link to={`/register?username=${encodeURIComponent(username)}`}>
                <UserPlus className="mr-2 h-4 w-4" />
                Claim {username}
              </Link>
            </Button>
            <Button asChild variant="secondary" size="lg">
              <Link to="/templates">
                <Search className="mr-2 h-4 w-4" />
                Browse templates
              </Link>
            </Button>
          </div>
        )}

        {variant === "link" && username && (
          <div className="mt-6">
            <Button asChild variant="brand" size="lg">
              <Link to={`/${encodeURIComponent(username)}`}>
                View {username}'s profile
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        )}

        {suggestions.length > 0 && (
          <div className="mt-8 rounded-xl border border-border bg-card p-4 text-left">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Did you mean?</p>
            <ul className="mt-2 space-y-1">
              {suggestions.map((name) => (
                <li key={name}>
                  <Link
                    to={`/${encodeURIComponent(name)}`}
                    className="text-sm font-medium text-primary hover:underline"
                  >
                    {host}/{name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-10">
          <Button asChild variant="ghost">
            <Link to="/">
              <Home className="mr-2 h-4 w-4" />
              Back to {host}
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
