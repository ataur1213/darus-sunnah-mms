import type { FeeRecordStatus, StudentFeeRecord } from '@/types/domain';

export function getRecordPaidPoisha(recordId: string, payments: { feeRecordId: string; amountPoisha: number; voidedAt?: string }[]): number {
  return payments
    .filter((payment) => payment.feeRecordId === recordId && !payment.voidedAt)
    .reduce((total, payment) => total + payment.amountPoisha, 0);
}

export function getFeeRecordStatus(record: StudentFeeRecord, paidPoisha: number, today: string): FeeRecordStatus {
  if (paidPoisha >= record.totalPoisha) return 'paid';
  if (paidPoisha > 0) return 'partial';
  return record.month < today.slice(0, 7) ? 'overdue' : 'unpaid';
}

export function parseMoneyToPoisha(value: string): number | null {
  const normalized = value.trim().replace(/,/g, '');
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) return null;
  const [taka, poisha = ''] = normalized.split('.');
  const result = Number(taka) * 100 + Number(poisha.padEnd(2, '0'));
  return Number.isSafeInteger(result) ? result : null;
}

export function formatPoisha(amountPoisha: number, lang: 'bn' | 'en'): string {
  const amount = (amountPoisha / 100).toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-BD', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${amount} ৳`;
}
