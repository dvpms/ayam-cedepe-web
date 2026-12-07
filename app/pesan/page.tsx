import type { Metadata } from 'next';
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="bg-white border-2 border-stone-200 rounded-2xl px-6 py-8 text-center text-sm font-bold text-stone-700">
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
        <div className="border-b-2 border-stone-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-7 sm:pt-10 pb-5 sm:pb-6">
            <div className="flex items-center gap-2.5 mb-2.5">
              <span className="h-0.75 w-6 bg-red-700 rounded-full shrink-0" aria-hidden="true" />
              <span className="h-0.75 w-3 bg-amber-500 rounded-full shrink-0" aria-hidden="true" />
              <span className="text-[11px] sm:text-xs font-extrabold tracking-[0.16em] uppercase text-red-700">
                PEMESANAN ONLINE
              </span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-stone-900 tracking-tight">
              Pesan Ayam Cedepe
            </h1>
            <p className="text-xs sm:text-sm font-medium text-stone-600 mt-1.5">
              {OUTLET_CONFIG.address} &bull; {OUTLET_CONFIG.openingHoursText}
            </p>
          </div>
        </div>

        <Suspense fallback={<OrderPageLoading />}>
          <OrderPageClient />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
