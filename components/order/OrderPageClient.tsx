'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  MapPinIcon,
  MinusIcon,
  PlusIcon,
  ReceiptIcon,
  SearchIcon,
  WhatsAppIcon,
} from '@/components/ui/CulinaryIcons';
import { DeliveryMapModal } from '@/components/order/DeliveryMapModal';
import { MENU_CATEGORIES, MENU_ITEMS, OUTLET_CONFIG } from '@/config/site';
import { confirmResetOrder, confirmWhatsAppOrder, showSolidToast } from '@/lib/alerts';
import { formatDistanceKm } from '@/lib/geo';
import { formatRupiah } from '@/lib/utils';
import {
  buildWhatsAppOrderMessage,
  buildWhatsAppUrl,
  calculateOrderTotal,
  type SelectedOrderLine,
} from '@/lib/whatsapp';
import type { DeliveryDetails, DeliveryLocation, OrderType } from '@/types/menu';

const ORDER_TYPE_OPTIONS: { value: OrderType; label: string }[] = [
  { value: 'Take Away', label: 'Take Away' },
  { value: 'Dine-in', label: 'Dine-in' },
  { value: 'Delivery', label: 'Delivery' },
];

function buildInitialQuantities(preselectedMenuId: string | null): Record<string, number> {
  if (!preselectedMenuId) return {};
  const exists = MENU_ITEMS.some((item) => item.id === preselectedMenuId);
  return exists ? { [preselectedMenuId]: 1 } : {};
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function buildOrderPreviewHtml(
  lines: SelectedOrderLine[],
  customerName: string,
  orderType: OrderType,
  total: number,
  delivery?: DeliveryDetails | null,
): string {
  const rows = lines
    .map(
      (line) =>
        `<div class="flex justify-between py-1 border-b border-stone-200"><span>${escapeHtml(line.item.name)} x${line.quantity}</span><span>${formatRupiah(line.item.price * line.quantity)}</span></div>`,
    )
    .join('');

  const deliveryHtml =
    orderType === 'Delivery' && delivery
      ? `
        <div class="mt-2.5 p-3 bg-white border border-stone-200 rounded-xl text-xs space-y-1">
          <p class="font-bold text-stone-900">Alamat Pengantaran (${formatDistanceKm(delivery.location.distanceKm)}):</p>
          <p class="text-stone-700">${escapeHtml(delivery.location.address)}</p>
          <p class="text-stone-700"><span class="font-semibold">Patokan:</span> ${escapeHtml(delivery.addressDetail)}</p>
          ${delivery.recipientPhone?.trim() ? `<p class="text-stone-700"><span class="font-semibold">HP Penerima:</span> ${escapeHtml(delivery.recipientPhone.trim())}</p>` : ''}
          <p class="text-stone-500 pt-1 border-t border-stone-200">Titik Google Maps ikut terkirim ke WA. Ongkir dicek admin.</p>
        </div>
      `
      : '';

  return `
    <div class="text-left text-sm text-stone-800">
      <p class="mb-2 font-bold">Pemesan: ${escapeHtml(customerName)} (${escapeHtml(orderType)})</p>
      <div class="p-3.5 bg-[#FAF8F5] border border-stone-200 rounded-xl font-mono text-xs">
        ${rows}
        <div class="flex justify-between pt-2.5 mt-1.5 font-extrabold text-sm text-red-700">
          <span>TOTAL Pesanan</span>
          <span>${formatRupiah(total)}</span>
        </div>
      </div>
      ${deliveryHtml}
    </div>
  `;
}

export function OrderPageClient() {
  const searchParams = useSearchParams();
  const initialMenuParam = searchParams.get('menu');

  const [quantities, setQuantities] = useState<Record<string, number>>(() =>
    buildInitialQuantities(initialMenuParam),
  );
  const [selectedCategory, setSelectedCategory] = useState<'semua' | 'lauk' | 'sambal' | 'pelengkap'>('semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [orderType, setOrderType] = useState<OrderType>('Take Away');
  const [deliveryLocation, setDeliveryLocation] = useState<DeliveryLocation | null>(null);
  const [addressDetail, setAddressDetail] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [isMapModalOpen, setIsMapModalOpen] = useState(false);
  const [notes, setNotes] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const incrementMenu = (menuId: string) => {
    setQuantities((prev) => ({
      ...prev,
      [menuId]: (prev[menuId] ?? 0) + 1,
    }));
  };

  const decrementMenu = (menuId: string) => {
    setQuantities((prev) => {
      const current = prev[menuId] ?? 0;
      if (current <= 1) {
        const next = { ...prev };
        delete next[menuId];
        return next;
      }
      return { ...prev, [menuId]: current - 1 };
    });
  };

  const removeMenu = (menuId: string) => {
    setQuantities((prev) => {
      const next = { ...prev };
      delete next[menuId];
      return next;
    });
  };

  const clearOrder = () => {
    confirmResetOrder(() => {
      setQuantities({});
      showSolidToast('Daftar pesanan dikosongkan', 'info');
    });
  };

  const packageMenus = MENU_ITEMS.filter((item) => item.isPackage);
  const addOnMenus = MENU_ITEMS.filter((item) => !item.isPackage);

  const filteredAddOns = addOnMenus.filter((item) => {
    const matchCategory = selectedCategory === 'semua' || item.category === selectedCategory;
    const query = searchQuery.trim().toLowerCase();
    const matchSearch =
      !query ||
      item.name.toLowerCase().includes(query) ||
      item.description.toLowerCase().includes(query);
    return matchCategory && matchSearch;
  });

  const selectedLines: SelectedOrderLine[] = MENU_ITEMS.filter(
    (item) => (quantities[item.id] ?? 0) > 0,
  ).map((item) => ({ item, quantity: quantities[item.id] ?? 0 }));

  const totalItems = selectedLines.reduce((sum, line) => sum + line.quantity, 0);
  const totalAmount = calculateOrderTotal(selectedLines);

  const handleSubmitOrder = (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);

    if (selectedLines.length === 0) {
      setErrorMessage('Pilih minimal 1 menu terlebih dahulu.');
      return;
    }

    if (!customerName.trim()) {
      setErrorMessage('Mohon isi nama pemesan.');
      return;
    }

    if (orderType === 'Delivery') {
      if (!deliveryLocation) {
        setErrorMessage('Mohon pilih titik lokasi di peta terlebih dahulu.');
        return;
      }
      if (!addressDetail.trim()) {
        setErrorMessage('Mohon isi detail alamat atau patokan pengantaran.');
        return;
      }
    }

    const deliveryDetails: DeliveryDetails | null =
      orderType === 'Delivery' && deliveryLocation
        ? {
            location: deliveryLocation,
            addressDetail: addressDetail.trim(),
            recipientPhone: recipientPhone.trim() || undefined,
          }
        : null;

    setIsSubmitting(true);
    const waMessage = buildWhatsAppOrderMessage(
      selectedLines,
      customerName,
      orderType,
      notes,
      deliveryDetails,
    );
    const waUrl = buildWhatsAppUrl(OUTLET_CONFIG.whatsappNumber, waMessage);
    const previewHtml = buildOrderPreviewHtml(
      selectedLines,
      customerName.trim(),
      orderType,
      totalAmount,
      deliveryDetails,
    );

    setTimeout(() => {
      setIsSubmitting(false);
      confirmWhatsAppOrder(previewHtml, () => {
        window.open(waUrl, '_blank', 'noopener,noreferrer');
        showSolidToast('Membuka WhatsApp Ayam Cedepe BSD...', 'success');
      });
    }, 150);
  };

  return (
    <div className="pt-6 sm:pt-8 pb-28 lg:pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-8 items-start">
          {/* Kolom Kiri: Pemilihan Menu */}
          <div className="lg:col-span-8 space-y-7 sm:space-y-10">
            {/* 01 — Menu Paket */}
            <section aria-labelledby="heading-paket-order">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex items-center justify-center bg-red-700 text-white font-mono text-xs font-extrabold px-2.5 py-1 rounded-full">
                    01
                  </span>
                  <h2
                    id="heading-paket-order"
                    className="text-lg sm:text-xl font-extrabold text-stone-900"
                  >
                    Menu Paket
                  </h2>
                </div>
                <span className="text-xs font-medium text-stone-600">
                  Sudah termasuk nasi &amp; sambal
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                {packageMenus.map((pkg) => {
                  const qty = quantities[pkg.id] ?? 0;
                  const isSpecial = pkg.id === 'paket-special';
                  return (
                    <div
                      key={pkg.id}
                      data-package-id={pkg.id}
                      className={`bg-white rounded-xl sm:rounded-2xl overflow-hidden flex flex-row sm:flex-col border-2 transition-colors duration-150 ${
                        qty > 0 ? 'border-red-700' : 'border-stone-200 hover:border-red-700'
                      }`}
                    >
                      <div className="relative w-28 shrink-0 sm:w-full sm:aspect-16/10 bg-stone-100 overflow-hidden border-r sm:border-r-0 sm:border-b border-stone-200">
                        <Image
                          src={pkg.imageSrc}
                          alt={pkg.imageAlt}
                          fill
                          sizes="(max-width: 640px) 112px, 420px"
                          className="object-cover"
                          priority
                        />
                      </div>

                      <div className="p-3 sm:p-5 flex-1 min-w-0 flex flex-col justify-between gap-2.5 sm:gap-4">
                        <div>
                          <div className="flex items-baseline justify-between gap-1.5 sm:gap-2">
                            <h3 className="text-sm sm:text-lg font-extrabold text-stone-900">
                              {pkg.name}
                            </h3>
                            <span className="font-mono text-sm sm:text-lg font-extrabold text-red-700 whitespace-nowrap shrink-0 tabular-nums">
                              {formatRupiah(pkg.price)}
                            </span>
                          </div>
                          <p className="text-[11px] sm:text-xs text-stone-600 mt-1 sm:mt-1.5 leading-snug sm:leading-relaxed line-clamp-2 sm:line-clamp-none">
                            {pkg.inclusions?.join(' · ')}
                          </p>
                        </div>

                        {qty === 0 ? (
                          <button
                            type="button"
                            onClick={() => incrementMenu(pkg.id)}
                            className={`min-h-9 sm:min-h-11 w-full inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer active:scale-[0.98] transition-[transform,background-color,color] duration-150 ${
                              isSpecial
                                ? 'bg-red-700 hover:bg-red-800 text-white border-2 border-red-700'
                                : 'bg-white hover:bg-red-700 text-red-700 hover:text-white border-2 border-red-700'
                            }`}
                          >
                            <PlusIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                            <span>Tambah Paket</span>
                          </button>
                        ) : (
                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => decrementMenu(pkg.id)}
                              aria-label={`Kurangi ${pkg.name}`}
                              className="min-w-9 min-h-9 sm:min-w-11 sm:min-h-11 inline-flex items-center justify-center rounded-xl bg-stone-100 hover:bg-stone-200 active:scale-95 text-stone-900 border-2 border-stone-300 cursor-pointer transition-[transform,background-color] duration-150"
                            >
                              <MinusIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                            </button>
                            <motion.span
                              key={qty}
                              initial={{ scale: 0.85 }}
                              animate={{ scale: 1 }}
                              transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                              className="font-mono text-xs sm:text-sm font-extrabold text-stone-900 tabular-nums"
                            >
                              {qty} porsi
                            </motion.span>
                            <button
                              type="button"
                              onClick={() => incrementMenu(pkg.id)}
                              aria-label={`Tambah ${pkg.name}`}
                              className="min-w-9 min-h-9 sm:min-w-11 sm:min-h-11 inline-flex items-center justify-center rounded-xl bg-red-700 hover:bg-red-800 active:scale-95 text-white cursor-pointer transition-[transform,background-color] duration-150"
                            >
                              <PlusIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* 02 — Menu Tambahan & Sambal (2-Column Illustrated Cards) */}
            <section aria-labelledby="heading-tambahan-order">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex items-center justify-center bg-red-700 text-white font-mono text-xs font-extrabold px-2.5 py-1 rounded-full">
                    02
                  </span>
                  <h2
                    id="heading-tambahan-order"
                    className="text-lg sm:text-xl font-extrabold text-stone-900"
                  >
                    Menu Tambahan &amp; Sambal
                  </h2>
                </div>

                <div className="relative">
                  <SearchIcon className="w-4 h-4 text-stone-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari menu tambahan..."
                    aria-label="Cari menu tambahan"
                    className="w-full sm:w-56 min-h-11 pl-10 pr-3 rounded-xl bg-white border-2 border-stone-300 focus:border-red-700 text-sm text-stone-900 placeholder:text-stone-400 transition-colors"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2 mb-5" role="group" aria-label="Filter kategori menu">
                {MENU_CATEGORIES.map((cat) => {
                  const isActive = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      aria-pressed={isActive}
                      className={`relative overflow-hidden min-h-10 px-3.5 py-2 rounded-xl text-xs font-bold border-2 active:scale-95 transition-[transform,color,border-color] duration-150 cursor-pointer ${
                        isActive
                          ? 'bg-red-700 text-white border-red-700'
                          : 'bg-white text-stone-700 border-stone-200 hover:border-red-700 hover:text-red-700'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="orderCategoryPill"
                          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                          className="absolute inset-0 bg-red-700"
                          aria-hidden="true"
                        />
                      )}
                      <span className="relative z-10">{cat.label}</span>
                    </button>
                  );
                })}
              </div>

              {filteredAddOns.length === 0 ? (
                <div className="bg-white border-2 border-stone-200 rounded-2xl py-8 px-4 text-center">
                  <p className="font-bold text-stone-900 mb-3">
                    Menu &ldquo;{searchQuery}&rdquo; tidak ditemukan
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedCategory('semua');
                    }}
                    className="min-h-10 px-4 py-2 rounded-xl bg-red-700 hover:bg-red-800 active:scale-95 text-white text-xs font-bold cursor-pointer transition-[transform,background-color] duration-150"
                  >
                    Tampilkan Semua Menu
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5 md:gap-3.5">
                  <AnimatePresence mode="popLayout">
                    {filteredAddOns.map((item) => {
                      const qty = quantities[item.id] ?? 0;
                      return (
                        <motion.div
                          layout
                          key={item.id}
                          data-menu-card="addon"
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.97 }}
                          transition={{ type: 'spring', stiffness: 340, damping: 28 }}
                          className={`bg-white rounded-xl md:rounded-2xl p-2.5 md:p-3.5 border-2 flex flex-col md:flex-row md:items-stretch gap-2 md:gap-3.5 transition-colors duration-150 ${
                            qty > 0 ? 'border-red-700' : 'border-stone-200 hover:border-amber-500'
                          }`}
                        >
                          <div className="relative w-full aspect-4/3 md:w-24 md:h-24 md:aspect-auto rounded-lg md:rounded-xl overflow-hidden bg-[#F3ECE2] border border-stone-200 shrink-0 md:self-center">
                            {item.imageSrc ? (
                              <Image
                                src={item.imageSrc}
                                alt={item.imageAlt}
                                fill
                                sizes="(max-width: 768px) 46vw, 96px"
                                className="object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex flex-col items-center justify-center gap-1 px-1.5 text-center bg-[#F3ECE2]">
                                <svg
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth={2}
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  className="w-6 h-6 text-red-700"
                                  aria-hidden="true"
                                >
                                  <circle cx="12" cy="12" r="8" />
                                  <circle cx="12" cy="12" r="4" />
                                </svg>
                                <span className="text-[10px] font-extrabold text-stone-800 leading-tight">
                                  Kol Goreng
                                </span>
                              </div>
                            )}
                          </div>

                          <div className="min-w-0 flex-1 flex flex-col justify-between">
                            <div>
                              <h3 className="text-xs md:text-sm font-extrabold text-stone-900 leading-snug line-clamp-2">
                                {item.name}
                              </h3>
                              <p className="hidden md:block text-xs text-stone-500 mt-1 line-clamp-2 leading-relaxed">
                                {item.description}
                              </p>
                            </div>

                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 mt-2 md:mt-2.5">
                              <span className="font-mono text-xs md:text-sm font-extrabold text-red-700 whitespace-nowrap tabular-nums">
                                {formatRupiah(item.price)}
                              </span>

                              <div className="flex items-center justify-between md:justify-end gap-1.5 w-full md:w-auto shrink-0">
                                {qty > 0 ? (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => decrementMenu(item.id)}
                                      aria-label={`Kurangi ${item.name}`}
                                      className="min-w-7.5 min-h-7.5 md:min-w-8.5 md:min-h-8.5 inline-flex items-center justify-center rounded-xl bg-white hover:bg-stone-100 active:scale-95 text-stone-900 border-2 border-stone-300 cursor-pointer transition-[transform,background-color] duration-150"
                                    >
                                      <MinusIcon className="w-3.5 h-3.5" />
                                    </button>
                                    <motion.span
                                      key={qty}
                                      initial={{ scale: 0.85 }}
                                      animate={{ scale: 1 }}
                                      transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                                      className="w-6 text-center font-mono text-xs font-extrabold text-stone-900 tabular-nums"
                                    >
                                      {qty}
                                    </motion.span>
                                    <button
                                      type="button"
                                      onClick={() => incrementMenu(item.id)}
                                      aria-label={`Tambah ${item.name}`}
                                      className="min-w-7.5 min-h-7.5 md:min-w-8.5 md:min-h-8.5 inline-flex items-center justify-center rounded-xl bg-red-700 hover:bg-red-800 active:scale-95 text-white cursor-pointer transition-[transform,background-color] duration-150"
                                    >
                                      <PlusIcon className="w-3.5 h-3.5" />
                                    </button>
                                  </>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => incrementMenu(item.id)}
                                    aria-label={`Tambah ${item.name}`}
                                    className="w-full md:w-auto min-h-8 md:min-h-9 px-2.5 md:px-3 inline-flex items-center justify-center gap-1 rounded-xl bg-white hover:bg-red-700 active:scale-95 text-stone-900 hover:text-white border-2 border-stone-300 hover:border-red-700 text-[11px] md:text-xs font-bold cursor-pointer transition-[transform,background-color,border-color,color] duration-150"
                                  >
                                    <PlusIcon className="w-3.5 h-3.5" />
                                    <span>Tambah</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>
              )}
            </section>
          </div>

          {/* Kolom Kanan Sticky: Brand Order Sheet */}
          <aside className="lg:col-span-4 lg:sticky lg:top-28">
            <div
              id="checkout-section"
              className="scroll-mt-24 bg-white border-2 border-stone-200 rounded-2xl overflow-hidden shadow-xs"
            >
              <div className="bg-red-700 text-white px-5 py-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <ReceiptIcon className="w-5 h-5 text-amber-300 shrink-0" />
                  <h2 className="text-base sm:text-lg font-extrabold text-white">
                    Daftar Pesanan
                  </h2>
                  {totalItems > 0 && (
                    <span className="inline-block bg-amber-500 text-stone-950 font-mono text-xs font-extrabold px-2.5 py-0.5 rounded-full">
                      {totalItems}
                    </span>
                  )}
                </div>
                {selectedLines.length > 0 && (
                  <button
                    type="button"
                    onClick={clearOrder}
                    className="text-xs font-bold text-amber-200 hover:text-white underline underline-offset-2 cursor-pointer shrink-0"
                  >
                    Reset
                  </button>
                )}
              </div>

              <div className="p-5">
                {selectedLines.length === 0 ? (
                  <div className="py-5 text-center border-b border-stone-200 mb-5">
                    <p className="text-sm font-bold text-stone-900 mb-1">
                      Belum ada menu dipilih
                    </p>
                    <p className="text-xs text-stone-500">
                      Pilih paket atau menu tambahan di sebelah kiri.
                    </p>
                  </div>
                ) : (
                  <div className="mb-5">
                    <div className="divide-y divide-stone-200">
                      <AnimatePresence initial={false}>
                        {selectedLines.map((line) => (
                          <motion.div
                            layout
                            key={line.item.id}
                            initial={{ opacity: 0, x: -8 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 8 }}
                            transition={{ type: 'spring', stiffness: 340, damping: 28 }}
                            className="py-3 space-y-2 text-sm"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="font-bold text-stone-900 leading-snug">
                                {line.item.name}
                              </span>
                              <span className="font-mono font-bold text-stone-900 tabular-nums shrink-0">
                                {formatRupiah(line.item.price * line.quantity)}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-xs text-stone-500 tabular-nums">
                                {formatRupiah(line.item.price)}
                              </span>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => decrementMenu(line.item.id)}
                                  aria-label={`Kurangi ${line.item.name}`}
                                  className="min-w-7 min-h-7 inline-flex items-center justify-center rounded-lg bg-white hover:bg-stone-100 active:scale-95 text-stone-900 border-2 border-stone-300 cursor-pointer transition-[transform,background-color] duration-150"
                                >
                                  <MinusIcon className="w-3.5 h-3.5" />
                                </button>
                                <motion.span
                                  key={line.quantity}
                                  initial={{ scale: 0.85 }}
                                  animate={{ scale: 1 }}
                                  transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                                  className="w-6 text-center font-mono text-xs font-extrabold text-stone-900 tabular-nums"
                                >
                                  {line.quantity}
                                </motion.span>
                                <button
                                  type="button"
                                  onClick={() => incrementMenu(line.item.id)}
                                  aria-label={`Tambah ${line.item.name}`}
                                  className="min-w-7 min-h-7 inline-flex items-center justify-center rounded-lg bg-red-700 hover:bg-red-800 active:scale-95 text-white cursor-pointer transition-[transform,background-color] duration-150"
                                >
                                  <PlusIcon className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeMenu(line.item.id)}
                                  aria-label={`Hapus ${line.item.name}`}
                                  className="min-w-7 min-h-7 ml-1 inline-flex items-center justify-center rounded-lg bg-white hover:bg-red-700 active:scale-95 text-red-700 hover:text-white border-2 border-red-700 cursor-pointer transition-[transform,background-color,color] duration-150"
                                >
                                  <svg
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth={2.2}
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    className="w-3.5 h-3.5"
                                    aria-hidden="true"
                                  >
                                    <path d="M3 6h18" />
                                    <path d="M8 6V4h8v2" />
                                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                                    <path d="M10 11v6" />
                                    <path d="M14 11v6" />
                                  </svg>
                                </button>
                              </div>
                            </div>
                          </motion.div>
                        ))}
                      </AnimatePresence>
                    </div>
                    <div className="flex items-center justify-between border-t-2 border-red-700 pt-3 mt-3">
                      <span className="text-sm sm:text-base font-extrabold text-stone-900">
                        Total Pesanan
                      </span>
                      <motion.span
                        key={totalAmount}
                        initial={{ scale: 0.9 }}
                        animate={{ scale: 1 }}
                        transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                        className="font-mono text-lg sm:text-xl font-extrabold text-red-700 tabular-nums"
                      >
                        {formatRupiah(totalAmount)}
                      </motion.span>
                    </div>
                  </div>
                )}

                <form onSubmit={handleSubmitOrder} noValidate className="space-y-4">
                  {errorMessage && (
                    <div
                      role="alert"
                      className="bg-red-700 text-white rounded-xl p-3 text-xs sm:text-sm font-bold"
                    >
                      {errorMessage}
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="customer-name"
                      className="block text-xs sm:text-sm font-bold text-stone-900 mb-1.5"
                    >
                      Nama Pemesan <span className="text-red-700">*</span>
                    </label>
                    <input
                      id="customer-name"
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => {
                        setCustomerName(e.target.value);
                        if (errorMessage) setErrorMessage(null);
                      }}
                      placeholder="Contoh: Budi (Kantor BSD)"
                      className="w-full min-h-11.5 px-4 rounded-xl bg-white border-2 border-stone-300 focus:border-red-700 text-sm font-medium text-stone-900 placeholder:text-stone-400 transition-colors"
                    />
                  </div>

                  <div>
                    <div className="grid grid-cols-3 gap-1.5 sm:gap-2" role="group" aria-label="Cara Pengambilan">
                      {ORDER_TYPE_OPTIONS.map((option) => {
                        const isSelected = orderType === option.value;
                        return (
                          <button
                            key={option.value}
                            type="button"
                            onClick={() => {
                              setOrderType(option.value);
                              if (errorMessage) setErrorMessage(null);
                            }}
                            aria-pressed={isSelected}
                            className={`min-h-11 px-1.5 py-2 rounded-xl text-xs font-bold border-2 whitespace-nowrap cursor-pointer transition-colors duration-150 ${
                              isSelected
                                ? 'bg-red-700 text-white border-red-700'
                                : 'bg-white text-stone-700 border-stone-300 hover:border-red-700 hover:text-red-700'
                            }`}
                          >
                            {option.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {orderType === 'Delivery' && (
                    <div className="bg-[#FAF8F5] border-2 border-stone-300 rounded-xl p-3.5 space-y-3">
                      <div>
                        <span className="block text-xs sm:text-sm font-bold text-stone-900 mb-1.5">
                          Titik Lokasi Pengantaran <span className="text-red-700">*</span>
                        </span>

                        {deliveryLocation ? (
                          <div className="bg-white border-2 border-stone-300 rounded-xl p-3 space-y-2.5">
                            <div className="flex items-start gap-2">
                              <MapPinIcon className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-bold text-stone-900 leading-snug">
                                  {deliveryLocation.address}
                                </p>
                                <p className="text-[11px] font-medium text-stone-600 mt-1">
                                  Estimasi jarak {formatDistanceKm(deliveryLocation.distanceKm)} dari outlet
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => setIsMapModalOpen(true)}
                              className="w-full min-h-9 px-3 py-1.5 rounded-xl bg-white hover:bg-red-700 text-red-700 hover:text-white border-2 border-red-700 text-xs font-bold cursor-pointer transition-colors duration-150"
                            >
                              Ubah Titik
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setIsMapModalOpen(true)}
                            className="w-full min-h-11 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-red-700 text-red-700 hover:text-white border-2 border-red-700 text-xs sm:text-sm font-bold cursor-pointer transition-colors duration-150"
                          >
                            <MapPinIcon className="w-4 h-4 shrink-0" />
                            <span>Pilih Titik / Cari Alamat di Peta</span>
                          </button>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="delivery-address-detail"
                          className="block text-xs sm:text-sm font-bold text-stone-900 mb-1.5"
                        >
                          Detail Alamat / Patokan <span className="text-red-700">*</span>
                        </label>
                        <input
                          id="delivery-address-detail"
                          type="text"
                          required
                          value={addressDetail}
                          onChange={(e) => {
                            setAddressDetail(e.target.value);
                            if (errorMessage) setErrorMessage(null);
                          }}
                          placeholder="Contoh: Blok B No. 12, pagar hitam, titip satpam"
                          className="w-full min-h-11 px-3.5 rounded-xl bg-white border-2 border-stone-300 focus:border-red-700 text-xs sm:text-sm font-medium text-stone-900 placeholder:text-stone-400 transition-colors"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="delivery-recipient-phone"
                          className="block text-xs sm:text-sm font-bold text-stone-900 mb-1.5"
                        >
                          No. HP Penerima (Opsional)
                        </label>
                        <input
                          id="delivery-recipient-phone"
                          type="tel"
                          value={recipientPhone}
                          onChange={(e) => setRecipientPhone(e.target.value)}
                          placeholder="Contoh: 0812-3456-7890"
                          className="w-full min-h-11 px-3.5 rounded-xl bg-white border-2 border-stone-300 focus:border-red-700 text-xs sm:text-sm font-medium text-stone-900 placeholder:text-stone-400 transition-colors"
                        />
                      </div>

                      <p className="text-[11px] font-medium text-stone-600 leading-snug">
                        Ongkir menyesuaikan, akan dikonfirmasi admin.
                      </p>
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="order-notes"
                      className="block text-xs sm:text-sm font-bold text-stone-900 mb-1.5"
                    >
                      Catatan (Opsional)
                    </label>
                    <textarea
                      id="order-notes"
                      rows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Contoh: Digoreng sangat matang, pisahkan sambal, dsb."
                      className="w-full p-3.5 rounded-xl bg-white border-2 border-stone-300 focus:border-red-700 text-sm font-medium text-stone-900 placeholder:text-stone-400 transition-colors"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full min-h-12.5 inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 active:scale-[0.98] disabled:bg-stone-500 text-white font-bold text-sm sm:text-base shadow-sm transition-[transform,background-color] duration-150 cursor-pointer"
                  >
                    <WhatsAppIcon className="w-5 h-5 shrink-0" />
                    <span>
                      {isSubmitting ? 'Menyiapkan...' : 'Buat Pesanan'}
                    </span>
                  </button>
                </form>
              </div>
            </div>
          </aside>
        </div>
      </div>

      <AnimatePresence>
        {totalItems > 0 && (
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 340, damping: 28 }}
            className="fixed bottom-0 inset-x-0 z-40 lg:hidden bg-red-800 text-white border-t-2 border-amber-500 px-4 py-3"
          >
            <div className="max-w-xl mx-auto flex items-center justify-between gap-3">
              <div>
                <span className="block text-xs font-bold text-amber-300">
                  {totalItems} item
                </span>
                <motion.span
                  key={totalAmount}
                  initial={{ scale: 0.9 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                  className="block font-mono text-lg font-extrabold text-white tabular-nums"
                >
                  {formatRupiah(totalAmount)}
                </motion.span>
              </div>
              <a
                href="#checkout-section"
                className="min-h-11 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 active:scale-95 text-white font-bold text-sm shrink-0 transition-[transform,background-color] duration-150"
              >
                <WhatsAppIcon className="w-4 h-4" />
                <span>Lanjut Pesan</span>
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <DeliveryMapModal
        isOpen={isMapModalOpen}
        initialLocation={deliveryLocation}
        onClose={() => setIsMapModalOpen(false)}
        onConfirm={(location) => {
          setDeliveryLocation(location);
          setIsMapModalOpen(false);
          if (errorMessage) setErrorMessage(null);
        }}
      />
    </div>
  );
}
