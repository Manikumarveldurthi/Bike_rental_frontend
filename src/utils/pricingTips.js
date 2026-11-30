import { formatINR } from './money';

const hm = (mins) => `${Math.floor(mins / 60) ? `${Math.floor(mins / 60)} h ` : ''}${mins % 60 ? `${mins % 60} min` : ''}`.trim();

/**
 * Rentals are billed in 24-hour blocks counted from pickup, rounding up. If the trip runs only a little past a block
 * boundary, returning earlier saves a whole day. Returns null when there is nothing worth suggesting.
 */
export function savingTip(pickup, ret, quote) {
  const mins = Math.round((new Date(ret) - new Date(pickup)) / 60000);
  if (!Number.isFinite(mins) || mins <= 1440) return null;
  const over = mins % 1440;
  if (over === 0 || over > 240) return null;
  const perDay = Number(quote?.rentalAmount) / Number(quote?.billedDays);
  if (!Number.isFinite(perDay) || perDay <= 0) return null;
  return { over, text: `Return ${hm(over)} earlier and you'll be billed for one day less, saving about ${formatINR(perDay)}.` };
}
