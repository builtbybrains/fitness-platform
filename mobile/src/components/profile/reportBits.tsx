/* Shared pieces for "Report a problem": labels and the status tag. */

import { Text, View } from 'react-native';

import { C, D, FONT, T } from '../../design';
import type { ReportCategory, ReportStatus } from '../../types';

export const REPORT_CATEGORIES: { id: ReportCategory; label: string }[] = [
  { id: 'bug', label: 'Something broke' },
  { id: 'plan', label: 'My plan' },
  { id: 'food', label: 'Food' },
  { id: 'account', label: 'My account' },
  { id: 'other', label: 'Other' },
];

export const categoryLabel = (c: ReportCategory) => REPORT_CATEGORIES.find((x) => x.id === c)?.label ?? 'Other';

// Same colours as the week: Black is done, Green is now, White is ahead.
const STATUS: Record<ReportStatus, { label: string; fg: string; bg: string }> = {
  new: { label: 'Sent', fg: C.text, bg: C.surface },
  in_progress: { label: 'In progress', fg: C.onGreen, bg: C.green },
  fixed: { label: 'Fixed', fg: D.text, bg: D.bg },
};

export function StatusPill({ status }: { status: ReportStatus }) {
  const s = STATUS[status] ?? STATUS.new;
  return (
    <View style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4, backgroundColor: s.bg, alignSelf: 'flex-start' }}>
      <Text style={[T.small, { fontFamily: FONT.bodyBold, color: s.fg }]}>{s.label}</Text>
    </View>
  );
}

export function shortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

export function timeOf(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}
