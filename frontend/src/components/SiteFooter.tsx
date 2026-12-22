import { Link } from "react-router-dom";
import { LynqLogo } from "@/components/LynqLogo";
import { BRAND } from "@/lib/branding";

const PRODUCT_LINKS = [
  { to: "/templates", label: "Templates" },
  { to: "/pricing", label: "Pricing" },
  { to: "/learn", label: "Learn" },
];

const LEGAL_LINKS = [
  { to: "/terms", label: "Terms of Service" },
  { to: "/privacy", label: "Privacy Policy" },
  { to: "/cookies", label: "Cookie Policy" },
  { to: "/acceptable-use", label: "Acceptable Use" },
];

const COMPANY_LINKS = [
  { to: "/contact", label: "Contact" },
  { to: "/register", label: "Create account" },
  { to: "/login", label: "Log in" },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-muted/40 text-muted-foreground">
      <div className="container mx-auto px-4 py-14">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2 lg:col-span-1">
            <LynqLogo showWordmark theme="light" />
            <p className="mt-4 max-w-xs text-sm leading-relaxed">
              {BRAND.tagline} Your digital headquarters for links, cards, QR, CRM and analytics.
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-foreground">Product</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              {PRODUCT_LINKS.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className="hover:text-foreground">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-foreground">Company</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              {COMPANY_LINKS.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className="hover:text-foreground">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-foreground">Legal</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              {LEGAL_LINKS.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className="hover:text-foreground">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-border pt-8 text-center text-xs">
          <p>© {new Date().getFullYear()} {BRAND.name}. All rights reserved.</p>
          <p className="mx-auto mt-1 max-w-md text-muted-foreground">
            {BRAND.name} is a digital profile and link management platform operated by House of Print.
          </p>
        </div>
      </div>
    </footer>
  );
}
