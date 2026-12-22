import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api, type Link as LinkType, type SocialLink, type Theme, type User } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import {
  buildSetupSteps,
  SETUP_DISMISS_KEY,
  SETUP_SHARED_KEY,
} from "@/lib/onboarding-tutorial";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Check, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function SetupChecklist({ className }: { className?: string }) {
  const { user } = useAuth();
  const [dismissed, setDismissed] = useState(() => localStorage.getItem(SETUP_DISMISS_KEY) === "1");
  const [shared, setShared] = useState(() => localStorage.getItem(SETUP_SHARED_KEY) === "1");
  const [dialogOpen, setDialogOpen] = useState(false);

  const { data: profile, isLoading: profileLoading } = useQuery({
    queryKey: ["my-profile"],
    queryFn: async () => (await api.get<User>("/users/profile")).data,
    enabled: Boolean(user),
  });

  const { data: links = [], isLoading: linksLoading } = useQuery({
    queryKey: ["links"],
    queryFn: async () => (await api.get<LinkType[]>("/links")).data,
    enabled: Boolean(user),
  });

  const { data: socials = [], isLoading: socialsLoading } = useQuery({
    queryKey: ["socials"],
    queryFn: async () => (await api.get<SocialLink[]>("/socials")).data,
    enabled: Boolean(user),
  });

  const { data: theme, isLoading: themeLoading } = useQuery({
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
  const allDone = completed === total;
  const loaded = !profileLoading && !linksLoading && !socialsLoading && !themeLoading;
  const progress = Math.round((completed / total) * 100);
  const firstIncomplete = steps.find((s) => !s.done);

  useEffect(() => {
    if (!loaded || !allDone) return;
    localStorage.setItem(SETUP_DISMISS_KEY, "1");
    setDismissed(true);
  }, [loaded, allDone]);

  if (dismissed || !user || (loaded && allDone)) return null;

  async function copyProfileUrl() {
    if (!user?.username) return;
    const url = `${window.location.origin}/${user.username}`;
    await navigator.clipboard.writeText(url);
    localStorage.setItem(SETUP_SHARED_KEY, "1");
    setShared(true);
  }

  return (
    <>
      <div className={cn("rounded-xl border bg-card shadow-sm", className)}>
        <button
          type="button"
          onClick={() => setDialogOpen(true)}
          className="w-full rounded-xl p-3 text-left transition hover:bg-muted/40"
        >
          <div className="flex items-center justify-between gap-1">
            <p className="text-sm font-semibold leading-tight">Your setup checklist</p>
            <div className="flex shrink-0 items-center gap-0.5">
              <span className="rounded-full bg-brand/15 px-2 py-0.5 text-[10px] font-semibold text-brand">
                {completed}/{total}
              </span>
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </div>
          </div>

          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-brand transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>

          <p className="mt-1.5 text-[11px] text-muted-foreground">
            {allDone ? "All done!" : `${completed} of ${total} complete`}
          </p>
        </button>

        {!allDone && firstIncomplete && (
          <div className="border-t px-3 pb-3 pt-2">
            {firstIncomplete.id === "share" ? (
              <Button
                size="sm"
                className="h-8 w-full bg-brand text-xs text-brand-foreground hover:bg-brand/90"
                onClick={copyProfileUrl}
              >
                Finish setup
              </Button>
            ) : (
              <Button size="sm" className="h-8 w-full bg-brand text-xs text-brand-foreground hover:bg-brand/90" asChild>
                <Link to={firstIncomplete.to}>Finish setup</Link>
              </Button>
            )}
          </div>
        )}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[85vh] max-w-md overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              Your setup checklist
              <span className="rounded-full bg-brand/15 px-2 py-0.5 text-xs font-semibold text-brand">
                {completed}/{total}
              </span>
            </DialogTitle>
          </DialogHeader>
          <div className="mb-4 mt-1 h-2 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${progress}%` }} />
          </div>
          <Accordion type="single" collapsible defaultValue={firstIncomplete?.id}>
            {steps.map((step) => (
              <AccordionItem key={step.id} value={step.id}>
                <AccordionTrigger className="hover:no-underline">
                  <span className="flex items-center gap-2.5 text-left">
                    <span
                      className={cn(
                        "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
                        step.done ? "border-emerald-500 bg-emerald-500 text-white" : "border-muted-foreground/30",
                      )}
                    >
                      {step.done && <Check className="h-3 w-3" strokeWidth={3} />}
                    </span>
                    <span className={cn("text-sm font-medium", step.done && "text-muted-foreground line-through")}>
                      {step.title}
                    </span>
                  </span>
                </AccordionTrigger>
                {!step.done && (
                  <AccordionContent>
                    <p className="text-sm text-muted-foreground">{step.description}</p>
                    {step.id === "share" ? (
                      <Button className="mt-3 bg-brand text-brand-foreground hover:bg-brand/90" size="sm" onClick={copyProfileUrl}>
                        {step.cta}
                      </Button>
                    ) : (
                      <Button className="mt-3 bg-brand text-brand-foreground hover:bg-brand/90" size="sm" asChild>
                        <Link to={step.to} onClick={() => setDialogOpen(false)}>
                          {step.cta}
                        </Link>
                      </Button>
                    )}
                  </AccordionContent>
                )}
              </AccordionItem>
            ))}
          </Accordion>
        </DialogContent>
      </Dialog>
    </>
  );
}
