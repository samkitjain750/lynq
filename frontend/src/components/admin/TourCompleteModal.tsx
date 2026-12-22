import { useEffect } from "react";
import { createPortal } from "react-dom";
import { Link, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { ADMIN_TOUR_DONE_KEY } from "@/lib/onboarding-tutorial";
import { cleanupTourDriver } from "@/lib/tour-cleanup";
import { publicSiteHost } from "@/lib/site";
import { Button } from "@/components/ui/button";
import { Sparkles, ExternalLink, Palette, QrCode } from "lucide-react";

export function TourCompleteModal() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const open = searchParams.get("tour") === "1" && searchParams.get("step") === "finish";

  useEffect(() => {
    if (!open) return;
    cleanupTourDriver();
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  function close() {
    cleanupTourDriver();
    localStorage.setItem(ADMIN_TOUR_DONE_KEY, "1");
    const next = new URLSearchParams(searchParams);
    next.delete("tour");
    next.delete("step");
    setSearchParams(next, { replace: true });
  }

  const pageUrl = user?.username ? `/${user.username}` : null;

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 z-[200000] bg-[#070b14]/75 backdrop-blur-[3px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={close}
          />
          <motion.div
            className="pointer-events-none fixed inset-0 z-[200001] flex items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="tour-complete-title"
              className="pointer-events-auto w-full max-w-md overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xl"
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ type: "spring", damping: 28, stiffness: 360 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="bg-gradient-to-br from-brand/10 via-violet-500/5 to-transparent px-6 pb-2 pt-8 text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand/15 text-brand">
                  <Sparkles className="h-7 w-7" />
                </div>
                <h2 id="tour-complete-title" className="text-2xl font-bold tracking-tight">
                  You&apos;re ready
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Your LYNQ page is ready to share.
                </p>
              </div>

              <div className="space-y-2 px-6 py-5">
                {pageUrl && (
                  <Button className="h-11 w-full bg-brand text-brand-foreground hover:bg-brand/90" asChild>
                    <a href={pageUrl} target="_blank" rel="noreferrer" onClick={close}>
                      <ExternalLink className="mr-2 h-4 w-4" />
                      Open my page
                    </a>
                  </Button>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="outline" className="h-10" asChild>
                    <Link to="/admin/design" onClick={close}>
                      <Palette className="mr-1.5 h-4 w-4" />
                      Customize
                    </Link>
                  </Button>
                  <Button variant="outline" className="h-10" asChild>
                    <Link to="/admin/qr-studio" onClick={close}>
                      <QrCode className="mr-1.5 h-4 w-4" />
                      Create QR
                    </Link>
                  </Button>
                </div>
              </div>

              <div className="border-t bg-muted/30 px-6 py-4 text-center">
                <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={close}>
                  Start building
                </Button>
                {user?.username && (
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    {publicSiteHost()}/{user.username}
                  </p>
                )}
                <p className="mt-2 text-[11px] text-muted-foreground">
                  Explore anytime from Settings → Product tour
                </p>
              </div>
            </motion.div>
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body,
  );
}
