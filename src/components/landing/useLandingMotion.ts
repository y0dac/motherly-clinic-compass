import { useEffect, type RefObject } from "react";
import { journeyStages } from "@/components/art/scenes";

/**
 * Scroll motion for the landing page. GSAP loads after first paint and only
 * when motion is welcome, so the page is complete without it. Everything
 * moved here is transform, opacity or the flower's own variables.
 */
export function useLandingMotion(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!window.matchMedia("(prefers-reduced-motion: no-preference)").matches) return;
    let revert: (() => void) | undefined;
    let left = false;

    void Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(
      ([{ gsap }, { ScrollTrigger }]) => {
        if (left || !root.current) return;
        gsap.registerPlugin(ScrollTrigger);
        const mm = gsap.matchMedia(root.current);

        // The journey flower follows the four texts, one stage per text.
        mm.add("(min-width: 64rem)", () => {
          const [first, ...rest] = journeyStages;
          const story = gsap.timeline({
            defaults: { ease: "sine.inOut", duration: 1 },
            scrollTrigger: {
              trigger: "[data-journey]",
              start: "top 45%",
              end: "bottom 75%",
              scrub: 1.2,
            },
          });
          story.fromTo("#journey-flower", { ...first }, { ...rest[0] });
          rest.slice(1).forEach((stage) => story.to("#journey-flower", { ...stage }));
        });

        mm.add("(min-width: 0px)", () => {
          // Only what is still below the fold, so nothing visible jumps.
          const below = (el: Element) => el.getBoundingClientRect().top > window.innerHeight;
          gsap.utils
            .toArray<HTMLElement>("[data-scene]")
            .filter(below)
            .forEach((scene) => {
              gsap.from(scene.querySelectorAll("[data-part]"), {
                y: 28,
                opacity: 0,
                duration: 1,
                ease: "power2.out",
                stagger: 0.14,
                scrollTrigger: { trigger: scene, start: "top 82%", once: true },
              });
            });
          gsap.utils
            .toArray<SVGPathElement>("[data-draw]")
            .filter(below)
            .forEach((path) => {
              gsap.fromTo(
                path,
                { strokeDashoffset: 1 },
                {
                  strokeDashoffset: 0,
                  ease: "none",
                  scrollTrigger: { trigger: path, start: "top 80%", end: "top 35%", scrub: 1.2 },
                },
              );
            });
          const closing = root.current?.querySelector("[data-closing-flower]");
          if (closing && below(closing)) {
            gsap.fromTo(
              closing,
              { "--bloom": 0.1 },
              {
                "--bloom": 1,
                ease: "sine.inOut",
                scrollTrigger: { trigger: closing, start: "top 95%", end: "top 40%", scrub: 1.2 },
              },
            );
          }
        });
        revert = () => mm.revert();
      },
    );

    return () => {
      left = true;
      revert?.();
    };
  }, [root]);
}
