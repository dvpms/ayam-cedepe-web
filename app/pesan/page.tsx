import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import { OrderPageClient } from '@/components/order/OrderPageClient';
import { OUTLET_CONFIG } from '@/config/site';

export const metadata: Metadata = {
  title: 'Pesan Online Ayam Cedepe BSD | Ruko YC HUB, BSD City',
  description:
    'Pilih Paket Cedepe 20K, Paket Special 30K, kulit goreng bawang, dan sambal bawang pete untuk dikirim langsung ke WhatsApp Ayam Cedepe BSD.',
  alternates: {
    canonical: '/pesan',
  },
};

function OrderPageLoading() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pb-16">
      <div className="bg-white border border-stone-200 rounded-2xl px-6 py-8 text-center text-sm font-bold text-stone-700">
        Memuat daftar menu pemesanan Ayam Cedepe BSD...
      </div>
    </div>
  );
}

export default function OrderPage() {
  return (
    <>
      <Navbar mode="order" />
      <main className="flex-1 bg-[#FAF8F5]">
        <div className="animate-hero-fade-up max-w-6xl mx-auto px-4 sm:px-6 pt-10 sm:pt-14 pb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-3">
              <span className="h-[2px] w-7 bg-red-700 shrink-0" aria-hidden="true" />
              <span className="text-[11px] sm:text-xs font-extrabold tracking-[0.16em] uppercase text-red-700">
                PEMESANAN VIA WHATSAPP
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-stone-900 tracking-tight">
              Pesan Ayam Cedepe BSD
            </h1>
            <p className="text-sm sm:text-base text-stone-600 mt-1.5 max-w-2xl">
              Pilih menu favorit atau gunakan paket cepat di bawah, lalu kirim langsung ke admin
              outlet di {OUTLET_CONFIG.address} ({OUTLET_CONFIG.phoneDisplay}).
            </p>
          </div>
          <Link
            href="/"
            className="hidden md:inline-flex min-h-[44px] self-start md:self-auto items-center px-4 py-2.5 rounded-xl bg-white hover:bg-stone-100 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] text-stone-900 text-sm font-bold border border-stone-200 transition-[transform,background-color] duration-200"
          >
            Kembali ke Halaman Utama
          </Link>
        </div>

        <Suspense fallback={<OrderPageLoading />}>
          <OrderPageClient />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
