import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { moments } from '../content';
import { HoverCard } from './kit';

export function MomentsCarousel() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduce = useReducedMotion();
  const photo = moments[index];
  const count = moments.length;

  useEffect(() => {
    if (paused || reduce) return;
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % count);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [paused, reduce, count]);

  function go(next: number) {
    setIndex((next + count) % count);
  }

  return (
    <div
      className="grid items-center gap-6 lg:grid-cols-[1.4fr_0.8fr]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <HoverCard className="site-card p-3 sm:p-4">
        <div className="relative overflow-hidden rounded-2xl bg-[#eef1f6]">
          <AnimatePresence mode="wait">
            <motion.img
              key={photo.src}
              src={photo.src}
              alt={photo.alt}
              width={photo.width}
              height={photo.height}
              className="aspect-[16/10] w-full object-cover"
              loading="lazy"
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reduce ? undefined : { opacity: 0 }}
              transition={{ duration: 0.6, ease: 'easeInOut' }}
            />
          </AnimatePresence>
        </div>
        <p className="px-2 py-3 text-center text-base font-semibold text-navy-deep">{photo.caption}</p>
      </HoverCard>
      <div>
        <p className="font-arabic w-fit text-3xl leading-relaxed text-navy" lang="ar" dir="rtl">
          نور
        </p>
        <p className="mt-3 text-base leading-relaxed text-navy-deep/85">
          These are the school’s own photographs of the children’s day — play, Hifz, class, tiffin, and morning exercise — not library pictures.
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => go(index - 1)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-navy text-white"
            aria-label="Previous photograph"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            onClick={() => go(index + 1)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-navy text-white"
            aria-label="Next photograph"
          >
            <ChevronRight size={18} />
          </button>
          <div className="ml-2 flex gap-1.5" role="tablist" aria-label="Photographs">
            {moments.map((item, itemIndex) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={itemIndex === index}
                aria-label={item.caption}
                onClick={() => setIndex(itemIndex)}
                className="inline-flex h-11 w-11 items-center justify-center"
              >
                <span
                  className={`block h-2.5 rounded-full ${itemIndex === index ? 'w-6 bg-navy' : 'w-2.5 bg-navy/30'}`}
                />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
