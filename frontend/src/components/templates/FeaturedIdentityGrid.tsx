import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Check, Eye } from "lucide-react";
import { PremiumDeviceMockup } from "@/components/templates/PremiumDeviceMockup";
import { descriptionForId, featureTagsFor, previewForTemplateId } from "@/lib/identity-page-data";
import { registerUrlForTemplate } from "@/lib/page-templates";
import { PAGE_TEMPLATES } from "@/lib/page-templates";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { IP, IP_TYPE } from "@/lib/identity-page-tokens";

type Props = {
  ids: readonly string[];
  onPreview: (id: string) => void;
};

export function FeaturedIdentityGrid({ ids, onPreview }: Props) {
  return (
    <div className="grid gap-8 md:grid-cols-2 lg:gap-10 xl:gap-12">
      {ids.map((id, index) => {
        const template = PAGE_TEMPLATES.find((t) => t.id === id);
        if (!template) return null;
        const tags = featureTagsFor(id);
        const desc = descriptionForId(id);

        return (
          <motion.article
            key={id}
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.5, delay: index * 0.06 }}
            className="group flex flex-col overflow-hidden rounded-[20px] border border-slate-200 bg-white shadow-[0_4px_24px_-4px_rgba(15,23,42,0.08)] transition hover:shadow-[0_24px_56px_-12px_rgba(109,74,255,0.12)] sm:rounded-[24px]"
          >
            <div className="relative flex items-center justify-center overflow-hidden border-b border-slate-100 bg-gradient-to-b from-slate-50 to-slate-100/90 px-6 py-8 sm:px-8 sm:py-10">
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(109,74,255,0.07),transparent_70%)]" />
              <PremiumDeviceMockup
                config={previewForTemplateId(id)}
                templateId={id}
                size="featuredCard"
                glow={false}
                className="relative z-10"
              />
            </div>

            <div className="flex flex-1 flex-col p-6 sm:p-8">
              <h3 className={IP_TYPE.card} style={{ color: IP.heading }}>
                {template.name}
              </h3>
              <p className={cn("mt-3", IP_TYPE.body)} style={{ color: IP.body }}>
                {desc}
              </p>
              <ul className="mt-5 space-y-2.5 sm:mt-6">
                {tags.map((tag) => (
                  <li key={tag} className={cn("flex items-center gap-2.5", IP_TYPE.feature)} style={{ color: IP.body }}>
                    <Check className="h-4 w-4 shrink-0" style={{ color: IP.link }} strokeWidth={2.5} />
                    {tag}
                  </li>
                ))}
              </ul>
              <div className="mt-auto grid grid-cols-1 gap-3 pt-6 sm:grid-cols-2 sm:pt-8">
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 rounded-full border-slate-300 text-[15px] font-medium"
                  style={{ color: IP.heading }}
                  onClick={() => onPreview(id)}
                >
                  <Eye className="mr-2 h-4 w-4" />
                  Preview
                </Button>
                <Button
                  asChild
                  className="h-11 rounded-full text-[15px] font-medium"
                  style={{ backgroundColor: IP.link }}
                >
                  <Link to={registerUrlForTemplate(id)}>
                    Use identity
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </div>
          </motion.article>
        );
      })}
    </div>
  );
}
