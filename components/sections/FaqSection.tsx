'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDownIcon, WhatsAppIcon } from '@/components/ui/CulinaryIcons';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import { FAQ_ITEMS, OUTLET_CONFIG } from '@/config/site';

export function FaqSection() {
  const [openId, setOpenId] = useState<string | null>(FAQ_ITEMS[0].id);

  const toggleItem = (id: string) => {
    setOpenId((current) => (current === id ? null : id));
  };

  return (
    <section
      id="faq"
      className="snap-start overflow-x-clip py-10 sm:py-12 lg:py-8 lg:min-h-[calc(100svh-6.75rem)] lg:flex lg:items-center bg-[#FAF8F5]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 w-full grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
        <ScrollReveal variant="fade-left" className="lg:col-span-4 lg:sticky lg:top-28">
          <div className="flex items-center gap-3 mb-2.5">
            <span className="h-[2px] w-7 bg-red-700 shrink-0" aria-hidden="true" />
            <span className="text-[11px] sm:text-xs font-extrabold tracking-[0.16em] uppercase text-red-700">
              INFORMASI PELANGGAN
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-stone-900 tracking-tight mb-3">
            Pertanyaan yang Sering Diajukan
          </h2>
          <p className="text-sm sm:text-base text-stone-600 mb-5 leading-relaxed">
            Informasi lengkap seputar paket menu, sambal bawang pete, pemesanan nasi box, dan lokasi
            outlet kami di Ruko YC HUB, BSD City.
          </p>
          <a
            href={`https://wa.me/${OUTLET_CONFIG.whatsappNumber}?text=${encodeURIComponent('Halo Ayam Cedepe BSD, saya ingin bertanya tentang menu dan pemesanan.')}`}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] text-white font-bold text-sm transition-[transform,background-color] duration-200"
          >
            <WhatsAppIcon className="w-4 h-4 shrink-0" />
            <span>Tanya Admin</span>
          </a>
        </ScrollReveal>

        <div className="lg:col-span-8 space-y-2">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openId === item.id;
            return (
              <ScrollReveal key={item.id} variant="fade-up" delayMs={idx * 75}>
                <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden shadow-xs hover:shadow-md transition-shadow duration-200">
                  <h3>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={`answer-${item.id}`}
                      onClick={() => toggleItem(item.id)}
                      className={`w-full min-h-[48px] px-4 sm:px-5 py-3 text-left flex items-center justify-between gap-4 text-sm sm:text-base font-bold transition-colors duration-200 cursor-pointer ${
                        isOpen ? 'bg-red-700 text-white' : 'bg-white text-stone-900 hover:bg-stone-50'
                      }`}
                    >
                      <span>{item.question}</span>
                      <ChevronDownIcon
                        className={`w-5 h-5 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                  </h3>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        id={`answer-${item.id}`}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                        className="overflow-hidden"
                      >
                        <div className="px-4 sm:px-5 py-3 border-t border-stone-200 bg-white text-xs sm:text-sm text-stone-700 leading-relaxed">
                          {item.answer}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </ScrollReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
