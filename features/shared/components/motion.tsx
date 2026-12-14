"use client";

import type { ReactNode } from "react";

import { motion, useReducedMotion } from "motion/react";

import { cn } from "@/features/shared/lib/class-names";

type MotionProps = {
  children: ReactNode;
  className?: string;
  delay?: number;
};

export function MotionReveal({ children, className, delay = 0 }: MotionProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      animate={{ opacity: 1, y: 0 }}
      className={className}
      initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
      transition={{ delay, duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function MotionStagger({ children, className }: MotionProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      animate="show"
      className={className}
      initial={prefersReducedMotion ? false : "hidden"}
      variants={{
        hidden: {},
        show: {
          transition: {
            staggerChildren: 0.08,
          },
        },
      }}
    >
      {children}
    </motion.div>
  );
}

export function MotionItem({ children, className, delay = 0 }: MotionProps) {
  return (
    <motion.div
      className={cn("min-w-0", className)}
      variants={{
        hidden: { opacity: 0, y: 16, scale: 0.98 },
        show: {
          opacity: 1,
          scale: 1,
          y: 0,
          transition: {
            delay,
            duration: 0.38,
            ease: [0.22, 1, 0.36, 1],
          },
        },
      }}
    >
      {children}
    </motion.div>
  );
}

export function MotionFloat({ children, className }: MotionProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      animate={
        prefersReducedMotion
          ? undefined
          : {
              y: [0, -8, 0],
            }
      }
      className={className}
      transition={{
        duration: 6,
        ease: "easeInOut",
        repeat: Infinity,
      }}
    >
      {children}
    </motion.div>
  );
}
