"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { WORK, WORK_GROUPS, type WorkGroup } from "@/lib/data";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Media } from "@/components/ui/Media";
import { Icon } from "@/components/ui/Icon";
import { Lightbox } from "@/components/ui/Lightbox";
import { useQuote } from "@/components/providers/QuoteProvider";
import { cn } from "@/lib/utils";

type Filter = "all" | WorkGroup;

/** Tiles shown under "All" before "View all" — keeps the first load light. */
const INITIAL_COUNT = 12;

const TILE_SIZES = "(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw";
const FEATURE_SIZES = "(min-width: 1280px) 50vw, (min-width: 768px) 66vw, 100vw";

export function Showcase() {
  const { open } = useQuote();
  const [filter, setFilter] = useState<Filter>("all");
  const [expanded, setExpanded] = useState(false);
  const [viewing, setViewing] = useState<number | null>(null);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: WORK.length };
    for (const w of WORK) c[w.group] = (c[w.group] ?? 0) + 1;
    return c;
  }, []);

  const filtered = useMemo(
    () => (filter === "all" ? WORK : WORK.filter((w) => w.group === filter)),
    [filter]
  );
  const shown =
    filter === "all" && !expanded ? filtered.slice(0, INITIAL_COUNT) : filtered;

  const tabs: { id: Filter; label: string }[] = [
    { id: "all", label: "All Work" },
    ...WORK_GROUPS.map((g) => ({ id: g.id as Filter, label: g.label })),
  ];

  return (
    <section id="work" className="relative scroll-mt-24 bg-primary py-24 sm:py-32">
      <div className="container-px">
        <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-end">
          <SectionHeading
            eyebrow="Project Showcase"
            title="Work delivered, end to end"
            description="Shop fronts, lit signage, vehicle and fleet wraps, wayfinding, exhibition stalls and wall graphics — produced on our own material and installed by our own crews."
          />
          <button onClick={() => open()} className="btn-primary shrink-0">
            Start Your Project
            <Icon name="arrow" className="h-4 w-4" />
          </button>
        </div>

        {/* Filter tabs — scroll sideways on small phones */}
        <div
          role="tablist"
          aria-label="Filter projects by type"
          className="-mx-5 mt-12 flex gap-2 overflow-x-auto px-5 pb-2 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden"
        >
          {tabs.map((t) => {
            const active = filter === t.id;
            return (
              <button
                key={t.id}
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setFilter(t.id);
                  setExpanded(false);
                }}
                className={cn(
                  "shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition",
                  active
                    ? "border-accent bg-accent text-white"
                    : "border-surface-border bg-surface/40 text-ink/80 hover:border-white/30 hover:text-white"
                )}
              >
                {t.label}
                <span className={cn("ml-2 font-mono text-[11px]", active ? "text-white/80" : "text-muted")}>
                  {counts[t.id] ?? 0}
                </span>
              </button>
            );
          })}
        </div>

        <ul className="mt-8 grid grid-flow-row-dense auto-rows-[170px] grid-cols-2 gap-3 sm:auto-rows-[210px] sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
          {shown.map((item, i) => (
            <motion.li
              key={item.id}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.45, delay: (i % 4) * 0.05 }}
              className={cn(
                "group relative overflow-hidden rounded-2xl border border-surface-border sm:rounded-3xl",
                item.feature && "col-span-2 row-span-2",
                !item.feature && item.shape === "tall" && "row-span-2"
              )}
            >
              <button
                type="button"
                onClick={() => setViewing(i)}
                aria-label={`View photo: ${item.title}`}
                className="absolute inset-0 h-full w-full text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent"
              >
                <Media
                  src={item.src}
                  alt={item.alt}
                  sizes={item.feature ? FEATURE_SIZES : TILE_SIZES}
                  className="absolute inset-0 transition-transform duration-700 group-hover:scale-[1.04]"
                  caption={item.title}
                />
                <span className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-primary/60 text-white opacity-0 backdrop-blur transition group-hover:opacity-100">
                  <Icon name="plus" className="h-4 w-4" />
                </span>
                <span className="absolute inset-x-0 bottom-0 flex flex-col bg-gradient-to-t from-black/85 via-black/55 to-transparent p-3 pt-10 sm:p-5 sm:pt-14">
                  <span className="font-mono text-[10px] uppercase tracking-widest text-highlight">
                    {item.category}
                  </span>
                  <span
                    className={cn(
                      "mt-1 font-display font-bold leading-snug text-white",
                      item.feature ? "text-lg sm:text-xl" : "text-sm sm:text-base"
                    )}
                  >
                    {item.title}
                  </span>
                </span>
              </button>
            </motion.li>
          ))}
        </ul>

        {filter === "all" && filtered.length > INITIAL_COUNT && (
          <div className="mt-10 flex justify-center">
            <button
              onClick={() => setExpanded((v) => !v)}
              className="btn-ghost"
              aria-expanded={expanded}
            >
              {expanded ? "Show fewer projects" : `View all ${filtered.length} projects`}
            </button>
          </div>
        )}
      </div>

      <Lightbox
        items={shown}
        index={viewing}
        onClose={() => setViewing(null)}
        onIndex={setViewing}
      />
    </section>
  );
}
