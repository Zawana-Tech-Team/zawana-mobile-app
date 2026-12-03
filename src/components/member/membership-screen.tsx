import { randomUUID } from 'expo-crypto';
import { router, useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import { useState } from 'react';
import { View } from 'react-native';
import { useAuth } from '@/auth/auth-provider';
import type { DashboardPackage } from '@/auth/types';
import { mediaUrl } from '@/booking/media';
import { yangonDate } from '@/booking/private-course';
import { bookingStorage } from '@/booking/storage';
import { useFormTask } from '@/hooks/use-form-task';
import { LocalizedText as Text } from '@/localization/provider';
import { dashboardEnrollments, eligibleEnrollments } from '@/membership/domain';
import { activatePackage } from '@/membership/purchase';
import { Fact } from '../attendance/ui';
import { CheckInShortcut } from '../attendance/check-in-shortcut';
import { ContextSurface } from '../shared/context-surface';
import { Segments } from '../shared/controls';
import { Reveal } from '../shared/quiet-ui';
import { ActivePass, MembershipAction, MembershipTabs, PackageDays, PackageStats, PassVisual, StoreCard, membershipStyles as s } from './membership-presentation';
import { RenewPackageSheet } from './renew-package-sheet';
import { MemberPage, Notice, money, shortDate } from './ui';
import { useDashboard } from './use-dashboard';

export function MembershipScreen() {
 const { enrollmentId } = useLocalSearchParams<{ enrollmentId?: string }>();
 const initialEnrollmentId = typeof enrollmentId === 'string' ? enrollmentId : null;
 return <MembershipContent key={initialEnrollmentId ?? 'list'} initialEnrollmentId={initialEnrollmentId} />;
}

function MembershipContent({ initialEnrollmentId }: { initialEnrollmentId: string | null }) {
 const { api, user } = useAuth(), dashboard = useDashboard(), task = useFormTask();
 const [tab, setTab] = useState('packages'), [category, setCategory] = useState('all');
 const [selected, setSelected] = useState<DashboardPackage | null>(null), [success, setSuccess] = useState<string | null>(null);
 const [enrollmentId, setEnrollmentId] = useState<string | null>(initialEnrollmentId), [packageId, setPackageId] = useState<string | null>(null), [renewalId, setRenewalId] = useState<string | null>(null);
 const data = dashboard.data, enrollments = dashboardEnrollments(data);
 const categories = [...new Map((data?.packages ?? []).flatMap(p => p.category ? [[p.category.id, p.category.name] as const] : [])).entries()];
 const packages = data?.packages.filter(p => category === 'all' || p.categoryId === category) ?? [];
 const activeEnrollments = eligibleEnrollments(enrollments, yangonDate());
 const enrollment = enrollments.find(e => e.id === enrollmentId), pkg = selected ?? data?.packages.find(p => p.id === packageId);
 const closeStore = () => { setPackageId(null); setSelected(null); task.setError(null); };
 const activate = () => void task.run(async () => {
  if (!selected || !user) return;
  await activatePackage(api, bookingStorage, user.id, selected.id, randomUUID);
  setSuccess(`${selected.title} is active. Simulated payment recorded.`);
  setSelected(null); setPackageId(null); setTab('packages'); dashboard.retry();
 });
 return <MemberPage title="Membership." sectionLabel="" tab="Membership">
  <MembershipTabs value={tab} onChange={setTab} />
  <Notice loading={dashboard.loading} error={dashboard.error} onRetry={dashboard.retry} />
  {success ? <View style={s.panel} accessibilityLiveRegion="polite"><Text style={s.section}>{success}</Text></View> : null}
  <Reveal key={`${tab}:${category}`}>
   {tab === 'packages' ? <>
    {activeEnrollments.map(e => <ActivePass key={e.id} enrollment={e} onPress={() => setEnrollmentId(e.id)} />)}
    {data && !activeEnrollments.length ? <View style={s.panel}><Text style={s.title}>No active packages yet.</Text><Text style={s.caption}>Find a package that fits your time on court.</Text><MembershipAction label="Explore packages" onPress={() => setTab('explore')} /></View> : null}
    <View style={{ gap: 10, marginTop: 4 }}><CheckInShortcut kind="scan" onPress={() => router.push('/(member)/check-in')} /><CheckInShortcut kind="history" onPress={() => router.push('/(member)/attendance')} /></View>
   </> : <>
    {categories.length > 1 ? <Segments label="Package categories" value={category} onChange={setCategory} options={[{ value: 'all', label: 'All' }, ...categories.map(([value, label]) => ({ value, label }))]} /> : null}
    {packages.map(p => <StoreCard key={p.id} pkg={p} onPress={() => setPackageId(p.id)} />)}
    {data && !packages.length ? <View style={s.panel}><Text style={s.section}>No packages in this category right now.</Text></View> : null}
   </>}
  </Reveal>
  <ContextSurface title="Your package" icon="retail" variant="profile" visible={!!enrollment} onClose={() => setEnrollmentId(null)} footer={enrollment ? <><MembershipAction label="Renew Package" testID="package-renew" onPress={() => { setEnrollmentId(null); setRenewalId(enrollment.id); }} /><MembershipAction secondary label="Attendance & package usage" onPress={() => { setEnrollmentId(null); router.push('/(member)/attendance'); }} /></> : undefined}>
   {enrollment ? <><PassVisual enrollment={enrollment} /><Fact label="Valid from" value={shortDate(enrollment.startDate)} /></> : null}
  </ContextSurface>
  <ContextSurface title={selected ? 'Review activation' : 'Package details'} icon="retail" variant="profile" visible={!!pkg} busy={task.loading} onClose={closeStore} footer={pkg ? selected ? <><MembershipAction label="Confirm simulated payment & activation" testID="package-confirm-activation" busy={task.loading} onPress={activate} /><MembershipAction secondary label="Back to details" disabled={task.loading} onPress={() => { setSelected(null); task.setError(null); }} /></> : <MembershipAction label={pkg.status === 'coming_soon' ? 'Coming soon' : pkg.status !== 'active' || pkg.category?.active === false ? 'Currently unavailable' : 'Review activation'} testID="package-review-activation" disabled={pkg.status !== 'active' || pkg.category?.active === false} onPress={() => { task.setError(null); setSelected(pkg); }} /> : undefined}>
   {pkg ? <>
    {!selected && pkg.imageUrl ? <Image source={{ uri: mediaUrl(pkg.imageUrl) }} contentFit="cover" style={{ height: 150, width: '100%', borderRadius: 20 }} /> : null}
    <View style={{ gap: 8 }}>{pkg.category ? <Text style={s.caption}>{pkg.category.name}</Text> : null}<Text style={s.title}>{pkg.title}</Text></View>
    <PackageStats sessions={pkg.sessions} validity={pkg.validity} />
    <Fact label="Package price" value={money(pkg.price)} />
    {selected ? <><View style={s.panel}><Text style={s.section}>Simulated payment</Text><Text style={s.caption}>No real money is charged. Confirm to activate this package.</Text></View>{task.error ? <Text accessibilityRole="alert" style={s.caption}>{task.error}</Text> : null}</> : <>
     {pkg.description ? <Text style={s.caption}>{pkg.description}</Text> : null}
     <PackageDays days={pkg.availableDays} />
     {pkg.availableFrom || pkg.availableUntil ? <Fact label="Session hours" value={[pkg.availableFrom, pkg.availableUntil].filter(Boolean).join(' – ')} /> : null}
     {pkg.scheduleNotes ? <View style={{ gap: 6 }}><Text style={s.section}>Schedule</Text><Text style={s.caption}>{pkg.scheduleNotes}</Text></View> : null}
     {pkg.courtRules ? <View style={{ gap: 6 }}><Text style={s.section}>Court rules</Text><Text style={s.caption}>{pkg.courtRules}</Text></View> : null}
    </>}
   </> : null}
  </ContextSurface>
  {renewalId ? <RenewPackageSheet key={renewalId} id={renewalId} onClose={() => setRenewalId(null)} onComplete={() => { setRenewalId(null); setSuccess('Package renewed. Your balance and validity are updated.'); dashboard.retry(); }} /> : null}
 </MemberPage>;
}
