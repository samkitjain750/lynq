import { Link } from "react-router-dom";
import { Sparkles, Star } from "lucide-react";
import type { PageTemplate } from "@/lib/page-templates";
import { registerUrlForTemplate } from "@/lib/page-templates";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Props = {
  template: PageTemplate;
  compact?: boolean;
};

export function PageTemplateCard({ template, compact = false }: Props) {
  const example =
    template.exampleSlug ? `ly-nq.it/${template.exampleSlug}` : `ly-nq.it/yourname`;

  return (
    <article
      className={cn(
        "lynq-glass flex h-full flex-col overflow-hidden rounded-xl border border-border transition hover:border-primary/30 hover:shadow-md",
        template.recommended &&
          "border-primary/25 bg-gradient-to-br from-[#eef4ff] via-white to-[#f8fafc] ring-1 ring-primary/15",
        template.launch && !template.recommended && "ring-1 ring-primary/15",
      )}
    >
      <div className="border-b border-border bg-muted/30 px-5 py-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-semibold text-foreground">{template.name}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{template.tagline}</p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            {template.recommended && (
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-sky-700">
                <Sparkles className="h-3 w-3" /> Recommended
              </span>
            )}
            {template.launch && !template.recommended && (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">
                <Star className="h-3 w-3" /> Launch
              </span>
            )}
            {template.proOnly && (
              <span className="inline-flex items-center gap-1 rounded-full bg-violet-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-violet-600">
                <Sparkles className="h-3 w-3" /> Pro
              </span>
            )}
            {template.exclusive && (
              <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-700">
                HoP
              </span>
            )}
          </div>
        </div>
        {!compact && (
          <p className="mt-2 font-mono text-[11px] text-muted-foreground/80">{example}</p>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Sections</p>
        <ul className="mt-2 flex-1 space-y-1.5">
          {template.sections.map((section) => (
            <li key={section} className="flex items-center gap-2 text-sm text-foreground/90">
              <span className="h-1 w-1 shrink-0 rounded-full bg-primary/60" />
              {section}
            </li>
          ))}
        </ul>
        <Button asChild size="sm" variant={template.launch ? "brand" : "secondary"} className="mt-5 w-full">
          <Link to={registerUrlForTemplate(template.id)}>Use this identity</Link>
        </Button>
      </div>
    </article>
  );
}
