"use client";

import posthog from "posthog-js";

type PlaygroundButtonProps = {
  href: string;
  model: string;
  className?: string;
};

/** "Try in Playground" CTA on model pages. Same coral pill as GetStartedButton (`.cta-button`). */
export default function PlaygroundButton({ href, model, className = "" }: PlaygroundButtonProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => posthog.capture("cta_playground_clicked", { source: "model_page", model })}
      className={`cta-button group inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-all active:scale-[0.98] ${className}`}
    >
      Try in Playground
      <svg
        width="14"
        height="14"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="transition-transform group-hover:translate-x-0.5"
      >
        <path d="M3 8h10M9 4l4 4-4 4" />
      </svg>
    </a>
  );
}
