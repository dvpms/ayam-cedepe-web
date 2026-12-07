import { buildGoogleMapsPinUrl, formatDistanceKm } from '@/lib/geo';
import { formatRupiah } from '@/lib/utils';
import type { DeliveryDetails, MenuItem, OrderType } from '@/types/menu';

export interface SelectedOrderLine {
  item: MenuItem;
  quantity: number;
}

export function calculateOrderTotal(lines: SelectedOrderLine[]): number {
  return lines.reduce((sum, line) => sum + line.item.price * line.quantity, 0);
}

export function buildWhatsAppOrderMessage(
  lines: SelectedOrderLine[],
  customerName: string,
  orderType: OrderType,
  notes: string,
  delivery?: DeliveryDetails | null,
): string {
  const itemRows = lines.map((line, index) => {
    const lineTotal = formatRupiah(line.item.price * line.quantity);
    return `${index + 1}. ${line.item.name} (x${line.quantity}) — ${lineTotal}`;
  });
  const total = formatRupiah(calculateOrderTotal(lines));
  const totalLabel = 'TOTAL PESANAN';
  const noteText = notes.trim() ? notes.trim() : '-';

  const sections: string[] = [
    '*PESANAN BARU - AYAM CEDEPE BSD*',
    '--------------------------------',
    '',
    '*INFO PEMESAN*',
    `Nama : ${customerName.trim()}`,
    `Tipe : ${orderType}`,
    '',
    '*DAFTAR PESANAN*',
    ...itemRows,
    '--------------------------------',
    `*${totalLabel} : ${total}*`,
  ];

  if (orderType === 'Delivery' && delivery) {
    sections.push('');
    sections.push('*LOKASI PENGANTARAN*');
    sections.push(`Alamat : ${delivery.location.address}`);
    sections.push(`Patokan : ${delivery.addressDetail.trim()}`);
    if (delivery.recipientPhone?.trim()) {
      sections.push(`HP Penerima : ${delivery.recipientPhone.trim()}`);
    }
    sections.push(`Jarak : ${formatDistanceKm(delivery.location.distanceKm)} dari outlet`);
    sections.push(`Maps : ${buildGoogleMapsPinUrl(delivery.location.lat, delivery.location.lng)}`);
    sections.push('Ongkir : Dicek admin saat pesan driver');
  }

  sections.push('');
  sections.push('*CATATAN*');
  sections.push(noteText);

  return sections.join('\n');
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
