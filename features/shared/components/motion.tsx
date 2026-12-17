"use client";

import type { ReactNode } from "react";

import { motion, useReducedMotion } from "motion/react";

import { cn } from "@/features/shared/lib/class-names";

type MotionProps = {
  children: ReactNode;
  className?: string;
  delay?: number;
};

/**
 * Entradas animadas feitas só com CSS (`.rs-reveal*` em globals.css).
 * Antes usavam o Motion com `initial={{ opacity: 0 }}`, que sai do servidor
 * com `opacity: 0` e só fica visível depois que o React hidrata: se o JS demora
 * ou falha (celular, rede ruim, extensão), a página inteira aparecia em branco.
 */
export function MotionReveal({ children, className, delay = 0 }: MotionProps) {
  return (
    <div
      className={cn("rs-reveal", className)}
      style={delay ? { animationDelay: `${delay}s` } : undefined}
    >
      {children}
    </div>
  );
}

/** Os filhos `MotionItem` entram em sequência (atraso por posição, em CSS). */
export function MotionStagger({ children, className }: MotionProps) {
  return <div className={cn("rs-stagger", className)}>{children}</div>;
}

export function MotionItem({ children, className, delay = 0 }: MotionProps) {
  return (
    <div
      className={cn("rs-reveal-item min-w-0", className)}
      style={delay ? { animationDelay: `${delay}s` } : undefined}
    >
      {children}
    </div>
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
