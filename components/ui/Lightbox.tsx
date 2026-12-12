"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useRef } from "react";
import { Icon } from "@/components/ui/Icon";

export type LightboxItem = {
  id: string;
  src: string;
  alt: string;
  title: string;
  category: string;
};

/**
 * Full-screen photo viewer for the Work section.
 * Keyboard: ← → to move, Esc to close. Touch: swipe left / right.
 */
export function Lightbox({
  items,
  index,
  onClose,
  onIndex,
}: {
  items: LightboxItem[];
  /** Open photo, or null when closed. */
  index: number | null;
  onClose: () => void;
  onIndex: (i: number) => void;
}) {
  const isOpen = index !== null && items[index] !== undefined;
  const closeRef = useRef<HTMLButtonElement>(null);
  const touchX = useRef<number | null>(null);

  const go = useCallback(
    (step: number) => {
      if (index === null || items.length === 0) return;
      onIndex((index + step + items.length) % items.length);
    },
    [index, items.length, onIndex]
  );

  useEffect(() => {
    if (!isOpen) return;
    const previous = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      previous?.focus?.();
    };
  }, [isOpen, onClose, go]);

  const item = isOpen ? items[index] : null;
  const next = isOpen ? items[(index + 1) % items.length] : null;

  return (
    <AnimatePresence>
      {item && (
        <motion.div
          key="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={`${item.title} — photo ${index! + 1} of ${items.length}`}
          className="fixed inset-0 z-[130] flex flex-col bg-primary/95 backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          data-lenis-prevent
          onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touchX.current === null) return;
            const dx = e.changedTouches[0].clientX - touchX.current;
            if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
            touchX.current = null;
          }}
        >
          {/* Top bar */}
          <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <span className="font-mono text-xs uppercase tracking-widest text-muted">
              {index! + 1} / {items.length}
            </span>
            <button
              ref={closeRef}
              onClick={onClose}
              aria-label="Close photo viewer"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5 text-ink transition hover:bg-white/10 hover:text-white"
            >
              <Icon name="close" className="h-4 w-4" />
            </button>
          </div>

          {/* Photo — click the dark area around it to close */}
          <div
            className="relative min-h-0 flex-1 px-2 sm:px-16"
            onClick={(e) => e.target === e.currentTarget && onClose()}
          >
            <motion.div
              key={item.id}
              initial={{ opacity: 0, scale: 0.985 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.25 }}
              className="relative h-full w-full"
              onClick={(e) => e.target === e.currentTarget && onClose()}
            >
              <Image
                src={item.src}
                alt={item.alt}
                fill
                sizes="100vw"
                quality={85}
                className="object-contain"
                priority
              />
            </motion.div>

            {items.length > 1 && (
              <>
                <NavButton side="left" onClick={() => go(-1)} />
                <NavButton side="right" onClick={() => go(1)} />
              </>
            )}
          </div>

          {/* Caption (+ prev / next buttons on phones) */}
          <div className="relative px-14 pb-5 pt-3 text-center sm:px-6">
            {items.length > 1 && (
              <div className="pointer-events-none absolute inset-x-2 top-3 flex justify-between sm:hidden">
                <MobileNav side="left" onClick={() => go(-1)} />
                <MobileNav side="right" onClick={() => go(1)} />
              </div>
            )}
            <span className="font-mono text-[10px] uppercase tracking-widest text-highlight">
              {item.category}
            </span>
            <p className="mt-1 font-display text-lg font-bold text-white">{item.title}</p>
            <p className="mx-auto mt-1 max-w-2xl text-sm text-muted">{item.alt}</p>
          </div>

          {/* Warm the next photo so "next" feels instant */}
          {next && next.id !== item.id && (
            <div className="sr-only" aria-hidden>
              <Image src={next.src} alt="" width={16} height={16} sizes="100vw" quality={85} loading="eager" />
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function NavButton({ side, onClick }: { side: "left" | "right"; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-label={side === "left" ? "Previous photo" : "Next photo"}
      className={`absolute top-1/2 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-primary/70 text-ink transition hover:bg-accent hover:text-white sm:flex ${
        side === "left" ? "left-3" : "right-3"
      }`}
    >
      <Icon name="arrow" className={`h-4 w-4 ${side === "left" ? "rotate-180" : ""}`} />
    </button>
  );
}

function MobileNav({ side, onClick }: { side: "left" | "right"; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-label={side === "left" ? "Previous photo" : "Next photo"}
      className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5 text-ink"
    >
      <Icon name="arrow" className={`h-4 w-4 ${side === "left" ? "rotate-180" : ""}`} />
    </button>
  );
}
