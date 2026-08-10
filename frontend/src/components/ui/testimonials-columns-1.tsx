import React from 'react';
import { motion } from 'framer-motion';

export interface Testimonial {
  text: string;
  name: string;
}

// Alternating emerald/gold background so a column of avatars doesn't read as
// monotone — index-based, not random, so it's stable across re-renders.
function InitialAvatar({ name, index }: { name: string; index: number }) {
  const initial = name.trim().charAt(0).toUpperCase();
  const bg = index % 2 === 0 ? 'bg-brand-600' : 'bg-accent-600';
  return (
    <div
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${bg} text-sm font-bold text-white`}
      aria-hidden="true"
    >
      {initial}
    </div>
  );
}

export const TestimonialsColumn = (props: {
  className?: string;
  testimonials: Testimonial[];
  duration?: number;
}) => {
  return (
    <div className={props.className}>
      <motion.div
        animate={{
          translateY: '-50%',
        }}
        transition={{
          duration: props.duration || 10,
          repeat: Infinity,
          ease: 'linear',
          repeatType: 'loop',
        }}
        className="flex flex-col gap-6 pb-6"
      >
        {[...new Array(2).fill(0)].map((_, loopIndex) => (
          <React.Fragment key={loopIndex}>
            {props.testimonials.map(({ text, name }, i) => (
              <div
                className="w-full max-w-xs rounded-3xl border border-slate-200 bg-white p-8 shadow-lg shadow-brand-900/5"
                key={i}
              >
                <p className="text-sm text-slate-600">{text}</p>
                <div className="mt-5 flex items-center gap-3">
                  <InitialAvatar name={name} index={i} />
                  <div className="font-medium leading-5 tracking-tight text-slate-900">
                    {name}
                  </div>
                </div>
              </div>
            ))}
          </React.Fragment>
        ))}
      </motion.div>
    </div>
  );
};
