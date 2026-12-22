import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api, type Link as LinkType, type SocialLink, type Theme, type User } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { buildSetupSteps, SETUP_SHARED_KEY } from "@/lib/onboarding-tutorial";
import { startAdminGuidedTour } from "@/hooks/useAdminGuidedTour";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Check, Compass, Sparkles } from "lucide-react";
import { publicSiteHost } from "@/lib/site";
import { cn } from "@/lib/utils";

type Props = {
  welcome?: boolean;
};

export function GettingStartedCard({ welcome }: Props) {
  const { user } = useAuth();
  const [shared] = useState(() => localStorage.getItem(SETUP_SHARED_KEY) === "1");

  const { data: profile } = useQuery({
    queryKey: ["my-profile"],
    queryFn: async () => (await api.get<User>("/users/profile")).data,
    enabled: Boolean(user),
  });

  const { data: links = [] } = useQuery({
    queryKey: ["links"],
    queryFn: async () => (await api.get<LinkType[]>("/links")).data,
    enabled: Boolean(user),
  });

  const { data: socials = [] } = useQuery({
    queryKey: ["socials"],
    queryFn: async () => (await api.get<SocialLink[]>("/socials")).data,
    enabled: Boolean(user),
  });

  const { data: theme } = useQuery({
    queryKey: ["my-theme"],
    queryFn: async () => (await api.get<Theme>("/themes")).data,
    enabled: Boolean(user),
  });

  const steps = useMemo(
    () => buildSetupSteps({ profile, links, socials, theme, shared }),
    [profile, links, socials, theme, shared],
  );

  const completed = steps.filter((s) => s.done).length;
  const total = steps.length;
  const progress = Math.round((completed / total) * 100);
  const allDone = completed === total;
  const nextSteps = steps.filter((s) => !s.done).slice(0, 3);

  if (!user || allDone) return null;

  return (
    <Card
      className={cn(
        "mb-8 overflow-hidden border-primary/20 bg-gradient-to-br from-primary/5 via-card to-card p-6",
        welcome && "ring-2 ring-primary/20",
      )}
    >
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="mb-2 flex items-center gap-2 text-primary">
            <Sparkles className="h-4 w-4" />
            <span className="text-xs font-semibold uppercase tracking-wide">
              {welcome ? "Welcome to LYNQ" : "Getting started"}
            </span>
          </div>
          <h2 className="text-xl font-bold tracking-tight">
            {welcome ? "Let's set up your page" : "Finish your setup"}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {completed} of {total} steps complete — most people finish in under 5 minutes.
          </p>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${progress}%` }} />
          </div>
        </div>
        <div className="flex shrink-0 flex-col gap-2 sm:w-48">
          <Button className="bg-brand text-brand-foreground hover:bg-brand/90" asChild>
            <Link to={startAdminGuidedTour()}>
              <Compass className="mr-2 h-4 w-4" />
              Take the product tour
            </Link>
          </Button>
          {nextSteps[0] && (
            <Button variant="outline" asChild>
              <Link to={nextSteps[0].to}>{nextSteps[0].cta}</Link>
            </Button>
          )}
        </div>
      </div>

      <ul className="mt-6 grid gap-2 sm:grid-cols-3">
        {nextSteps.map((step) => (
          <li key={step.id}>
            <Link
              to={step.to}
              className="flex items-start gap-2.5 rounded-lg border border-border/80 bg-background/80 p-3 text-sm transition hover:border-primary/30 hover:bg-background"
            >
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-muted-foreground/30" />
              <span>
                <span className="font-medium">{step.title}</span>
                <span className="mt-0.5 block text-xs text-muted-foreground line-clamp-2">{step.description}</span>
              </span>
            </Link>
          </li>
        ))}
        {completed > 0 && (
          <li className="flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 text-sm text-emerald-700 dark:text-emerald-400">
            <Check className="h-4 w-4 shrink-0" />
            {completed} step{completed === 1 ? "" : "s"} already done — keep going!
          </li>
        )}
      </ul>

      {user.username && (
        <p className="mt-4 text-xs text-muted-foreground">
          Your page: <span className="font-mono text-foreground">{publicSiteHost()}/{user.username}</span>
        </p>
      )}
    </Card>
  );
}
