'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { motion, MotionConfig } from 'framer-motion';
import { IntroLogoFlyingProvider } from '@/components/layout/IntroTransitionContext';

type TransitionPhase = 'splash' | 'flying' | 'settling' | 'done';

interface FlightTarget {
  dx: number;
  dy: number;
  scale: number;
  found: boolean;
}

export default function RootTemplate({ children }: { children: React.ReactNode }) {
  const [phase, setPhase] = useState<TransitionPhase>('splash');
  const [flightTarget, setFlightTarget] = useState<FlightTarget | null>(null);
  const logoRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const launchTimer = window.setTimeout(() => {
      const slot = document.querySelector<HTMLElement>('[data-navbar-logo-slot="true"]');
      if (slot && logoRef.current) {
        const rect = slot.getBoundingClientRect();
        const currentSize =
          logoRef.current.offsetWidth || (window.innerWidth >= 640 ? 224 : 176);
        const dx = rect.left + rect.width / 2 - window.innerWidth / 2;
        const dy = rect.top + rect.height / 2 - window.innerHeight / 2;
        const scale = rect.width / currentSize;

        setFlightTarget({ dx, dy, scale, found: true });
        setPhase('flying');
      } else {
        setFlightTarget({ dx: 0, dy: -80, scale: 0.6, found: false });
        setPhase('flying');
      }
    }, 850);

    return () => window.clearTimeout(launchTimer);
  }, []);

  useEffect(() => {
    if (phase !== 'flying') return;
    const safetyTimer = window.setTimeout(() => {
      setPhase('done');
    }, 1250);

    return () => window.clearTimeout(safetyTimer);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'settling') return;
    const settleTimer = window.setTimeout(() => {
      setPhase('done');
    }, 200);

    return () => window.clearTimeout(settleTimer);
  }, [phase]);

  const isOverlayActive = phase !== 'done';
  const isLifting = phase === 'flying' || phase === 'settling';
  const isNavbarSlotHidden = phase === 'splash' || phase === 'flying';

  const logoAnimate =
    phase === 'settling' && flightTarget
      ? {
          x: flightTarget.dx,
          y: flightTarget.dy,
          scale: flightTarget.scale,
          opacity: 0,
        }
      : phase === 'flying' && flightTarget
        ? {
            x: flightTarget.dx,
            y: flightTarget.dy,
            scale: flightTarget.scale,
            opacity: flightTarget.found ? 1 : 0,
          }
        : {
            x: 0,
            y: 0,
            scale: 1,
            opacity: 1,
          };

  const logoTransition =
    phase === 'settling'
      ? { duration: 0.12, ease: 'easeOut' as const }
      : phase === 'flying'
        ? { duration: 0.86, delay: 0.08, ease: [0.62, 0.02, 0.22, 1] as const }
        : { type: 'spring' as const, stiffness: 260, damping: 24, delay: 0.04 };

  return (
    <MotionConfig reducedMotion="never">
      <IntroLogoFlyingProvider value={isNavbarSlotHidden}>
        {isOverlayActive && (
          <>
            {/* Tirai Emas */}
            <motion.div
              aria-hidden="true"
              initial={{ y: '0%' }}
              animate={{ y: isLifting ? '-100%' : '0%' }}
              transition={{
                duration: 0.74,
                delay: isLifting ? 0.06 : 0,
                ease: [0.76, 0, 0.24, 1],
              }}
              className="fixed inset-0 z-[49] pointer-events-none bg-amber-400 will-change-transform"
            />

            {/* Tirai Merah */}
            <motion.div
              aria-hidden="true"
              initial={{ y: '0%' }}
              animate={{ y: isLifting ? '-100%' : '0%' }}
              transition={{ duration: 0.72, ease: [0.76, 0, 0.24, 1] }}
              className="fixed inset-0 z-50 pointer-events-none bg-red-700 will-change-transform"
            />

            {/* Logo Maskot Terbang ke Slot Navbar (100% GPU: transform + opacity) */}
            <motion.div
              ref={logoRef}
              aria-hidden="true"
              initial={{ scale: 0.82, opacity: 0, x: 0, y: 0 }}
              animate={logoAnimate}
              transition={logoTransition}
              onAnimationComplete={() => {
                if (phase === 'flying') {
                  setPhase('settling');
                } else if (phase === 'settling') {
                  setPhase('done');
                }
              }}
              className="fixed left-1/2 top-1/2 -ml-[88px] -mt-[88px] w-[176px] h-[176px] sm:-ml-[112px] sm:-mt-[112px] sm:w-[224px] sm:h-[224px] z-[60] pointer-events-none rounded-full bg-white border border-stone-200 will-change-transform"
            >
              <motion.div
                initial={{ opacity: 1 }}
                animate={{ opacity: phase === 'splash' ? 1 : 0 }}
                transition={{ duration: 0.42, delay: phase === 'splash' ? 0 : 0.1 }}
                className="absolute inset-0 rounded-full ring-4 ring-amber-400 shadow-xl pointer-events-none"
              />
              <div className="absolute inset-0 rounded-full overflow-hidden">
                <Image
                  src="/images/logo.png"
                  alt="Logo Ayam Cedepe BSD"
                  fill
                  sizes="(max-width: 640px) 176px, 224px"
                  className="object-contain p-2.5"
                  priority
                />
              </div>
            </motion.div>
          </>
        )}

        <div className="flex-1 flex flex-col">{children}</div>
      </IntroLogoFlyingProvider>
    </MotionConfig>
  );
}
