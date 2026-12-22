import { ReactNode } from "react";
import { MarketingLayout } from "@/layouts/MarketingLayout";
import { BRAND } from "@/lib/branding";

type Section = { title: string; body: ReactNode };

type Props = {
  title: string;
  description: string;
  updated: string;
  sections: Section[];
};

export function LegalDocumentPage({ title, description, updated, sections }: Props) {
  return (
    <MarketingLayout mainClassName="container mx-auto max-w-3xl px-4 py-16">
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Legal</p>
      <h1 className="mt-2 text-4xl font-bold tracking-tight text-foreground">{title}</h1>
      <p className="mt-3 text-muted-foreground">{description}</p>
      <p className="mt-2 text-sm text-muted-foreground">Last updated: {updated}</p>

      <div className="mt-12 max-w-none space-y-10">
        {sections.map((section) => (
          <section key={section.title}>
            <h2 className="text-xl font-semibold text-foreground">{section.title}</h2>
            <div className="mt-3 space-y-3 text-sm leading-relaxed text-muted-foreground">{section.body}</div>
          </section>
        ))}
      </div>

      <p className="mt-16 border-t border-border pt-8 text-sm text-muted-foreground">
        {BRAND.name} is a digital profile and link management platform operated by House of Print.
      </p>
    </MarketingLayout>
  );
}
