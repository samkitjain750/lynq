import { MarketingLayout } from "@/layouts/MarketingLayout";
import { MarketingHero } from "@/components/MarketingHero";
import { BRAND } from "@/lib/branding";
import { BookOpen, BarChart3, Sparkles, Palette, Users, ShieldCheck } from "lucide-react";

const ARTICLES = [
  { icon: Sparkles, title: "10 ways to grow your audience", body: "Tactics that work in 2026 — from short-form video hooks to cross-platform funnels." },
  { icon: BarChart3, title: "Analytics 101", body: "What to look at, what to ignore, and how to turn clicks into conversions." },
  { icon: Palette, title: "Designing a profile people remember", body: "Color theory, contrast and link ordering that converts." },
  { icon: Users, title: "Building a community around your link", body: "Email captures, newsletter funnels and retention loops." },
  { icon: ShieldCheck, title: `Privacy & security on ${BRAND.name}`, body: "Keep your account safe with 2FA, strong passwords and good link hygiene." },
  { icon: BookOpen, title: "From zero to first 1,000 clicks", body: "A complete playbook for new creators getting started." },
];

export default function LearnPage() {
  return (
    <MarketingLayout>
      <MarketingHero
        label="Learn"
        title="Guides & playbooks"
        description={`Tutorials and growth strategies to help you make the most of ${BRAND.name}.`}
      />

      <div className="container mx-auto px-4 py-12 sm:py-16">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {ARTICLES.map((a) => (
            <div
              key={a.title}
              className="lynq-glass rounded-xl border border-border p-6 transition hover:border-primary/30"
            >
              <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg lynq-gradient-bg text-white">
                <a.icon className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-semibold text-foreground">{a.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{a.body}</p>
              <p className="mt-4 text-xs font-medium text-primary">Read article →</p>
            </div>
          ))}
        </div>
      </div>
    </MarketingLayout>
  );
}
