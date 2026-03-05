'use client';

import type { MotionProps } from 'motion/react';
import type { CSSProperties, ElementType } from 'react';

import { cn } from '@repo/ui/lib/utils';
import { motion } from 'motion/react';
import { memo, useMemo } from 'react';

type MotionHTMLProps = MotionProps & Record<string, unknown>;

// Pre-build motion components for the supported element types at module level
// so they are never created inside a render function.
const MotionP = motion.create('p') as React.ComponentType<MotionHTMLProps>;
const MotionSpan = motion.create('span') as React.ComponentType<MotionHTMLProps>;
const MotionDiv = motion.create('div') as React.ComponentType<MotionHTMLProps>;
const MotionH1 = motion.create('h1') as React.ComponentType<MotionHTMLProps>;
const MotionH2 = motion.create('h2') as React.ComponentType<MotionHTMLProps>;
const MotionH3 = motion.create('h3') as React.ComponentType<MotionHTMLProps>;

const motionMap: Partial<Record<string, React.ComponentType<MotionHTMLProps>>> = {
  div: MotionDiv,
  h1: MotionH1,
  h2: MotionH2,
  h3: MotionH3,
  p: MotionP,
  span: MotionSpan,
};

export interface TextShimmerProps {
  children: string;
  as?: ElementType;
  className?: string;
  duration?: number;
  spread?: number;
}

const ShimmerComponent = ({ children, as: Component = 'p', className, duration = 2, spread = 2 }: TextShimmerProps) => {
  const MotionComponent = motionMap[Component as string] ?? MotionP;

  const dynamicSpread = useMemo(() => (children?.length ?? 0) * spread, [children, spread]);

  return (
    <MotionComponent
      animate={{ backgroundPosition: '0% center' }}
      className={cn(
        'relative inline-block bg-[length:250%_100%,auto] bg-clip-text text-transparent',
        '[--bg:linear-gradient(90deg,#0000_calc(50%-var(--spread)),var(--color-background),#0000_calc(50%+var(--spread)))] [background-repeat:no-repeat,padding-box]',
        className,
      )}
      initial={{ backgroundPosition: '100% center' }}
      style={
        {
          '--spread': `${dynamicSpread}px`,
          backgroundImage: 'var(--bg), linear-gradient(var(--color-muted-foreground), var(--color-muted-foreground))',
        } as CSSProperties
      }
      transition={{
        duration,
        ease: 'linear',
        repeat: Number.POSITIVE_INFINITY,
      }}
    >
      {children}
    </MotionComponent>
  );
};

export const Shimmer = memo(ShimmerComponent);
