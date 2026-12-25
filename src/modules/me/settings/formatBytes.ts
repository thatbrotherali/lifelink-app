import { formatNumber } from '@/core';

export function formatBytes(bytes: number): string {
  const [unit, size] =
    bytes >= 1e9 ? (['gigabyte', 1e9] as const) : bytes >= 1e6 ? (['megabyte', 1e6] as const) : (['kilobyte', 1e3] as const);
  return formatNumber(bytes / size, { style: 'unit', unit, maximumFractionDigits: bytes >= 1e6 ? 1 : 0 });
}
