import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { LocalizedText as Text } from '@/localization/provider';
import { useAuth } from '@/auth/auth-provider';
import { useResource } from '@/booking/use-resource';
import type { PaymentRecord } from '@/activity/payments';
import { Button, MemberPage, Notice, money } from './ui';
import { Segments } from '../shared/controls';
import { DetailSheet, QuietRow, q } from '../shared/quiet-ui';
import { Fact } from '../attendance/ui';
/** Receipts come from the ownership-scoped ledger, never inferred from a booking price. */
export function MemberPaymentsScreen({ embedded = false }: { embedded?: boolean }) {
 const { api, user } = useAuth(), [category, setCategory] = useState(''), [page, setPage] = useState(1), [selected, setSelected] = useState<PaymentRecord | null>(null);
 const { receiptId } = useLocalSearchParams<{ receiptId?: string }>();
 const receipt = useResource(useCallback((signal: AbortSignal) => api.getPaymentReceipt(receiptId!, { signal }), [api, receiptId]), `${user?.id}:${receiptId}`, !!receiptId);
 const activeReceipt = selected ?? receipt.data;
 const resource = useResource(useCallback((signal: AbortSignal) => api.getMemberPayments(page, category, { signal }), [api, page, category]), `${user?.id}:${page}:${category}`);
 const content = <>
  <Segments label="Payment category" value={category} onChange={v => { setCategory(v); setPage(1); }} options={[{ value: '', label: 'All' }, ...['Court Rental','Private Course','Badminton Package','Weekly Class'].map(value => ({ value, label: value }))]} />
  <Notice loading={resource.loading} error={resource.error} onRetry={resource.retry} />
  {resource.data?.data.map(r => <QuietRow key={r.id} title={`${money(r.finalAmount)} · ${r.item}`} subtitle={`${new Date(r.createdAt).toLocaleString('en-GB', { timeZone: 'Asia/Yangon' })} · ${r.status}${r.confirmationMode === 'SIMULATED' ? ' · Simulated payment' : ''}`} icon="retail" onPress={() => setSelected(r)} />)}
  {resource.data && !resource.data.data.length ? <Text style={q.caption}>No payment records in this view.</Text> : null}
  {resource.data && resource.data.pagination.totalPages > 1 ? <View style={{ gap: 10 }}><Text style={q.caption}>Page {page} of {resource.data.pagination.totalPages}</Text><Button secondary label="Previous payments" disabled={page <= 1} onPress={() => setPage(p => p - 1)} /><Button secondary label="Next payments" disabled={page >= resource.data.pagination.totalPages} onPress={() => setPage(p => p + 1)} /></View> : null}
  <Notice loading={receipt.loading} error={receipt.error} onRetry={receipt.retry} />
  <DetailSheet title="Payment receipt" visible={!!activeReceipt} onClose={() => { setSelected(null); router.setParams({ receiptId: "" }); }}>{activeReceipt ? <><Text style={q.label}>{activeReceipt.item}</Text><Fact label="Amount" value={money(activeReceipt.finalAmount)} /><Fact label="Status" value={activeReceipt.status} /><Fact label="Date & time" value={new Date(activeReceipt.createdAt).toLocaleString('en-GB', { timeZone: 'Asia/Yangon' })} /><Fact label="Method" value={activeReceipt.paymentMethod} /><Fact label="Confirmation" value={activeReceipt.confirmationMode ?? 'Recorded payment'} /><Text selectable style={q.caption}>Receipt · {activeReceipt.id}</Text>{activeReceipt.confirmationMode === 'SIMULATED' ? <Text style={q.caption}>Simulated payment. No external charge was made.</Text> : null}</> : null}</DetailSheet>
 </>;
 return embedded ? <View style={{ gap: 14 }}>{content}</View> : <MemberPage title="Payment records." sectionLabel="YOUR RECORDS" tab="Activity" back>{content}</MemberPage>;
}
