import { useEffect, useRef } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { driver, type DriveStep, type Driver } from "driver.js";
import "driver.js/dist/driver.css";
import {
  ADMIN_TOUR_DONE_KEY,
  TOUR_PROMPT_DISMISSED_KEY,
  TOUR_SKIPPED_KEY,
  buildTourStepUrl,
  findTourStep,
  getAdjacentTourStep,
  getSpotlightStepIndex,
  getSpotlightTourSteps,
  pickPopoverSide,
  resolveGuidedTourSteps,
  resolveRuntimeTourStep,
  resolveTourElement,
  type TourStepDef,
} from "@/lib/onboarding-tutorial";
import { usePlatformFeatures } from "@/contexts/PlatformFeaturesContext";
import { cleanupTourDriver } from "@/lib/tour-cleanup";

const POPOVER_CLASS = "lynq-coachmark";
const BODY_TOUR_CLASS = "lynq-tour-active";

function isMobileViewport() {
  return window.matchMedia("(max-width: 767px)").matches;
}

function waitForElement(selector: string, timeoutMs = 5000): Promise<boolean> {
  return new Promise((resolve) => {
    const started = Date.now();
    const tick = () => {
      if (resolveTourElement(selector)) {
        resolve(true);
        return;
      }
      if (Date.now() - started >= timeoutMs) {
        resolve(false);
        return;
      }
      requestAnimationFrame(tick);
    };
    tick();
  });
}

function findScrollParent(el: HTMLElement): HTMLElement | null {
  let parent = el.parentElement;
  while (parent) {
    const style = window.getComputedStyle(parent);
    if (/auto|scroll/.test(style.overflowY) && parent.scrollHeight > parent.clientHeight + 1) {
      return parent;
    }
    parent = parent.parentElement;
  }
  return null;
}

function scrollTargetIntoView(element: Element | undefined) {
  if (!element || element === document.body) return;
  const el = element as HTMLElement;
  const edge = isMobileViewport() ? 120 : 80;
  const scrollParent = findScrollParent(el);

  if (scrollParent) {
    const parentRect = scrollParent.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    const nextTop = elRect.top - parentRect.top + scrollParent.scrollTop - edge;
    scrollParent.scrollTo({ top: Math.max(0, nextTop), behavior: "smooth" });
    return;
  }

  const top = el.getBoundingClientRect().top + window.scrollY - edge;
  window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
}

function setTourBodyActive(active: boolean) {
  document.documentElement.classList.toggle(BODY_TOUR_CLASS, active);
  document.body.classList.toggle(BODY_TOUR_CLASS, active);
}

function buildDescription(step: TourStepDef): string {
  return step.description;
}

function renderWelcomeIllustration(wrapper: HTMLElement) {
  wrapper.querySelector(".lynq-coachmark-illustration")?.remove();

  const illustration = document.createElement("div");
  illustration.className = "lynq-coachmark-illustration";
  illustration.setAttribute("aria-hidden", "true");
  illustration.innerHTML = `
    <svg viewBox="0 0 280 120" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="24" y="48" width="88" height="56" rx="6" fill="#ede9fe"/>
      <rect x="32" y="56" width="72" height="8" rx="2" fill="#c4b5fd"/>
      <rect x="32" y="70" width="48" height="6" rx="2" fill="#ddd6fe"/>
      <rect x="32" y="82" width="56" height="6" rx="2" fill="#ddd6fe"/>
      <circle cx="200" cy="72" r="28" fill="#dbeafe"/>
      <path d="M188 78c0-6 5-10 12-10s12 4 12 10" stroke="#6366f1" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="200" cy="62" r="10" fill="#6366f1"/>
      <rect x="160" y="88" width="80" height="4" rx="2" fill="#e0e7ff"/>
      <rect x="172" y="96" width="56" height="4" rx="2" fill="#e0e7ff"/>
    </svg>
  `;
  wrapper.prepend(illustration);
}

function decorateCoachmark(
  wrapper: HTMLElement,
  step: TourStepDef,
  ctx: TourContext,
  driverObj: Driver,
) {
  wrapper.querySelector(".lynq-coachmark-phase")?.remove();
  wrapper.querySelector(".lynq-coachmark-progress")?.remove();
  wrapper.querySelector(".lynq-coachmark-skip")?.remove();
  wrapper.querySelector(".lynq-coachmark-step-count")?.remove();
  wrapper.querySelector(".lynq-coachmark-welcome-actions")?.remove();
  wrapper.querySelector(".lynq-coachmark-illustration")?.remove();

  const footer = wrapper.querySelector(".driver-popover-footer") as HTMLElement | null;
  const defaultFooter = footer?.querySelector(".driver-popover-navigation-btns") as HTMLElement | null;

  if (step.kind === "welcome") {
    wrapper.classList.add("lynq-coachmark-welcome");
    renderWelcomeIllustration(wrapper);

    footer?.classList.add("lynq-coachmark-welcome-footer");
    defaultFooter?.remove();

    const actions = document.createElement("div");
    actions.className = "lynq-coachmark-welcome-actions";

    const doneBtn = document.createElement("button");
    doneBtn.type = "button";
    doneBtn.className = "lynq-coachmark-welcome-done";
    doneBtn.textContent = "Done";
    doneBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      localStorage.setItem(TOUR_PROMPT_DISMISSED_KEY, "1");
      ctx.onSkip();
      driverObj.destroy();
      cleanupTourDriver();
    });

    const takeTourBtn = document.createElement("button");
    takeTourBtn.type = "button";
    takeTourBtn.className = "lynq-coachmark-welcome-start";
    takeTourBtn.textContent = "Take tour";
    takeTourBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      localStorage.setItem(TOUR_PROMPT_DISMISSED_KEY, "1");
      const next = getAdjacentTourStep(ctx.globalSteps, step.id, "next");
      if (next) goToStep(next, driverObj, ctx);
      else driverObj.destroy();
    });

    actions.append(doneBtn, takeTourBtn);
    footer?.append(actions);
    return;
  }

  wrapper.classList.remove("lynq-coachmark-welcome");

  const spotlightSteps = getSpotlightTourSteps(ctx.globalSteps);
  const spotlightIdx = getSpotlightStepIndex(ctx.globalSteps, step.id);
  const isLastSpotlight = spotlightIdx === spotlightSteps.length - 1;

  const stepCount = document.createElement("span");
  stepCount.className = "lynq-coachmark-step-count";
  stepCount.textContent = `${spotlightIdx + 1} of ${spotlightSteps.length}`;
  footer?.insertBefore(stepCount, defaultFooter);

  const nextBtn = wrapper.querySelector(".driver-popover-next-btn") as HTMLButtonElement | null;
  if (nextBtn) nextBtn.textContent = isLastSpotlight ? "Done" : "Next";

  const prevBtn = wrapper.querySelector(".driver-popover-prev-btn") as HTMLButtonElement | null;
  if (prevBtn && spotlightIdx <= 0) {
    prevBtn.style.visibility = "hidden";
  }
}

type TourContext = {
  globalSteps: TourStepDef[];
  navigate: ReturnType<typeof useNavigate>;
  navigatingRef: { current: boolean };
  onSkip: () => void;
  onFinish: () => void;
  clickCleanupRef: { current: (() => void) | null };
};

function goToStep(target: TourStepDef, driverObj: Driver, ctx: TourContext) {
  ctx.navigatingRef.current = true;
  ctx.clickCleanupRef.current?.();
  ctx.clickCleanupRef.current = null;
  driverObj.destroy();
  if (target.kind === "finish") {
    cleanupTourDriver();
  }
  ctx.navigate(buildTourStepUrl(target), { replace: true });
}

function elevateHighlightedElement(element: Element | undefined) {
  if (!element || !(element instanceof HTMLElement) || element === document.body) return;
  element.style.position = element.style.position || "relative";
  element.style.zIndex = "100005";
  element.style.pointerEvents = "auto";
}

function attachClickAdvance(
  element: Element | undefined,
  step: TourStepDef,
  driverObj: Driver,
  ctx: TourContext,
) {
  if (!step.advanceOnClick || !element || element === document.body) return;

  const handler = (event: Event) => {
    if (step.interceptClick) {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation?.();
    }

    const next = getAdjacentTourStep(ctx.globalSteps, step.id, "next");
    window.setTimeout(() => {
      if (next) {
        goToStep(next, driverObj, ctx);
      } else {
        driverObj.destroy();
      }
    }, step.interceptClick ? 0 : 120);
  };

  element.addEventListener("click", handler, true);
  ctx.clickCleanupRef.current = () => element.removeEventListener("click", handler, true);
}

function runCoachmarkStep(step: TourStepDef, ctx: TourContext): Driver {
  const targetEl = step.element ? resolveTourElement(step.element) : undefined;
  const side = pickPopoverSide(targetEl, step.side);
  const isWelcome = step.kind === "welcome";
  const spotlightSteps = getSpotlightTourSteps(ctx.globalSteps);
  const spotlightIdx = getSpotlightStepIndex(ctx.globalSteps, step.id);
  const isLastSpotlight = spotlightIdx === spotlightSteps.length - 1;

  const driveStep: DriveStep = {
    ...(targetEl ? { element: targetEl } : {}),
    disableActiveInteraction: isWelcome ? true : false,
    popover: {
      title: step.title,
      description: buildDescription(step),
      side,
      align: "start",
      popoverClass: POPOVER_CLASS,
      showButtons: isWelcome ? ["close"] : ["next", "previous", "close"],
      nextBtnText: isLastSpotlight ? "Done" : "Next",
      prevBtnText: "Back",
      doneBtnText: isLastSpotlight ? "Done" : "Next",
    },
  };

  const driverObj = driver({
    showProgress: false,
    animate: true,
    smoothScroll: false,
    allowClose: true,
    overlayClickBehavior: () => {},
    overlayOpacity: 0.35,
    overlayColor: "#0f172a",
    stagePadding: isMobileViewport() ? 8 : 10,
    stageRadius: 8,
    popoverOffset: isMobileViewport() ? 12 : 18,
    steps: [driveStep],
    onHighlighted: (element) => {
      scrollTargetIntoView(element);
      elevateHighlightedElement(element);
      attachClickAdvance(element, step, driverObj, ctx);
    },
    onPopoverRender: (popover) => {
      decorateCoachmark(popover.wrapper, step, ctx, driverObj);
    },
    onNextClick: (_el, _s, { driver: d }) => {
      const next = getAdjacentTourStep(ctx.globalSteps, step.id, "next");
      if (next) goToStep(next, d, ctx);
      else d.destroy();
    },
    onPrevClick: (_el, _s, { driver: d }) => {
      const prev = getAdjacentTourStep(ctx.globalSteps, step.id, "prev");
      if (prev) goToStep(prev, d, ctx);
    },
    onCloseClick: (_el, _s, { driver: d }) => {
      localStorage.setItem(TOUR_PROMPT_DISMISSED_KEY, "1");
      ctx.onSkip();
      d.destroy();
      cleanupTourDriver();
    },
    onDestroyed: () => {
      ctx.clickCleanupRef.current?.();
      ctx.clickCleanupRef.current = null;
      setTourBodyActive(false);
      if (ctx.navigatingRef.current) {
        ctx.navigatingRef.current = false;
        return;
      }
      if (step.kind === "finish") {
        ctx.onFinish();
        return;
      }
      const next = getAdjacentTourStep(ctx.globalSteps, step.id, "next");
      if (!next && step.id !== "finish") {
        ctx.onFinish();
      }
    },
  });

  setTourBodyActive(true);
  driverObj.drive(0);
  return driverObj;
}

export function useAdminGuidedTour() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isEnabled } = usePlatformFeatures();
  const driverRef = useRef<Driver | null>(null);
  const navigatingRef = useRef(false);
  const sessionRef = useRef<string | null>(null);
  const clickCleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (searchParams.get("tour") !== "1") {
      sessionRef.current = null;
      driverRef.current?.destroy();
      driverRef.current = null;
      clickCleanupRef.current?.();
      clickCleanupRef.current = null;
      cleanupTourDriver();
      return;
    }

    const globalSteps = resolveGuidedTourSteps(isEnabled("qrV2"));
    const requestedStepId = searchParams.get("step");
    const stepId = requestedStepId ?? globalSteps[0]?.id ?? "welcome";
    const step = resolveRuntimeTourStep(globalSteps, stepId);
    if (!step) return;

    if (step.route && !location.pathname.startsWith(step.route)) {
      navigate(buildTourStepUrl(step), { replace: true });
      return;
    }

    if (step.kind === "finish") {
      driverRef.current?.destroy();
      driverRef.current = null;
      clickCleanupRef.current?.();
      clickCleanupRef.current = null;
      cleanupTourDriver();
      return;
    }

    const sessionKey = `${step.id}:${location.pathname}`;
    if (sessionRef.current === sessionKey && driverRef.current?.isActive()) return;

    let cancelled = false;

    const clearTourParams = () => {
      const next = new URLSearchParams(searchParams);
      next.delete("tour");
      next.delete("step");
      next.delete("designTab");
      setSearchParams(next, { replace: true });
      sessionRef.current = null;
    };

    const onSkip = () => {
      cleanupTourDriver();
      localStorage.setItem(TOUR_SKIPPED_KEY, "1");
      clearTourParams();
    };

    const onFinish = () => {
      localStorage.setItem(ADMIN_TOUR_DONE_KEY, "1");
      clearTourParams();
    };

    const ctx: TourContext = {
      globalSteps,
      navigate,
      navigatingRef,
      onSkip,
      onFinish,
      clickCleanupRef,
    };

    const timer = window.setTimeout(async () => {
      if (cancelled) return;

      const resolved = resolveGuidedTourSteps(isEnabled("qrV2"));
      ctx.globalSteps = resolved;
      const activeStep = resolveRuntimeTourStep(resolved, stepId) ?? findTourStep(resolved, stepId);
      if (!activeStep || activeStep.kind === "finish") return;

      if (activeStep.element) {
        const ready = await waitForElement(activeStep.element, activeStep.optional ? 1200 : 6000);
        if (cancelled) return;
        if (!ready) {
          const next = getAdjacentTourStep(resolved, activeStep.id, "next");
          if (next) {
            navigate(buildTourStepUrl(next), { replace: true });
          }
          return;
        }
      }

      driverRef.current?.destroy();
      driverRef.current = runCoachmarkStep(activeStep, ctx);
      sessionRef.current = sessionKey;
    }, 400);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      if (!navigatingRef.current) {
        driverRef.current?.destroy();
        driverRef.current = null;
        clickCleanupRef.current?.();
        clickCleanupRef.current = null;
        setTourBodyActive(false);
      }
    };
  }, [isEnabled, location.pathname, navigate, searchParams, setSearchParams]);
}

export function startAdminGuidedTour() {
  return "/admin/links?tour=1&step=welcome";
}

/** @deprecated use startAdminGuidedTour */
export function startLinksGuidedTour() {
  return startAdminGuidedTour();
}
