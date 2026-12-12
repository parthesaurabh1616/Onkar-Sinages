import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// tailwind-merge must know our custom font sizes (tailwind.config.ts →
// fontSize.hero / fontSize.section). Without this it reads "text-section" as a
// colour, sees it clash with "text-ink", and silently drops it — which made
// every SectionHeading title render at body-text size.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [{ text: ["hero", "section"] }],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
