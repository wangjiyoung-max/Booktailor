export function formatLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseFinishedDateKey(
  finishedAt?: string,
  fallbackMs?: number,
): string | null {
  const trimmed = (finishedAt ?? '').trim();
  if (trimmed) {
    const isoMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (isoMatch) {
      const y = isoMatch[1];
      const m = isoMatch[2].padStart(2, '0');
      const d = isoMatch[3].padStart(2, '0');
      return `${y}-${m}-${d}`;
    }

    const generalMatch = trimmed.match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/);
    if (generalMatch) {
      const y = generalMatch[1];
      const m = generalMatch[2].padStart(2, '0');
      const d = generalMatch[3].padStart(2, '0');
      return `${y}-${m}-${d}`;
    }
  }

  if (fallbackMs && Number.isFinite(fallbackMs) && fallbackMs > 0) {
    return formatLocalDateKey(new Date(fallbackMs));
  }

  return null;
}

export function formatKoreanDateFromKey(dateKey: string): string {
  const match = dateKey.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return dateKey;
  return `${match[1]}년 ${Number(match[2])}월 ${Number(match[3])}일`;
}
