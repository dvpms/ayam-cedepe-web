'use client';

import { useRef, useSyncExternalStore } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  motion,
  useMotionTemplate,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'framer-motion';
import {
  InstagramIcon,
  MapPinIcon,
  WhatsAppIcon,
} from '@/components/ui/CulinaryIcons';
import { OUTLET_CONFIG } from '@/config/site';

function subscribeDesktopMedia(callback: () => void) {
  const media = window.matchMedia('(min-width: 1024px)');
  media.addEventListener('change', callback);
  return () => media.removeEventListener('change', callback);
}

function getDesktopSnapshot() {
  return window.matchMedia('(min-width: 1024px)').matches;
}

function getServerDesktopSnapshot() {
  return true;
}

const PLACEMAT_DOTS: readonly [number, number][] = [
  [200, 10],
  [390, 200],
  [200, 390],
  [10, 200],
];

function PlacematBackdrop() {
  return (
    <svg
      viewBox="0 0 400 400"
      fill="none"
      aria-hidden="true"
      className="w-full h-full"
    >
      <circle cx="200" cy="200" r="190" stroke="#A8A29E" strokeWidth="1.25" />
      <circle cx="200" cy="200" r="183" stroke="#B91C1C" strokeWidth="1" />
      {PLACEMAT_DOTS.map(([cx, cy], index) => (
        <circle
          key={index}
          cx={cx}
          cy={cy}
          r="3.2"
          fill="#B91C1C"
          stroke="#F0E9DD"
          strokeWidth="3"
        />
      ))}
    </svg>
  );
}

const INTRO_HIGHLIGHTS = [
  {
    number: '01',
    title: 'Ayam Bawang',
    description: 'Digoreng garing, bumbu meresap sampai ke dalam.',
  },
  {
    number: '02',
    title: 'Kremesan & Bawang Utuh',
    description: 'Taburan kremes renyah dan siung bawang goreng utuh.',
  },
  {
    number: '03',
    title: 'Sambal Bawang Ulek',
    description: 'Ulekan cabai rawit dan bawang segar yang pedas nagih.',
  },
] as const;

const HERO_PACKAGES = [
  {
    id: 'paket-cedepe',
    name: 'Paket Cedepe',
    badge: null,
    items: 'Nasi Putih + Ayam Bawang + Sambal',
    price: 'Rp 20.000',
  },
  {
    id: 'paket-special',
    name: 'Paket Special',
    badge: null,
    items: 'Nasi + Ayam + Kol Goreng + Tahu Tempe + Sambal',
    price: 'Rp 30.000',
  },
] as const;

interface LayerSpec {
  label: string;
  value: string;
}

interface LayerChapter {
  id: string;
  number: string;
  badgeLabel: string;
  title: string;
  description: string;
  specs: readonly [LayerSpec, LayerSpec];
  side: 'left' | 'right';
  layerSrc: string;
  transformOrigin: string;
  liftScale: number;
  liftX: number;
  liftY: number;
  liftRotate: number;
  liftRange: [number, number, number, number];
  cardRange: [number, number, number, number];
}

const LAYER_CHAPTERS: readonly LayerChapter[] = [
  {
    id: 'ayam-bawang',
    number: '01',
    badgeLabel: 'AYAM UNGKEP BAWANG',
    title: 'Ayam Ungkep Bumbu Bawang',
    description:
      'Diungkep perlahan dengan racikan bawang putih dan rempah pilihan lalu digoreng garing keemasan hingga meresap ke tulang.',
    specs: [
      { label: 'Tekstur', value: 'Kulit garing renyah, daging tetap lembut' },
      { label: 'Aroma', value: 'Bumbu bawang meresap sampai ke tulang' },
    ],
    side: 'left',
    layerSrc: '/images/layer-ayam.png',
    transformOrigin: '28% 46%',
    liftScale: 1.24,
    liftX: -10,
    liftY: -32,
    liftRotate: -2.5,
    liftRange: [0.12, 0.17, 0.23, 0.29],
    cardRange: [0.13, 0.17, 0.23, 0.28],
  },
  {
    id: 'kremesan-bawang',
    number: '02',
    badgeLabel: 'KREMESAN & BAWANG UTUH',
    title: 'Kremesan & Bawang Goreng Utuh',
    description:
      'Taburan kremes gurih melimpah berpadu dengan siung bawang putih dan bawang merah utuh yang digoreng manis harum.',
    specs: [
      { label: 'Bawang', value: 'Siung utuh lembut, manis tanpa rasa getir' },
      { label: 'Kremesan', value: 'Taburan gurih renyah di setiap suapan' },
    ],
    side: 'left',
    layerSrc: '/images/layer-bawang.png',
    transformOrigin: '42% 53%',
    liftScale: 1.28,
    liftX: 8,
    liftY: -34,
    liftRotate: 2.5,
    liftRange: [0.31, 0.36, 0.44, 0.49],
    cardRange: [0.32, 0.36, 0.44, 0.48],
  },
  {
    id: 'sambal-ulek',
    number: '03',
    badgeLabel: 'SAMBAL BAWANG ULEK',
    title: 'Sambal Bawang Ulek Segar',
    description:
      'Ulekan  cabai rawit merah segar yang disiram minyak bawang panas, menghadirkan pedas gurih yang bikin nagih.',
    specs: [
      { label: 'Racikan', value: 'Rawit merah segar diulek setiap hari' },
      { label: 'Varian', value: 'Tersedia juga Sambal Bawang Pete' },
    ],
    side: 'right',
    layerSrc: '/images/layer-sambal.png',
    transformOrigin: '48% 77%',
    liftScale: 1.32,
    liftX: 0,
    liftY: -34,
    liftRotate: 0,
    liftRange: [0.53, 0.57, 0.64, 0.69],
    cardRange: [0.54, 0.57, 0.64, 0.68],
  },
  {
    id: 'pelengkap-special',
    number: '04',
    badgeLabel: 'PELENGKAP',
    title: 'Tahu, Tempe & Lalapan Segar',
    description:
      'Tahu kuning lembut, tempe goreng garing berbumbu bawang, serta irisan timun segar sebagai pelengkap seporsi utuh.',
    specs: [
      { label: 'Lauk', value: 'Tahu kuning & tempe goreng bumbu' },
      { label: 'Segar', value: 'Irisan timun' },
    ],
    side: 'right',
    layerSrc: '/images/layer-pelengkap.png',
    transformOrigin: '74% 66%',
    liftScale: 1.24,
    liftX: 12,
    liftY: -30,
    liftRotate: 2,
    liftRange: [0.71, 0.76, 0.84, 0.89],
    cardRange: [0.72, 0.76, 0.84, 0.88],
  },
];

function LiftedFoodLayer({
  chapter,
  smoothProgress,
  baseBrightness,
}: {
  chapter: LayerChapter;
  smoothProgress: MotionValue<number>;
  baseBrightness: MotionValue<number>;
}) {
  const lift = useTransform(smoothProgress, chapter.liftRange, [0, 1, 1, 0]);
  const scale = useTransform(lift, [0, 1], [1, chapter.liftScale]);
  const x = useTransform(lift, [0, 1], [0, chapter.liftX]);
  const y = useTransform(lift, [0, 1], [0, chapter.liftY]);
  const rotate = useTransform(lift, [0, 1], [0, chapter.liftRotate]);
  const zIndex = useTransform(lift, (v) => (v > 0.04 ? 25 : 10));

  const brightness = useTransform([lift, baseBrightness], (latest: number[]) => {
    const [l, b] = latest;
    return b + l * (1.06 - b);
  });
  const shadowY = useTransform(lift, [0, 1], [8, 30]);
  const shadowBlur = useTransform(lift, [0, 1], [12, 24]);
  const shadowAlpha = useTransform(lift, [0, 1], [0.24, 0.58]);
  const filter = useMotionTemplate`brightness(${brightness}) drop-shadow(0px ${shadowY}px ${shadowBlur}px rgba(28, 25, 23, ${shadowAlpha}))`;

  return (
    <motion.div
      aria-hidden="true"
      style={{
        transformOrigin: chapter.transformOrigin,
        scale,
        x,
        y,
        rotate,
        zIndex,
        filter,
      }}
      className="absolute inset-0 pointer-events-none"
    >
      <Image
        src={chapter.layerSrc}
        alt=""
        fill
        sizes="(max-width: 1024px) 75vw, 470px"
        className="object-contain"
      />
    </motion.div>
  );
}

function ScrollyStoryCard({
  chapter,
  smoothProgress,
}: {
  chapter: LayerChapter;
  smoothProgress: MotionValue<number>;
}) {
  const opacity = useTransform(smoothProgress, chapter.cardRange, [0, 1, 1, 0]);
  const y = useTransform(smoothProgress, chapter.cardRange, [24, 0, 0, -24]);
  const positionClass =
    chapter.side === 'left'
      ? 'col-start-1 row-start-1 pt-3 border-t border-stone-300 lg:border-t-0 lg:pt-0 lg:absolute lg:left-6 lg:top-1/2 lg:-translate-y-1/2 lg:w-[44%]'
      : 'col-start-1 row-start-1 pt-3 border-t border-stone-300 lg:border-t-0 lg:pt-0 lg:absolute lg:right-6 lg:top-1/2 lg:-translate-y-1/2 lg:w-[44%]';

  return (
    <motion.article
      style={{ opacity, y }}
      className={`pointer-events-none ${positionClass} z-20`}
    >
      <div className="flex items-center gap-3 mb-1.5 sm:mb-3.5">
        <span className="font-mono text-xs sm:text-sm font-bold text-stone-900 tracking-tight whitespace-nowrap">
          {chapter.number} <span className="text-stone-400">/ 04</span>
        </span>
        <span className="h-[2px] w-7 bg-red-700 shrink-0" aria-hidden="true" />
        <span className="text-[11px] sm:text-xs font-extrabold tracking-[0.16em] uppercase text-red-700">
          {chapter.badgeLabel}
        </span>
      </div>

      <h2 className="text-xl sm:text-3xl lg:text-[2.25rem] xl:text-[2.5rem] font-extrabold text-stone-900 tracking-tight leading-[1.12] mb-1.5 sm:mb-3.5">
        {chapter.title}
      </h2>

      <p className="text-xs sm:text-base text-stone-600 leading-relaxed mb-2.5 sm:mb-6 lg:max-w-md">
        {chapter.description}
      </p>

      <dl className="border-y border-stone-300 divide-y divide-stone-300 lg:max-w-md">
        {chapter.specs.map((spec) => (
          <div
            key={spec.label}
            className="grid grid-cols-12 gap-2 py-2 sm:py-3 items-baseline"
          >
            <dt className="col-span-4 sm:col-span-3 text-[11px] sm:text-xs font-bold uppercase tracking-wider text-stone-500">
              {spec.label}
            </dt>
            <dd className="col-span-8 sm:col-span-9 text-xs sm:text-sm font-semibold text-stone-900">
              {spec.value}
            </dd>
          </div>
        ))}
      </dl>
    </motion.article>
  );
}

export function HeroSection() {
  const containerRef = useRef<HTMLElement>(null);
  const isDesktop = useSyncExternalStore(
    subscribeDesktopMedia,
    getDesktopSnapshot,
    getServerDesktopSnapshot,
  );

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 84px', 'end end'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 150,
    damping: 28,
    mass: 0.2,
  });

  // Garis progres tipis di tepi atas panggung
  const progressBarOpacity = useTransform(smoothProgress, [0.005, 0.03], [0, 1]);

  // Pembuka memudar ke atas saat mulai di-scroll
  const introOpacity = useTransform(smoothProgress, [0, 0.03, 0.11], [1, 1, 0]);
  const introY = useTransform(smoothProgress, [0, 0.03, 0.11], [0, 0, -32]);
  const introPointerEvents = useTransform(introOpacity, (v) =>
    v > 0.2 ? 'auto' : 'none',
  );

  // Pergeseran posisi piring (desktop: tengah -> kanan -> kiri; mobile: tetap stabil di tengah)
  const desktopPlateX = useTransform(
    smoothProgress,
    [0, 0.09, 0.16, 0.49, 0.56, 1],
    ['0%', '0%', '58%', '58%', '-58%', '-58%'],
  );
  const desktopPlateY = useTransform(
    smoothProgress,
    [0, 0.04, 0.12, 1],
    ['28px', '28px', '0px', '0px'],
  );
  const desktopPlateScale = useTransform(
    smoothProgress,
    [0, 0.09, 0.16, 0.89, 0.95, 1],
    [0.96, 0.96, 1.03, 1.03, 1, 1],
  );

  const plateRotate = useTransform(
    smoothProgress,
    [0, 0.09, 0.16, 0.49, 0.56, 0.89, 0.95, 1],
    [0, 0, -2, -2, 2, 2, 0, 0],
  );

  // Kecerahan piring dasar & nasi: meredup saat ada lauk terangkat, kembali terang di Pembuka & Penutup
  const baseBrightness = useTransform(
    smoothProgress,
    [
      0, 0.11, 0.16, 0.24, 0.3, 0.35, 0.45, 0.5, 0.53, 0.57, 0.64, 0.7, 0.75,
      0.85, 0.9, 0.95, 1,
    ],
    [
      1, 1, 0.66, 0.66, 0.88, 0.66, 0.66, 0.88, 0.88, 0.66, 0.66, 0.88, 0.66,
      0.66, 0.95, 1, 1,
    ],
  );
  const basePlateFilter = useMotionTemplate`brightness(${baseBrightness}) drop-shadow(0px 24px 32px rgba(28, 25, 23, 0.3))`;
  const nasiFilter = useMotionTemplate`brightness(${baseBrightness}) drop-shadow(0px 10px 14px rgba(28, 25, 23, 0.26))`;
  const placematBrightness = useTransform(baseBrightness, [0.66, 1], [0.86, 1]);
  const placematFilter = useMotionTemplate`brightness(${placematBrightness})`;

  // Kartu Penutup & Pemesanan
  const closingOpacity = useTransform(smoothProgress, [0.9, 0.95, 1], [0, 1, 1]);
  const closingY = useTransform(smoothProgress, [0.9, 0.95, 1], [24, 0, 0]);
  const closingPointerEvents = useTransform(closingOpacity, (v) =>
    v > 0.2 ? 'auto' : 'none',
  );

  return (
    <section
      id="hero"
      ref={containerRef}
      className="relative bg-[#FAF8F5] border-b-2 border-stone-300"
    >

      <div className="sticky top-16 sm:top-[6.75rem] h-[calc(100svh-4rem)] sm:h-[calc(100svh-6.75rem)] w-full overflow-x-clip overflow-y-clip flex items-center justify-center">
        {/* Garis progres tipis di atas panggung sticky */}
        <motion.div
          aria-hidden="true"
          style={{ opacity: progressBarOpacity }}
          className="absolute top-0 inset-x-0 h-1 bg-stone-200 z-30 pointer-events-none"
        >
          <motion.div
            style={{ scaleX: smoothProgress }}
            className="h-full bg-red-700 origin-left"
          />
        </motion.div>

        {/* Panggung Piring Utama (mobile: 3-baris terpusat identik dengan Pembuka; desktop: kanan-kiri) */}
        <div className="relative w-full max-w-6xl mx-auto h-full px-4 sm:px-6 flex flex-col justify-center lg:flex-row lg:items-center lg:justify-center">
          {/* Baris 1 Mobile: Spacer identik dengan slot judul Pembuka */}
          <div aria-hidden="true" className="h-[52px] sm:h-[68px] shrink-0 lg:hidden" />

          {/* Baris 2 (Mobile Atas / Desktop Tengah): Piring */}
          <div className="relative flex items-center justify-center shrink-0 mt-5 sm:mt-6 lg:mt-0">
            <motion.div
              style={{
                x: isDesktop ? desktopPlateX : '0%',
                y: isDesktop ? desktopPlateY : '0px',
                scale: isDesktop ? desktopPlateScale : 1,
                rotate: isDesktop ? plateRotate : 0,
              }}
              className="relative z-10 w-[clamp(175px,29svh,min(70vw,270px))] lg:w-[400px] xl:w-[450px] aspect-square flex items-center justify-center will-change-transform"
            >
              {/* Tatakan piring bulat solid: menempel rapi di bawah piring sepanjang scroll */}
              <motion.div
                aria-hidden="true"
                style={{ filter: placematFilter }}
                className="absolute -inset-2.5 sm:-inset-3.5 lg:-inset-4 rounded-full bg-[#F0E9DD] border border-[#D6CCC0] shadow-[0_14px_30px_-10px_rgba(28,25,23,0.16),0_4px_10px_-4px_rgba(28,25,23,0.08)] pointer-events-none"
              >
                <PlacematBackdrop />
              </motion.div>

              {/* Piring Dasar + 5 Layer Makanan (diam tenang di awal, lalu terangkat satu per satu saat scroll) */}
              <div className="relative z-10 w-[94%] h-[94%] flex items-center justify-center">
                <motion.div
                  style={{ filter: basePlateFilter }}
                  className="absolute inset-0 pointer-events-none"
                >
                  <Image
                    src="/images/ayam-goreng-bawang-plate.png"
                    alt="Sajian Ayam Goreng Bawang Special Ayam Cedepe lengkap dengan kremesan, bawang utuh goreng, tahu, tempe, dan sambal bawang"
                    fill
                    sizes="(max-width: 1024px) 75vw, 470px"
                    className="object-contain scale-[0.97]"
                    priority
                  />
                </motion.div>

                <motion.div
                  aria-hidden="true"
                  style={{ filter: nasiFilter }}
                  className="absolute inset-0 z-10 pointer-events-none"
                >
                  <Image
                    src="/images/layer-nasi.png"
                    alt=""
                    fill
                    sizes="(max-width: 1024px) 75vw, 470px"
                    className="object-contain"
                    priority
                  />
                </motion.div>

                {LAYER_CHAPTERS.map((chapter) => (
                  <LiftedFoodLayer
                    key={chapter.id}
                    chapter={chapter}
                    smoothProgress={smoothProgress}
                    baseBrightness={baseBrightness}
                  />
                ))}
              </div>
            </motion.div>
          </div>

          {/* Baris 3 (Mobile Bawah Bertumpuk / Desktop lg:contents Absolut): Kartu 01-04 & Penutup */}
          <div className="relative w-full shrink-0 grid items-start mt-10 sm:mt-11 lg:mt-0 h-[262px] sm:h-[300px] lg:h-auto lg:contents">
            {/* Kartu Penjelasan Babak 01 - 04 */}
            {LAYER_CHAPTERS.map((chapter) => (
              <ScrollyStoryCard
                key={chapter.id}
                chapter={chapter}
                smoothProgress={smoothProgress}
              />
            ))}

            {/* Penutup & Pemesanan (Editorial Frameless) */}
            <motion.article
              style={{
                opacity: closingOpacity,
                y: closingY,
                pointerEvents: closingPointerEvents,
              }}
              className="col-start-1 row-start-1 pt-3 border-t border-stone-300 lg:border-t-0 lg:pt-0 lg:absolute lg:right-6 lg:top-1/2 lg:-translate-y-1/2 lg:w-[44%] z-20"
            >
              <div className="flex items-center gap-3 mb-1.5 sm:mb-3">
                <span className="text-[11px] sm:text-xs font-extrabold tracking-[0.16em] uppercase text-red-700">
                  Paket tersedia
                </span>
              </div>

              <h2 className="text-xl sm:text-3xl lg:text-[2.25rem] font-extrabold text-stone-900 tracking-tight leading-[1.12] mb-2 sm:mb-4">
                Pilih Paket Favoritmu
              </h2>

              <div className="border-y border-stone-300 divide-y divide-stone-300 mb-2.5 sm:mb-4 lg:max-w-md">
                {HERO_PACKAGES.map((pkg) => {
                  const isSpecial = pkg.id === 'paket-special';
                  const badgeLabel = pkg.badge ?? (isSpecial ? 'LENGKAP' : null);
                  return (
                    <Link
                      key={pkg.id}
                      href={`/pesan?menu=${pkg.id}`}
                      className="group block py-2 sm:py-3.5 hover:translate-x-1 transition-transform duration-150"
                    >
                      <div className="flex items-baseline justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm sm:text-base font-extrabold text-stone-900 group-hover:text-red-700 transition-colors">
                              {pkg.name}
                            </span>
                            {badgeLabel && (
                              <span className="inline-block bg-red-700 text-white text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full">
                                {badgeLabel}
                              </span>
                            )}
                          </div>
                          <span className="block text-[11px] sm:text-xs font-medium text-stone-600 mt-0.5 leading-snug">
                            {pkg.items}
                          </span>
                        </div>
                        <span className="font-mono text-base sm:text-2xl font-extrabold text-red-700 whitespace-nowrap shrink-0">
                          {pkg.price}
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-stone-700 mb-2.5 sm:mb-4">
                <MapPinIcon className="w-4 h-4 text-red-700 shrink-0" />
                <span className="truncate">
                  {OUTLET_CONFIG.address} &bull; 10.00 - 21.00 WIB
                </span>
              </div>

              <Link
                href="/pesan"
                className="min-h-[44px] sm:min-h-[48px] w-full lg:max-w-md inline-flex items-center justify-center gap-2 px-6 py-2.5 sm:py-3 rounded-xl bg-red-700 hover:bg-red-800 text-white font-bold text-sm sm:text-base shadow-sm hover:-translate-y-0.5 active:scale-[0.98] transition-[transform,background-color] duration-150"
              >
                <WhatsAppIcon className="w-5 h-5 shrink-0" />
                <span>Pesan Sekarang</span>
              </Link>
            </motion.article>
          </div>
        </div>

        {/* Tampilan Pembuka (scroll = 0): Judul atas, Keistimewaan Sajian kiri, Pilihan Paket kanan */}
        <motion.div
          style={{
            opacity: introOpacity,
            y: introY,
            pointerEvents: introPointerEvents,
          }}
          className="absolute inset-0 z-20 flex items-center justify-center"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 w-full flex flex-col justify-center">
            <div className="h-[52px] sm:h-[68px] lg:h-auto flex items-center justify-center lg:block text-center max-w-4xl mx-auto mb-0 lg:mb-4">
              <h1 className="text-2xl sm:text-4xl lg:text-[2.5rem] xl:text-[2.75rem] font-extrabold tracking-tight text-stone-900 leading-[1.08]">
                Jagonya{' '}
                <span className="text-red-700">Ayam Goreng Bawang</span>{' '}
                Special
              </h1>
            </div>

            <div className="flex flex-col lg:grid lg:grid-cols-12 lg:gap-8 lg:items-center">
              {/* Kolom Kiri Desktop: Keistimewaan Sajian (statis) */}
              <div className="hidden lg:flex lg:col-span-3 flex-col items-end text-right">
                <span className="text-[11px] font-extrabold tracking-widest uppercase text-red-700 mb-2">
                  Keistimewaan Sajian
                </span>

                <div className="w-full divide-y divide-stone-300 border-y border-stone-300 mb-4">
                  {INTRO_HIGHLIGHTS.map((item) => (
                    <div key={item.number} className="w-full text-right py-3">
                      <div className="flex items-start flex-row-reverse gap-2.5">
                        <span className="w-6 h-6 rounded-lg text-[11px] font-extrabold flex items-center justify-center shrink-0 border bg-stone-200 text-stone-900 border-stone-400">
                          {item.number}
                        </span>
                        <div className="min-w-0 flex-1">
                          <span className="block text-sm sm:text-base font-extrabold text-stone-900">
                            {item.title}
                          </span>
                          <span className="block text-xs text-stone-600 leading-relaxed mt-0.5">
                            {item.description}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-end gap-4 text-xs font-semibold text-stone-700">
                  <a
                    href={OUTLET_CONFIG.googleMapsShortUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 min-h-[44px] hover:text-red-700 transition-colors"
                  >
                    <MapPinIcon className="w-4 h-4 text-red-700 shrink-0" />
                    <span>{OUTLET_CONFIG.address}</span>
                  </a>
                  <a
                    href={OUTLET_CONFIG.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 min-h-[44px] hover:text-red-700 transition-colors"
                  >
                    <InstagramIcon className="w-4 h-4 text-red-700 shrink-0" />
                    <span>{OUTLET_CONFIG.instagramHandle}</span>
                  </a>
                </div>
              </div>

              {/* Ruang Tengah untuk Piring (identik dengan Baris 2 Panggung Utama) */}
              <div
                aria-hidden="true"
                className="mt-5 sm:mt-6 lg:mt-0 h-[clamp(175px,29svh,min(70vw,270px))] lg:col-span-6 lg:h-[440px] xl:h-[480px] pointer-events-none"
              />

              {/* Kolom Kanan Desktop / Baris 3 Mobile: Pilihan Paket & CTA */}
              <div className="mt-10 sm:mt-11 lg:mt-0 w-full h-[262px] sm:h-[300px] lg:h-auto pt-3 lg:pt-0 lg:col-span-3 flex flex-col items-start justify-start shrink-0">
                <span className="text-[11px] font-extrabold tracking-widest uppercase text-red-700 mb-1 lg:mb-2">
                  Pilihan Paket
                </span>

                <div className="w-full divide-y divide-stone-300 border-y border-stone-300 mb-2.5 lg:mb-5">
                  {HERO_PACKAGES.map((pkg) => (
                    <div
                      key={pkg.id}
                      className="py-1.5 sm:py-3 lg:py-3.5 flex items-baseline justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm sm:text-base font-extrabold text-stone-900">
                            {pkg.name}
                          </span>
                          {pkg.badge && (
                            <span className="inline-block bg-red-700 text-white text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full">
                              {pkg.badge}
                            </span>
                          )}
                        </div>
                        <span className="block text-[11px] sm:text-xs text-stone-600 mt-0.5 leading-snug">
                          {pkg.items}
                        </span>
                      </div>
                      <span className="font-mono text-base sm:text-2xl font-extrabold text-red-700 whitespace-nowrap shrink-0">
                        {pkg.price}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="w-full grid grid-cols-2 lg:flex lg:flex-col gap-2">
                  <Link
                    href="/pesan"
                    className="min-h-[44px] sm:min-h-[48px] w-full inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-5 py-2.5 sm:py-3 rounded-xl bg-red-700 hover:bg-red-800 text-white font-bold text-xs sm:text-base shadow-sm active:scale-[0.97] transition-[transform,background-color] duration-150"
                  >
                    <WhatsAppIcon className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                    <span className="sm:hidden">Pesan</span>
                    <span className="hidden sm:inline">Pesan Sekarang</span>
                  </Link>
                  <Link
                    href="/pesan"
                    className="min-h-[44px] sm:min-h-[48px] w-full inline-flex items-center justify-center px-3 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-white hover:bg-red-700 text-red-700 hover:text-white font-bold text-xs sm:text-sm border-2 border-red-700 active:scale-[0.97] transition-[transform,background-color,color] duration-150"
                  >
                    <span className="sm:hidden">Lihat Menu</span>
                    <span className="hidden sm:inline">Lihat Menu &amp; Harga</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* 6 Snap-Stops: masing-masing tepat 1 layar di bawah sticky Navbar */}
      <div
        aria-hidden="true"
        className="pointer-events-none -mt-[calc(100svh-4rem)] sm:-mt-[calc(100svh-6.75rem)]"
      >
        <div className="h-[calc(100svh-4rem)] sm:h-[calc(100svh-6.75rem)] snap-start" />
        <div
          id="bedah-sajian"
          className="h-[calc(100svh-4rem)] sm:h-[calc(100svh-6.75rem)] snap-start"
        />
        <div className="h-[calc(100svh-4rem)] sm:h-[calc(100svh-6.75rem)] snap-start" />
        <div className="h-[calc(100svh-4rem)] sm:h-[calc(100svh-6.75rem)] snap-start" />
        <div className="h-[calc(100svh-4rem)] sm:h-[calc(100svh-6.75rem)] snap-start" />
        <div className="h-[calc(100svh-4rem)] sm:h-[calc(100svh-6.75rem)] snap-start" />
      </div>
    </section>
  );
}
