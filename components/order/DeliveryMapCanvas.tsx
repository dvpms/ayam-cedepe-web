'use client';

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { OUTLET_CONFIG } from '@/config/site';

interface DeliveryMapCanvasProps {
  center: { lat: number; lng: number };
  flyTarget: { lat: number; lng: number; seq: number } | null;
  onCenterChange: (lat: number, lng: number) => void;
}

export function DeliveryMapCanvas({
  center,
  flyTarget,
  onCenterChange,
}: DeliveryMapCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const initialCenterRef = useRef(center);
  const onCenterChangeRef = useRef(onCenterChange);

  useEffect(() => {
    onCenterChangeRef.current = onCenterChange;
  }, [onCenterChange]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;

    const map = L.map(container, {
      center: [initialCenterRef.current.lat, initialCenterRef.current.lng],
      zoom: 16,
      zoomControl: false,
      attributionControl: true,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map);

    // Marker statis lokasi outlet Ayam Cedepe BSD sebagai orientasi arah
    const outletIcon = L.divIcon({
      className: 'cedepe-outlet-marker',
      html: `<div style="display:flex;align-items:center;gap:4px;background:#1C1917;color:#FFFFFF;padding:3px 8px;border-radius:8px;border:2px solid #F59E0B;font-size:11px;font-weight:800;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,0.28);transform:translate(-50%,-100%);">Ayam Cedepe BSD</div>`,
      iconSize: [0, 0],
      iconAnchor: [0, 0],
    });

    L.marker([OUTLET_CONFIG.coordinates.lat, OUTLET_CONFIG.coordinates.lng], {
      icon: outletIcon,
      interactive: false,
    }).addTo(map);

    map.on('click', (event: L.LeafletMouseEvent) => {
      map.panTo(event.latlng, { animate: true });
    });

    map.on('moveend', () => {
      const nextCenter = map.getCenter();
      onCenterChangeRef.current(nextCenter.lat, nextCenter.lng);
    });

    const rafId = requestAnimationFrame(() => {
      map.invalidateSize();
    });
    const timerId = setTimeout(() => {
      map.invalidateSize();
    }, 150);

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });
    resizeObserver.observe(container);

    mapRef.current = map;

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !flyTarget) return;
    map.setView([flyTarget.lat, flyTarget.lng], 17, { animate: true });
  }, [flyTarget]);

  return (
    <div className="absolute inset-0">
      <div ref={containerRef} className="w-full h-full z-0" />

      {/* Pin tetap di tengah peta (geser peta atau tap area peta untuk memindahkan titik) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center"
      >
        <div className="-translate-y-4 flex flex-col items-center">
          <svg
            viewBox="0 0 36 44"
            className="w-9 h-11 drop-shadow-md"
            fill="none"
          >
            <path
              d="M18 2C9.716 2 3 8.716 3 17c0 10.625 13.38 23.43 14.094 24.104a1.3 1.3 0 0 0 1.812 0C19.62 40.43 33 27.625 33 17c0-8.284-6.716-15-15-15Z"
              fill="#C62828"
              stroke="#FFFFFF"
              strokeWidth="2.5"
            />
            <circle cx="18" cy="17" r="5.5" fill="#FFFFFF" />
          </svg>
          <span className="mt-0.5 w-2.5 h-1 rounded-full bg-stone-900" />
        </div>
      </div>
    </div>
  );
}
