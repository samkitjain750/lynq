const BODY_TOUR_CLASS = "lynq-tour-active";

/** Remove driver.js overlays and reset highlighted elements after tour ends. */
export function cleanupTourDriver() {
  document.documentElement.classList.remove(BODY_TOUR_CLASS);
  document.body.classList.remove(BODY_TOUR_CLASS);

  document.querySelectorAll(".driver-popover, .driver-overlay").forEach((el) => el.remove());

  document.querySelectorAll(".driver-active-element").forEach((el) => {
    el.classList.remove("driver-active-element", "driver-no-interaction");
    if (el instanceof HTMLElement) {
      el.style.zIndex = "";
      el.style.position = "";
      el.style.pointerEvents = "";
    }
  });
}
