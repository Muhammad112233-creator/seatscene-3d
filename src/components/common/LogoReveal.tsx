import { useEffect, useRef } from "react";
import gsap from "gsap";
import { LogoMark } from "./Logo";

/**
 * Full-screen logo reveal shown once when the site opens (~1.6 s).
 * Click "Skip" at any time; respects prefers-reduced-motion.
 */
export function LogoReveal({ onDone }: { onDone: () => void }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const doneRef = useRef(false);

  useEffect(() => {
    const finish = () => {
      if (doneRef.current) return;
      doneRef.current = true;
      onDone();
    };

    const reduced =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduced) {
      const id = window.setTimeout(finish, 350);
      return () => window.clearTimeout(id);
    }

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ onComplete: finish });
      tl.fromTo(
        ".reveal-mark",
        { scale: 0.55, opacity: 0, rotate: -8 },
        {
          scale: 1,
          opacity: 1,
          rotate: 0,
          duration: 0.5,
          ease: "back.out(1.7)",
        },
      )
        .fromTo(
          ".reveal-word span",
          { yPercent: 115 },
          { yPercent: 0, duration: 0.42, stagger: 0.028, ease: "power3.out" },
          "-=0.18",
        )
        .fromTo(
          ".reveal-sub",
          { opacity: 0, y: 8 },
          { opacity: 1, y: 0, duration: 0.3, ease: "power2.out" },
          "-=0.18",
        )
        .to(
          ".reveal-card",
          { opacity: 0, y: -10, duration: 0.24, ease: "power2.in" },
          "+=0.4",
        )
        .to(
          ".reveal-curtain",
          { scaleY: 1, duration: 0.3, ease: "power3.inOut" },
          "-=0.08",
        )
        .to(".logo-reveal", { opacity: 0, duration: 0.26, ease: "power1.out" });
    }, rootRef);

    return () => ctx.revert();
  }, [onDone]);

  const skip = () => {
    gsap.killTweensOf("*");
    onDone();
  };

  return (
    <div className="logo-reveal" ref={rootRef} aria-label="SeatScene loading">
      <div className="reveal-card">
        <LogoMark size={96} className="reveal-mark" />
        <div className="reveal-word" aria-hidden="true">
          {"SeatScene".split("").map((c, i) => (
            <span key={i}>{c}</span>
          ))}
        </div>
        <div className="reveal-sub">3D seat booking</div>
      </div>
      <div className="reveal-curtain" aria-hidden="true" />
      <button className="reveal-skip" onClick={skip} type="button">
        Skip
      </button>
    </div>
  );
}
