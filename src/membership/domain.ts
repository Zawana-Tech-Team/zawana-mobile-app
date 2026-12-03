import { AuthError } from '../auth/errors.ts';
import type { DashboardEnrollment, MemberDashboard } from '../auth/types.ts';
export type RenewalQuote = { sourceId: string; packageId: string; packageName: string; categoryCode: string; price: number; newSessions: number; carriedSessions: number; totalSessions: number; startDate: string; expiryDate: string; revision: string };
export function renewalQuote(v: unknown): RenewalQuote {
 if (!v || typeof v !== 'object') throw new AuthError('invalidResponse', 'Could not read the renewal quote.');
 const row = v as Record<string, unknown>;
 if (!['sourceId','packageId','packageName','categoryCode','startDate','expiryDate','revision'].every(k => typeof row[k] === 'string') || !['price','newSessions','carriedSessions','totalSessions'].every(k => typeof row[k] === 'number' && Number.isSafeInteger(row[k]) && (row[k] as number) >= 0) || row.totalSessions !== (row.newSessions as number) + (row.carriedSessions as number)) throw new AuthError('invalidResponse', 'Could not read the renewal quote.');
 return v as RenewalQuote;
}
export function eligibleEnrollments(rows: DashboardEnrollment[], today: string) { return rows.filter(e => e.status === 'active' && e.startDate <= today && e.expiryDate >= today && e.sessionsRemaining > 0); }

/** Merge the legacy primary enrollment with history without repeating a membership. */
export function dashboardEnrollments(dashboard: Pick<MemberDashboard, 'enrollmentHistory' | 'enrollment'> | null | undefined): DashboardEnrollment[] {
 return [...new Map([...(dashboard?.enrollmentHistory ?? []), ...(dashboard?.enrollment ? [dashboard.enrollment] : [])].map(enrollment => [enrollment.id, enrollment])).values()];
}
