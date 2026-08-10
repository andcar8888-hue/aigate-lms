import * as React from 'react';
import { motion, useSpring, useTransform } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface CourseTiltCardProps {
  title: string;
  subtitle: string;
  imageUrl: string;
  actionText: string;
  href: string;
  onActionClick: () => void;
  onCardClick: () => void;
  className?: string;
}

export const CourseTiltCard = React.forwardRef<HTMLDivElement, CourseTiltCardProps>(
  ({ title, subtitle, imageUrl, actionText, href, onActionClick, onCardClick, className }, ref) => {
    const springConfig = { damping: 15, stiffness: 150 };
    // useSpring(motionValue, config) — spring "follows" a separate source value —
    // doesn't animate reliably in the installed framer-motion version (confirmed via
    // direct testing: the source value updates but the derived spring never moves).
    // useSpring(number, config) does work (same pattern already proven in
    // ui/spotlight.tsx), so mouseX/mouseY are the spring values themselves and are
    // set directly, rather than following a separate useMotionValue source.
    const mouseX = useSpring(0, springConfig);
    const mouseY = useSpring(0, springConfig);
    const rotateX = useTransform(mouseY, [-0.5, 0.5], ['10.5deg', '-10.5deg']);
    const rotateY = useTransform(mouseX, [-0.5, 0.5], ['-10.5deg', '10.5deg']);

    const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const { width, height, left, top } = rect;
      const xPct = (e.clientX - left) / width - 0.5;
      const yPct = (e.clientY - top) / height - 0.5;
      mouseX.set(xPct);
      mouseY.set(yPct);
    };
    const handleMouseLeave = () => {
      mouseX.set(0);
      mouseY.set(0);
    };

    const handleCardKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onCardClick();
      }
    };

    return (
      <motion.div
        ref={ref}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onClick={onCardClick}
        onKeyDown={handleCardKeyDown}
        role="link"
        tabIndex={0}
        aria-label={`View ${title}`}
        whileHover={{ scale: 1.02 }}
        style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
        className={cn(
          'group relative h-[26rem] w-80 cursor-pointer rounded-2xl border border-brand-900/20 bg-transparent shadow-2xl transition-colors hover:border-accent-400/40',
          className,
        )}
      >
        <div
          style={{ transform: 'translateZ(50px)', transformStyle: 'preserve-3d' }}
          className="absolute inset-4 grid h-[calc(100%-2rem)] w-[calc(100%-2rem)] grid-rows-[1fr_auto] rounded-xl shadow-lg"
        >
          <img
            src={imageUrl}
            alt={`${title}, ${subtitle}`}
            className="absolute inset-0 h-full w-full rounded-xl object-cover"
          />
          <div className="absolute inset-0 h-full w-full rounded-xl bg-gradient-to-b from-black/20 via-transparent to-black/60 transition-colors group-hover:from-black/10 group-hover:to-black/50" />
          <div className="relative flex flex-col justify-between rounded-xl p-4 text-white">
            <div className="flex items-start justify-between">
              <div>
                <motion.h2 style={{ transform: 'translateZ(50px)' }} className="text-2xl font-bold">
                  {title}
                </motion.h2>
                <motion.p
                  style={{ transform: 'translateZ(40px)' }}
                  className="text-sm font-light text-white/80"
                >
                  {subtitle}
                </motion.p>
              </div>
              <motion.a
                href={href}
                onClick={(e) => e.stopPropagation()}
                whileHover={{ scale: 1.1, rotate: '2.5deg' }}
                whileTap={{ scale: 0.9 }}
                aria-label={`View ${title}`}
                style={{ transform: 'translateZ(60px)' }}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/20 ring-1 ring-inset ring-white/30 backdrop-blur-sm transition-colors hover:bg-white/30"
              >
                <ArrowUpRight className="h-5 w-5 text-white" />
              </motion.a>
            </div>
            <motion.button
              onClick={(e) => {
                e.stopPropagation();
                onActionClick();
              }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              style={{ transform: 'translateZ(40px)' }}
              className="w-full rounded-lg bg-brand-600/30 py-3 text-center font-semibold text-white ring-1 ring-inset ring-accent-300/30 backdrop-blur-md transition-colors hover:bg-brand-600/50"
            >
              {actionText}
            </motion.button>
          </div>
        </div>
      </motion.div>
    );
  },
);
CourseTiltCard.displayName = 'CourseTiltCard';
