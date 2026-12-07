'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { CloseIcon, MapPinIcon, SearchIcon } from '@/components/ui/CulinaryIcons';
import { OUTLET_CONFIG } from '@/config/site';
import { showSolidToast } from '@/lib/alerts';
import { calculateEstimatedRoadDistanceKm, formatDistanceKm } from '@/lib/geo';
import type { DeliveryLocation } from '@/types/menu';

const DeliveryMapCanvas = dynamic(
  () => import('./DeliveryMapCanvas').then((mod) => mod.DeliveryMapCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full flex items-center justify-center bg-stone-100 text-sm font-bold text-stone-700">
        Memuat peta...
      </div>
    ),
  },
);

interface SearchResultItem {
  id: string;
  label: string;
  address: string;
  lat: number;
  lng: number;
}

interface DeliveryMapModalProps {
  isOpen: boolean;
  initialLocation: DeliveryLocation | null;
  onClose: () => void;
  onConfirm: (location: DeliveryLocation) => void;
}

function DeliveryMapModalBody({
  initialLocation,
  onClose,
  onConfirm,
}: Omit<DeliveryMapModalProps, 'isOpen'>) {
  const defaultCoords = initialLocation
    ? { lat: initialLocation.lat, lng: initialLocation.lng }
    : { lat: OUTLET_CONFIG.coordinates.lat, lng: OUTLET_CONFIG.coordinates.lng };

  const defaultDistance = initialLocation
    ? initialLocation.distanceKm
    : calculateEstimatedRoadDistanceKm(
        OUTLET_CONFIG.coordinates.lat,
        OUTLET_CONFIG.coordinates.lng,
        defaultCoords.lat,
        defaultCoords.lng,
      );

  const [coords, setCoords] = useState(defaultCoords);
  const [distanceKm, setDistanceKm] = useState(defaultDistance);
  const [address, setAddress] = useState(
    initialLocation?.address ?? `${OUTLET_CONFIG.address}, ${OUTLET_CONFIG.city}`,
  );
  const [isResolvingAddress, setIsResolvingAddress] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResultItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [isLocatingGps, setIsLocatingGps] = useState(false);

  const [flyTarget, setFlyTarget] = useState<{
    lat: number;
    lng: number;
    seq: number;
  } | null>(null);

  const flySeqRef = useRef(0);
  const reverseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reverseAbortRef = useRef<AbortController | null>(null);
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchAbortRef = useRef<AbortController | null>(null);
  const skipNextReverseRef = useRef(false);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      if (reverseTimerRef.current) clearTimeout(reverseTimerRef.current);
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
      reverseAbortRef.current?.abort();
      searchAbortRef.current?.abort();
    };
  }, [onClose]);

  const fetchReverseAddress = useCallback(async (lat: number, lng: number) => {
    reverseAbortRef.current?.abort();
    const controller = new AbortController();
    reverseAbortRef.current = controller;
    setIsResolvingAddress(true);

    try {
      const res = await fetch(`/api/geocode/reverse?lat=${lat}&lng=${lng}`, {
        signal: controller.signal,
      });
      if (!res.ok) throw new Error('Reverse geocode gagal');
      const data = (await res.json()) as { address?: string };
      if (!controller.signal.aborted && data.address) {
        setAddress(data.address);
      }
    } catch (err) {
      if ((err as Error).name === 'AbortError') return;
      setAddress(`${lat.toFixed(5)}, ${lng.toFixed(5)}`);
    } finally {
      if (!controller.signal.aborted) {
        setIsResolvingAddress(false);
      }
    }
  }, []);

  const handleCenterChange = useCallback(
    (lat: number, lng: number) => {
      const nextDist = calculateEstimatedRoadDistanceKm(
        OUTLET_CONFIG.coordinates.lat,
        OUTLET_CONFIG.coordinates.lng,
        lat,
        lng,
      );
      setCoords({ lat, lng });
      setDistanceKm(nextDist);

      if (skipNextReverseRef.current) {
        skipNextReverseRef.current = false;
        return;
      }

      if (reverseTimerRef.current) clearTimeout(reverseTimerRef.current);
      reverseTimerRef.current = setTimeout(() => {
        void fetchReverseAddress(lat, lng);
      }, 400);
    },
    [fetchReverseAddress],
  );

  const handleSearchInput = (value: string) => {
    setSearchQuery(value);
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    searchAbortRef.current?.abort();

    const trimmed = value.trim();
    if (trimmed.length < 2) {
      setSearchResults([]);
      setShowDropdown(false);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    setShowDropdown(true);
    searchTimerRef.current = setTimeout(async () => {
      const controller = new AbortController();
      searchAbortRef.current = controller;
      try {
        const res = await fetch(`/api/geocode/search?q=${encodeURIComponent(trimmed)}`, {
          signal: controller.signal,
        });
        const data = (await res.json()) as { results?: SearchResultItem[] };
        if (!controller.signal.aborted) {
          setSearchResults(Array.isArray(data.results) ? data.results : []);
        }
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setSearchResults([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsSearching(false);
        }
      }
    }, 350);
  };

  const handleSelectSearchResult = (item: SearchResultItem) => {
    const nextDist = calculateEstimatedRoadDistanceKm(
      OUTLET_CONFIG.coordinates.lat,
      OUTLET_CONFIG.coordinates.lng,
      item.lat,
      item.lng,
    );
    skipNextReverseRef.current = true;
    setCoords({ lat: item.lat, lng: item.lng });
    setDistanceKm(nextDist);
    setAddress(item.address);
    setSearchQuery(item.label);
    setShowDropdown(false);

    flySeqRef.current += 1;
    setFlyTarget({ lat: item.lat, lng: item.lng, seq: flySeqRef.current });
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      showSolidToast('Browser tidak mendukung GPS', 'info');
      return;
    }

    setIsLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setIsLocatingGps(false);
        setShowDropdown(false);
        flySeqRef.current += 1;
        setFlyTarget({ lat: latitude, lng: longitude, seq: flySeqRef.current });
      },
      () => {
        setIsLocatingGps(false);
        showSolidToast('Izin lokasi ditolak atau tidak tersedia', 'info');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
    );
  };

  const handleConfirmLocation = () => {
    onConfirm({
      lat: coords.lat,
      lng: coords.lng,
      address: address.trim() || `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`,
      distanceKm,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delivery-map-title"
      className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white w-full sm:max-w-2xl h-[92dvh] sm:h-[min(640px,90dvh)] rounded-t-2xl sm:rounded-2xl border-2 border-stone-200 overflow-hidden flex flex-col">
        {/* Header Modal Brand Merah Solid */}
        <div className="bg-red-700 text-white px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <MapPinIcon className="w-5 h-5 text-amber-300 shrink-0" />
            <h2 id="delivery-map-title" className="text-base sm:text-lg font-extrabold truncate">
              Pilih Lokasi Pengantaran
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup peta"
            className="min-w-9 min-h-9 inline-flex items-center justify-center rounded-xl bg-red-800 hover:bg-red-900 text-white cursor-pointer transition-colors shrink-0"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>

        {/* Pencarian Alamat & Tombol GPS */}
        <div className="p-3 sm:p-4 border-b border-stone-200 bg-[#FAF8F5] relative z-20 shrink-0">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <SearchIcon className="w-4 h-4 text-stone-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => handleSearchInput(e.target.value)}
                onFocus={() => {
                  if (searchResults.length > 0) setShowDropdown(true);
                }}
                placeholder="Cari jalan, cluster, atau gedung..."
                aria-label="Cari alamat pengantaran"
                className="w-full min-h-11 pl-10 pr-9 rounded-xl bg-white border-2 border-stone-300 focus:border-red-700 text-sm font-medium text-stone-900 placeholder:text-stone-400 transition-colors"
              />
              {searchQuery.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSearchResults([]);
                    setShowDropdown(false);
                  }}
                  aria-label="Hapus pencarian"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 inline-flex items-center justify-center rounded-full bg-stone-200 hover:bg-stone-300 text-stone-800 cursor-pointer"
                >
                  <CloseIcon className="w-3.5 h-3.5" />
                </button>
              )}

              {showDropdown && (
                <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border-2 border-stone-300 rounded-xl shadow-lg max-h-56 overflow-y-auto divide-y divide-stone-200 z-30">
                  {isSearching ? (
                    <div className="px-4 py-3 text-xs font-semibold text-stone-600">
                      Mencari alamat...
                    </div>
                  ) : searchResults.length === 0 ? (
                    <div className="px-4 py-3 text-xs font-semibold text-stone-600">
                      Alamat tidak ditemukan. Geser peta langsung untuk memilih titik.
                    </div>
                  ) : (
                    searchResults.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectSearchResult(item)}
                        className="w-full text-left px-3.5 py-2.5 bg-white hover:bg-[#FAF8F5] transition-colors cursor-pointer"
                      >
                        <span className="block text-xs sm:text-sm font-bold text-stone-900">
                          {item.label}
                        </span>
                        <span className="block text-[11px] text-stone-600 line-clamp-2 mt-0.5">
                          {item.address}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleUseMyLocation}
              disabled={isLocatingGps}
              className="min-h-11 px-4 rounded-xl bg-white hover:bg-red-700 text-red-700 hover:text-white border-2 border-red-700 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition-colors disabled:opacity-60"
            >
              <MapPinIcon className="w-4 h-4 shrink-0" />
              <span>{isLocatingGps ? 'Mencari...' : 'Lokasi Saya'}</span>
            </button>
          </div>
          <p className="text-[11px] font-medium text-stone-600 mt-2">
            Geser atau ketuk peta agar ujung pin merah tepat di titik pengantaran.
          </p>
        </div>

        {/* Kanvas Peta Interaktif */}
        <div className="relative flex-1 min-h-48 w-full bg-stone-100 overflow-hidden">
          <DeliveryMapCanvas
            center={defaultCoords}
            flyTarget={flyTarget}
            onCenterChange={handleCenterChange}
          />
        </div>

        {/* Footer Alamat Terpilih & Tombol Konfirmasi */}
        <div className="p-4 border-t-2 border-stone-200 bg-white space-y-3 shrink-0">
          <div>
            <p className="text-xs sm:text-sm font-bold text-stone-900 leading-snug line-clamp-2">
              {isResolvingAddress ? 'Memuat alamat...' : address}
            </p>
            <p className="text-xs font-medium text-stone-600 mt-1">
              Estimasi jarak {formatDistanceKm(distanceKm)} dari {OUTLET_CONFIG.address}
            </p>
          </div>

          <button
            type="button"
            onClick={handleConfirmLocation}
            className="w-full min-h-11 px-5 py-2.5 rounded-xl bg-red-700 hover:bg-red-800 active:scale-[0.99] text-white font-bold text-sm sm:text-base cursor-pointer transition-[transform,background-color] duration-150"
          >
            Gunakan Titik Ini
          </button>
        </div>
      </div>
    </div>
  );
}

export function DeliveryMapModal({
  isOpen,
  initialLocation,
  onClose,
  onConfirm,
}: DeliveryMapModalProps) {
  if (!isOpen) return null;

  return (
    <DeliveryMapModalBody
      initialLocation={initialLocation}
      onClose={onClose}
      onConfirm={onConfirm}
    />
  );
}
