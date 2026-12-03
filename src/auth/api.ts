import { pushConfig, type PushRegistration, type PushProof } from "../notifications/push-types.ts";
import { paymentConfirmation, paymentRecordsPage, paymentRecord } from "../activity/payments.ts";
import { bookingRequests, privateReplacements, memberRefunds, rescheduleSession, replacementQuote, replacementSlots, mutationStatus } from '../activity/domain.ts';
import { renewalQuote } from '../membership/domain.ts';
import { gymSessions, gymSession, notificationPage, notifications, notification, finance, settlement, type GymScope, type GymStatus, type SettlementInput } from "../coach/domain.ts";
import { privateCourses, courseAvailability, courseBookings, courseBooking, bookingEnvelope,  type CourseInput, type CourseAvailabilityInput } from "../booking/private-course.ts";
import { availability, monthAvailability, bookingResult, reservation, reservations } from "../booking/validation.ts";
import type { BookingInput } from "../booking/types.ts";
import { attendanceRecords, attendanceDetail, qrPreview, qrResult } from "../attendance/domain.ts";
import { courtChangeDetail, courtChangeQuote, courtCancellation, type CourtTarget } from "../booking/changes.ts";
import { staffBooking, staffBookings, staffCourtBookings, coachCalendar, collectedPayment, staffCatalog, memberMatches, staffCreated, issuedQr, qrDeskSlots, recordedAttendance, coachProfiles, paymentAttempts, paymentAdjustment, type StaffCourseInput, type ManagedCourseInput } from "../staff/domain.ts";
import { AuthError, authHttpError, sanitizeAuthError } from "./errors.ts";
import type {
  AppUser,
  AuthSession,
  MemberDashboard,
  ProfileInput,
  ProfileUpdate,
  UserRole,
  LoginResult,
  Onboarding,
  PhoneProofChallenge,
} from "./types.ts";

type RequestOptions = { signal?: AbortSignal; idempotencyKey?: string };
type ApiOptions = {
  /** Origin or API base including /api; EXPO_PUBLIC_API_URL is used when omitted. */
  baseUrl?: string;
  /** Only the explicitly generated emulator-acceptance build may use its local port 8000 API. */
  allowLocalInsecure?: boolean;
  getIdToken: (forceRefresh?: boolean) => Promise<string>;
  refreshSession?: () => Promise<void>;
  onSessionInvalid?: (token: string) => Promise<void>;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
};

const roles = new Set<UserRole>([
  "member",
  "coach",
  "admin",
  "gym_fo",
  "clinic_fo",
  "badminton_fo",
  "store_fo",
  "cafe_fo",
  "doctor",
  "owner",
]);
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const nullableString = (value: unknown) =>
  value === null || typeof value === "string";
const invalidResponse = () =>
  new AuthError(
    "invalidResponse",
    "ZAWANA returned an unexpected response. Please try again later.",
  );

function appUser(value: unknown): AppUser {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    !value.id ||
    typeof value.name !== "string" ||
    typeof value.email !== "string" ||
    typeof value.role !== "string" ||
    !roles.has(value.role as UserRole) ||
    !nullableString(value.phone) ||
    !nullableString(value.membership) ||
    !nullableString(value.avatar)
  )
    throw invalidResponse();
  return value as AppUser;
}

function authSession(value: unknown): AuthSession {
  if (
    !isRecord(value) ||
    !isRecord(value.security) ||
    typeof value.security.mfaEnrolled !== "boolean" ||
    typeof value.security.mfaRequired !== "boolean"
  )
    throw invalidResponse();
  appUser(value.user);
  return value as AuthSession;
}

function applicationSession(value: unknown): AuthSession {
  const session = authSession(value);
  if (
    !/^[A-Za-z0-9_-]{43}$/.test(session.accessToken || "") ||
    !/^[A-Za-z0-9_-]{43}$/.test(session.refreshToken || "") ||
    !Number.isFinite(Date.parse(session.accessExpiresAt)) ||
    !Number.isFinite(Date.parse(session.sessionExpiresAt))
  )
    throw invalidResponse();
  return session;
}
function onboarding(value: unknown): Onboarding {
  if (
    !isRecord(value) ||
    value.status !== "onboarding" ||
    typeof value.registrationToken !== "string" ||
    !isRecord(value.profile) ||
    typeof value.profile.email !== "string" ||
    typeof value.profile.name !== "string" ||
    typeof value.profile.phone !== "string"
  )
    throw invalidResponse();
  return value as Onboarding;
}
function loginResult(value: unknown): LoginResult {
  return isRecord(value) && value.status === "onboarding"
    ? onboarding(value)
    : applicationSession(value);
}

function memberDashboard(value: unknown): MemberDashboard {
  const collections = [
    "bookings",
    "recentBookings",
    "todayBookings",
    "upcomingBookings",
    "packages",
    "notifications",
    "enrollmentHistory",
    "checkIns",
    "purchases",
  ];
  if (
    !isRecord(value) ||
    collections.some(
      (key) =>
        !Array.isArray(value[key]) ||
        value[key].some((entry: unknown) => !isRecord(entry)),
    ) ||
    typeof value.todayBookingCount !== "number" ||
    !Number.isInteger(value.todayBookingCount) ||
    value.todayBookingCount < 0 ||
    typeof value.upcomingBookingCount !== "number" ||
    !Number.isInteger(value.upcomingBookingCount) ||
    value.upcomingBookingCount < 0 ||
    !(value.enrollment === null || isRecord(value.enrollment))
  )
    throw invalidResponse();
  return value as MemberDashboard;
}

function retryAfter(response: Response): number | undefined {
  const value = response.headers.get("Retry-After");
  if (!value) return undefined;
  const seconds = Number(value);
  if (Number.isFinite(seconds) && seconds >= 0) return Math.ceil(seconds);
  const deadline = Date.parse(value);
  return Number.isFinite(deadline)
    ? Math.max(0, Math.ceil((deadline - Date.now()) / 1_000))
    : undefined;
}

/** Business requests use application access tokens; Firebase proofs are explicit endpoint-only credentials. */
export function createAuthApi(options: ApiOptions) {
  const configuredUrl = (
    options.baseUrl ??
    process.env.EXPO_PUBLIC_API_URL ??
    ""
  )
    .trim()
    .replace(/\/+$/, "");
  const baseUrl =
    configuredUrl && !/\/api$/.test(configuredUrl)
      ? configuredUrl + "/api"
      : configuredUrl;
  const fetchImpl = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? 15_000;

  function validateConfiguration() {
    let url: URL;
    try {
      url = new URL(baseUrl);
    } catch {
      throw new AuthError(
        "configuration",
        "The ZAWANA API is not configured yet. Please contact support.",
      );
    }
    if (
      !["http:", "https:"].includes(url.protocol) ||
      (process.env.NODE_ENV === "production" && url.protocol !== "https:" && !(options.allowLocalInsecure === true && url.protocol === "http:" && ["localhost", "127.0.0.1", "10.0.2.2", "[::1]"].includes(url.hostname) && url.port === "8000")) ||
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      !Number.isFinite(timeoutMs) ||
      timeoutMs <= 0
    ) {
      throw new AuthError(
        "configuration",
        "The ZAWANA API configuration is invalid. Please contact support.",
      );
    }
  }

  async function request<T>(
    path: string,
    method: "GET" | "POST" | "PATCH" | "DELETE",
    body: unknown,
    validate: (value: unknown) => T,
    requestOptions: RequestOptions = {},
    credential?: string | null,
  ): Promise<T> {
    validateConfiguration();
    for (let attempt = 0; attempt < 2; attempt++) {
      if (requestOptions.signal?.aborted)
        throw new AuthError("cancelled", "The request was cancelled.");
      let token: string;
      try {
        if (attempt === 1 && options.refreshSession)
          await options.refreshSession();
        token =
          credential === undefined
            ? await options.getIdToken(attempt === 1 && !options.refreshSession)
            : credential || "";
      } catch (error) {
        throw sanitizeAuthError(error);
      }
      if ((credential === undefined && !token) || /[\r\n]/.test(token))
        throw new AuthError(
          "sessionExpired",
          "Please sign in again to continue.",
        );
      const controller = new AbortController();
      let timedOut = false;
      const onAbort = () => controller.abort();
      requestOptions.signal?.addEventListener("abort", onAbort, { once: true });
      if (requestOptions.signal?.aborted) controller.abort();
      const timer = setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, timeoutMs);
      try {
        const response = await fetchImpl(`${baseUrl}${path}`, {
          method,
          headers: {
            Accept: "application/json",
            ...(requestOptions.idempotencyKey ? {"Idempotency-Key": requestOptions.idempotencyKey} : {}),
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...(body === undefined
              ? {}
              : { "Content-Type": "application/json" }),
          },
          ...(body === undefined ? {} : { body: JSON.stringify(body) }),
          signal: controller.signal,
        });
        if (
          response.status === 401 &&
          attempt === 0 &&
          credential === undefined
        )
          continue;
        if (!response.ok) {
          const failure = (await response.json().catch(() => null)) as {
            code?: string;
            message?: string;
          } | null;
          const code = failure?.code;
          if (
            credential === undefined &&
            [
              "SESSION_REVOKED",
              "MOBILE_ROLE_UNSUPPORTED",
              "PHONE_AUTHORITY_CONFLICT",
              "MFA_REQUIRED",
            ].includes(code || "")
          )
            await options.onSessionInvalid?.(token);
          if (code === "MFA_REQUIRED" || code === "MOBILE_ROLE_UNSUPPORTED")
            throw new AuthError(
              "forbidden",
              "Use the ZAWANA website to complete authentication for this account.",
              { status: response.status },
            );
          if (code === "INVALID_CREDENTIALS")
            throw new AuthError(
              "invalidCredentials",
              "The sign-in details are incorrect.",
              { status: response.status },
            );
          if (code === "PHONE_ACCOUNT_CONFLICT")
            throw new AuthError(
              "accountExists",
              "This phone number has conflicting account records. Contact ZAWANA support.",
              { status: response.status },
            );
          if (code === "ACCOUNT_LINK_REQUIRED" || code === "IDENTITY_CONFLICT")
            throw new AuthError(
              "accountExists",
              "Sign in to your existing account and explicitly link this identity.",
              { status: response.status },
            );
          if (code === "EMAIL_VERIFICATION_REQUIRED")
            throw new AuthError("configuration", "Update the ZAWANA backend to support sign-in without email verification.", { status: response.status });
          if (code === "ACCOUNT_NOT_FOUND")
            throw new AuthError("accountNotFound", "No ZAWANA account uses these details. Create an account first.", { status: response.status });
          if (
            code?.includes("CHALLENGE") ||
            code === "PROOF_EXPIRED" ||
            code === "PROOF_REPLAY"
          )
            throw new AuthError(
              "expiredVerification",
              "Request a new phone code.",
              { status: response.status },
            );
          if (path.startsWith("/payments/") || path.startsWith("/transactions") || path.startsWith("/rescheduling/") || path.startsWith("/member/badminton-enrollments/") || path.startsWith("/profile") || path.startsWith("/notifications") || path.startsWith("/gym/") || path.startsWith("/staff/") || path.startsWith("/coach/") || path.startsWith("/attendance") || path.startsWith("/check-in/") || path.startsWith("/court-booking/") || path.startsWith("/bookings") || path.startsWith("/private-courses") || path.startsWith("/member/private-courses") || path.startsWith("/member/check-in") || path.startsWith("/member/badminton-packages"))
            throw new AuthError(response.status === 409 && failure?.code === "BOOKING_BUSY" ? "unavailable" : response.status === 409 ? "bookingConflict" : response.status === 404 ? "notFound" : response.status === 400 ? "invalidInput" : response.status === 401 ? "sessionExpired" : response.status === 403 ? "forbidden" : "unavailable", response.status < 500 && typeof failure?.message === "string" ? failure.message : "Reservations are unavailable right now. Please try again.", {status:response.status});
          throw authHttpError(response.status, retryAfter(response));
        }
        let value: unknown;
        try {
          value = await response.json();
        } catch (error) {
          if (controller.signal.aborted) throw error;
          throw invalidResponse();
        }
        return validate(value);
      } catch (error) {
        if (timedOut)
          throw new AuthError(
            "timeout",
            "The request took too long. Please try again.",
          );
        if (requestOptions.signal?.aborted)
          throw new AuthError("cancelled", "The request was cancelled.");
        if (error instanceof AuthError) throw error;
        throw new AuthError(
          "network",
          "Could not connect to ZAWANA. Check your internet connection and try again.",
        );
      } finally {
        clearTimeout(timer);
        requestOptions.signal?.removeEventListener("abort", onAbort);
      }
    }
    throw new AuthError(
      "sessionExpired",
      "Your session has expired. Please sign in again.",
    );
  }

  const session = (requestOptions?: RequestOptions) =>
    request("/auth/session", "POST", {}, authSession, requestOptions);
  return {
    getNativePushConfig: (options?: RequestOptions) => request('/notifications/native/config', 'GET', undefined, pushConfig, options),
    registerNativePush: (input: PushRegistration, options?: RequestOptions) => request('/notifications/native/devices', 'POST', input, (v) => { if (!isRecord(v) || v.enabled !== true || v.id !== input.id) throw invalidResponse(); return { enabled: true }; }, options),
    revokeNativePush: (proof: PushProof) => request('/notifications/native/devices', 'DELETE', { id: proof.id, secret: proof.secret, binding: proof.binding }, (v) => { if (!isRecord(v) || v.enabled !== false) throw invalidResponse(); return { enabled: false }; }, {}, null),
    getNativePushNotification: (id: string, options?: RequestOptions) => request(`/notifications/native/inbox/${encodeURIComponent(id)}`, 'GET', undefined, notification, options),
    getMemberPayments: (page: number, category: string, options?: RequestOptions) => request(`/transactions?${new URLSearchParams({ page: String(page), limit: '20', business: 'Badminton', ledger: 'payments', ...(category ? { category } : {}) })}`, 'GET', undefined, paymentRecordsPage, options),
    getPaymentReceipt: (id: string, options?: RequestOptions) => request(`/payments/${encodeURIComponent(id)}`, 'GET', undefined, paymentRecord, options),
    confirmBookingPayment: (id: string) => request('/payments/confirm', 'POST', { resourceType: 'booking', resourceId: id, confirmed: true, method: 'Manual (simulated)' }, paymentConfirmation),
    getBookingRequests: (options?: RequestOptions) => request('/rescheduling/requests', 'GET', undefined, bookingRequests, options),
    getPrivateReplacements: (options?: RequestOptions) => request('/rescheduling/private', 'GET', undefined, privateReplacements, options),
    getMemberRefunds: (options?: RequestOptions) => request('/rescheduling/refunds/mine', 'GET', undefined, memberRefunds, options),
    respondBookingRequest: (id: string, action: 'ADMIN_HANDLING' | 'REFUND_REQUESTED') => request(`/rescheduling/requests/${encodeURIComponent(id)}/respond`, 'POST', { action }, mutationStatus),
    startReschedule: (id: string, requestId?: string) => request(`/rescheduling/member/bookings/${encodeURIComponent(id)}/session`, 'POST', requestId ? { requestId } : {}, rescheduleSession),
    getReplacementSlots: (id: string, date: string, courtId: string, options?: RequestOptions) => request(`/rescheduling/requests/${encodeURIComponent(id)}/availability?${new URLSearchParams({ date, courtId })}`, 'GET', undefined, replacementSlots, options),
    quoteReplacement: (id: string, target: CourtTarget, options?: RequestOptions) => request(`/rescheduling/requests/${encodeURIComponent(id)}/quote`, 'POST', target, replacementQuote, options),
    confirmReplacement: (id: string, input: { target: CourtTarget; revision: string; acknowledged: boolean; paymentConfirmed: boolean }) => request(`/rescheduling/requests/${encodeURIComponent(id)}/confirm`, 'POST', input, mutationStatus),
    decideReplacement: (id: string, decision: 'approve' | 'reject' | 'withdraw', reason: string) => request(`/rescheduling/private/proposals/${encodeURIComponent(id)}/decision`, 'POST', { decision, reason }, mutationStatus),
    getRenewalQuote: (id: string, options?: RequestOptions) => request(`/member/badminton-enrollments/${encodeURIComponent(id)}/renewal`, 'GET', undefined, renewalQuote, options),
    renewPackage: (id: string, revision: string, requestKey: string) => request(`/member/badminton-enrollments/${encodeURIComponent(id)}/renew`, 'POST', { revision, requestKey, confirmed: true }, mutationStatus),
    getCoachTraining: (scope: GymScope, options?: RequestOptions) => request(`/coach/private-training?scope=${scope}`, 'GET', undefined, gymSessions, options),
    updateCoachTraining: (id: string, status: Exclude<GymStatus,'SCHEDULED'>, presentMemberIds?: string[]) => request(`/gym/private-training/${encodeURIComponent(id)}/status`, 'PATCH', {status,...(presentMemberIds ? {presentMemberIds} : {})}, gymSession),
    getNotificationsPage: (page: number, options?: RequestOptions) => request(`/notifications?page=${page}&limit=20`, "GET", undefined, notificationPage, options),
    getNotifications: (history = false, options?: RequestOptions) => request(`/notifications${history ? '?history=1' : ''}`, 'GET', undefined, notifications, options),
    readNotification: (id: string) => request(`/notifications/${encodeURIComponent(id)}/read`, 'PATCH', {}, notification),
    getCourseFinance: (options?: RequestOptions, filters: { from?: string; to?: string; paymentSource?: string; paymentStatus?: string; paymentMethod?: string; status?: string } = {}) => {
      const query = new URLSearchParams(Object.entries(filters).filter(([,value])=>!!value)).toString();
      return request(`/staff/private-courses/finance${query ? `?${query}` : ''}`, 'GET', undefined, finance, options);
    },
    submitHandover: (input: SettlementInput) => request('/staff/private-courses/settlements', 'POST', input, settlement),
    receiveHandover: (id: string) => request(`/staff/private-courses/settlements/${encodeURIComponent(id)}/receive`, 'POST', {}, settlement),
    getStaffCourtBookings: (options?: RequestOptions) => request('/court-booking/bookings', 'GET', undefined, staffCourtBookings, options),
    reviewCourtCancellation: (id: string, requestId: string, approve: boolean, reason: string) => request(`/court-booking/bookings/${encodeURIComponent(id)}/cancellation-requests/${encodeURIComponent(requestId)}/review`, 'POST', { approve, reason }, courtCancellation),
    getCourtChangeDetail: (id: string, options?: RequestOptions) => request(`/court-booking/bookings/${encodeURIComponent(id)}/changes`, "GET", undefined, courtChangeDetail, options),
    quoteCourtChange: (id: string, input: CourtTarget, options?: RequestOptions) => request(`/court-booking/bookings/${encodeURIComponent(id)}/reschedule/quote`, "POST", input, courtChangeQuote, options),
    rescheduleCourt: (id: string, input: CourtTarget & { revision: string; reason: string }) => request(`/court-booking/bookings/${encodeURIComponent(id)}/reschedule`, "POST", input, reservation),
    requestCourtCancellation: (id: string, reason: string) => request(`/court-booking/bookings/${encodeURIComponent(id)}/cancellation-requests`, "POST", { reason }, courtCancellation),
    getCoursePaymentAttempts: (id: string, options?: RequestOptions) => request(`/staff/private-courses/bookings/${encodeURIComponent(id)}/online`, "GET", undefined, paymentAttempts, options),
    reconcileCoursePayment: (id: string, paymentAttemptId: string) => request(`/staff/private-courses/bookings/${encodeURIComponent(id)}/reconcile-online`, "POST", { paymentAttemptId }, collectedPayment),
    refundCoursePayment: (id: string, input: { reason: string; evidence: string; reference: string }) => request(`/staff/private-courses/bookings/${encodeURIComponent(id)}/refund`, "POST", input, paymentAdjustment),
    cancelStaffCourse: (id: string, reason: string) => request(`/staff/private-courses/bookings/${encodeURIComponent(id)}/cancel`, "POST", { reason }, reservation),
    getCoachProfiles: (options?: RequestOptions) => request("/coaches", "GET", undefined, coachProfiles, options),
    saveManagedCourse: (id: string | null, input: ManagedCourseInput) => request(id ? `/private-courses/${encodeURIComponent(id)}` : "/private-courses", id ? "PATCH" : "POST", input, (v) => privateCourses([v])[0]),
    getStaffBookings: (options?: RequestOptions) => request("/staff/private-courses/bookings", "GET", undefined, staffBookings, options),
    getStaffBooking: (id: string, options?: RequestOptions) => request(`/staff/private-courses/bookings/${encodeURIComponent(id)}`, "GET", undefined, staffBooking, options),
    getCoachCalendar: (start: string, end: string, options?: RequestOptions) => request(`/coach/calendar?${new URLSearchParams({ start, end })}`, "GET", undefined, coachCalendar, options),
    decideCourse: (id: string, decision: "accept" | "decline") => request(`/coach/private-courses/${encodeURIComponent(id)}/decision`, "POST", { decision }, reservation),
    completeCourse: (id: string) => request(`/coach/private-courses/${encodeURIComponent(id)}/complete`, "POST", {}, reservation),
    recordCourseCash: (id: string, reference: string, notes: string) => request(`/staff/private-courses/bookings/${encodeURIComponent(id)}/cash`, "POST", { reference, notes }, collectedPayment),
    getStaffCatalog: (options?: RequestOptions) => request("/staff/private-courses/catalog", "GET", undefined, staffCatalog, options),
    searchStaffMembers: (q: string, options?: RequestOptions) => request(`/staff/private-courses/members?${new URLSearchParams({ q })}`, "GET", undefined, memberMatches, options),
    createStaffCourse: (input: StaffCourseInput) => request("/staff/private-courses/bookings", "POST", input, staffCreated),
    getEntryQrSlots: (options?: RequestOptions) => request("/check-in/qr", "GET", undefined, qrDeskSlots, options),
    issueEntryQr: (categoryCode: "FOUNDATION" | "SOCIAL" | "PATHWAY", desk?: { slot: 1 | 2; regenerate: boolean }) => request("/check-in/qr", "POST", { categoryCode, ...desk }, issuedQr),
    revokeEntryQr: (id: string) => request(`/check-in/qr/${encodeURIComponent(id)}`, "DELETE", undefined, (v) => { if (!isRecord(v) || v.revoked !== true) throw invalidResponse(); return v; }),
    markCourseAttendance: (id: string, status: "present" | "late" | "absent" | "excused", notes: string, reason?: string) => request(`/attendance/courses/${encodeURIComponent(id)}/mark`, "POST", { status, notes, ...(reason ? { reason } : {}) }, recordedAttendance),
    correctPackageAttendance: (id: string, status: "present" | "late" | "absent" | "excused", reason: string) => request(`/attendance/packages/${encodeURIComponent(id)}/mark`, "POST", { status, reason }, recordedAttendance),
    getAttendanceDetail: (kind: "course" | "package", id: string, options?: RequestOptions) => request(`/attendance/${kind}/${encodeURIComponent(id)}/detail`, "GET", undefined, attendanceDetail, options),
    getAttendance: (month: string, options?: RequestOptions) => request(`/attendance?month=${encodeURIComponent(month)}`, "GET", undefined, attendanceRecords, options),
    previewCheckIn: (token: string, options?: RequestOptions) => request("/check-in/preview", "POST", { token }, qrPreview, options),
    confirmCheckIn: (token: string) => request("/check-in/scan", "POST", { token }, qrResult),
    getPrivateCourses: (options?: RequestOptions) => request("/private-courses", "GET", undefined, privateCourses, options),
    getPrivateCourseBookings: (options?: RequestOptions) => request("/member/private-courses", "GET", undefined, courseBookings, options),
    getPrivateCourseAvailability: (input: CourseAvailabilityInput, options?: RequestOptions) => request(`/private-courses/availability?${new URLSearchParams(Object.entries(input).map(([key, value]) => [key, String(value)]))}`, "GET", undefined, courseAvailability, options),
    requestPrivateCourse: (input: CourseInput) => request("/member/private-courses", "POST", input, bookingEnvelope),
    cancelPrivateCourse: (id: string) => request(`/member/private-courses/${encodeURIComponent(id)}/cancel`, "POST", {}, courseBooking),
    payPrivateCourse: (id: string) => request(`/member/private-courses/${encodeURIComponent(id)}/pay`, "POST", { confirmed: true }, paymentConfirmation),
    purchaseBadmintonPackage: (id: string, requestKey: string) => request(`/member/badminton-packages/${encodeURIComponent(id)}/purchase`, "POST", { confirmed: true, requestKey }, (value) => {
      if (!isRecord(value) || !isRecord(value.purchase) || !isRecord(value.enrollment) || value.purchase.packageId !== id || value.enrollment.packageId !== id) throw invalidResponse();
      return value;
    }),
    getCourtMonth: (month:string, options?:RequestOptions) => request(`/court-booking/month?month=${encodeURIComponent(month)}`, "GET", undefined, monthAvailability, options),
    getCourtAvailability: (date: string, options?: RequestOptions) => request(`/court-booking/availability?date=${encodeURIComponent(date)}`, "GET", undefined, availability, options),
    createCourtBooking: (input: BookingInput, key: string) => request("/bookings", "POST", input, bookingResult, {idempotencyKey:key}),
    getBookingSubmission: (key: string) => request(`/court-booking/submissions/${encodeURIComponent(key)}`, "GET", undefined, bookingResult),
    getCourtBooking: (id: string, options?:RequestOptions) => request(`/court-booking/bookings/${encodeURIComponent(id)}`, "GET", undefined, reservation, options),
    getCourtBookings: (options?:RequestOptions) => request("/bookings?kind=court", "GET", undefined, reservations, options),
    cancelCourtBooking: (id:string) => request(`/bookings/${encodeURIComponent(id)}/status`, "PATCH", {status:"cancelled"}, reservation),
    session,
    accountCheck: (input: { email?: string; phone?: string }) =>
      request("/auth/mobile/account-check", "POST", input, (value) => {
        if (!isRecord(value) || (input.email !== undefined && typeof value.emailExists !== "boolean")
          || (input.phone !== undefined && typeof value.phoneExists !== "boolean")) throw invalidResponse();
        return value as { emailExists?: boolean; phoneExists?: boolean };
      }, {}, null),
    emailLogin: (email: string, password: string, remember = true) =>
      request(
        "/auth/mobile/email-login",
        "POST",
        { email, password, remember },
        loginResult,
        {},
        null,
      ),
    providerLogin: (provider: "google.com" | "apple.com", token: string) =>
      request(
        "/auth/mobile/provider-session",
        "POST",
        { provider, remember: true },
        loginResult,
        {},
        token,
      ),
    phoneChallenge: (token: string, intent: "signin" | "signup" | "link") =>
      request(
        "/auth/mobile/challenge",
        "POST",
        { intent },
        (value) => {
          if (
            !isRecord(value) ||
            typeof value.challengeToken !== "string" ||
            typeof value.phone !== "string" ||
            typeof value.next !== "string" ||
            !["session", "registration", "link-account"].includes(value.next) ||
            (intent === "signin" && value.next !== "session") ||
            typeof value.expiresAt !== "string"
          )
            throw invalidResponse();
          return value as PhoneProofChallenge;
        },
        {},
        token,
      ),
    phoneLogin: (
      challengeToken: string,
      remember = true,
    ) =>
      request(
        "/auth/mobile/phone-login",
        "POST",
        { challengeToken, remember },
        applicationSession,
        {},
        null,
      ),
    registerMobile: (input: {
      challengeToken: string;
      registrationToken?: string;
      name: string;
      email: string;
      password: string;
    }) => request("/auth/mobile/register", "POST", input, onboarding, {}, null),
    finishRegistration: (input: {
      registrationToken: string;
      challengeToken: string;
      password: string;
      remember: boolean;
    }) =>
      request(
        "/auth/mobile/register/complete",
        "POST",
        input,
        applicationSession,
        {},
        null,
      ),
    refresh: (refreshToken: string) =>
      request(
        "/auth/refresh",
        "POST",
        { refreshToken },
        applicationSession,
        {},
        null,
      ),
    logout: (refreshToken?: string) =>
      request(
        "/auth/logout",
        "POST",
        { refreshToken },
        (value) => value,
        {},
        null,
      ),
    recover: (email: string) =>
      request(
        "/auth/password-recovery",
        "POST",
        { email },
        (value) => value,
        {},
        null,
      ),
    link: (input: {
      email: string;
      password: string;
      identityToken?: string;
      challengeToken?: string;
    }) =>
      request(
        "/auth/identities/link",
        "POST",
        input,
        (value) => value,
        {},
        null,
      ),

    async completeProfile(
      profile: ProfileInput,
      requestOptions?: RequestOptions,
    ): Promise<AuthSession> {
      try {
        return await request(
          "/auth/complete-profile",
          "POST",
          { name: profile.name.trim(), phone: profile.phone.trim() },
          authSession,
          requestOptions,
        );
      } catch (error) {
        // Another retry may already have created this verified identity's profile.
        // Resolve the canonical session rather than sending another registration mutation.
        if (error instanceof AuthError && error.status === 409)
          return session(requestOptions);
        throw error;
      }
    },
    getCurrentUser: (requestOptions?: RequestOptions) =>
      request("/auth/me", "GET", undefined, appUser, requestOptions),
    updateProfile: (profile: ProfileUpdate, requestOptions?: RequestOptions) =>
      request("/profile", "PATCH", profile, appUser, requestOptions),
    uploadAvatar: (image: string, requestOptions?: RequestOptions) =>
      request(
        "/profile/avatar",
        "POST",
        { image },
        (value) => {
          if (
            !isRecord(value) ||
            typeof value.avatar !== "string" ||
            !value.avatar
          )
            throw invalidResponse();
          return value as { avatar: string };
        },
        requestOptions,
      ),
    getMemberDashboard: (
      referenceDate?: string,
      requestOptions?: RequestOptions,
    ) => {
      if (
        referenceDate !== undefined &&
        !/^\d{4}-\d{2}-\d{2}$/.test(referenceDate)
      ) {
        return Promise.reject(
          new AuthError("invalidInput", "Choose a valid dashboard date."),
        );
      }
      return request(
        `/member/dashboard${referenceDate === undefined ? "" : `?referenceDate=${encodeURIComponent(referenceDate)}`}`,
        "GET",
        undefined,
        memberDashboard,
        requestOptions,
      );
    },
  };
}

export type AuthApi = ReturnType<typeof createAuthApi>;
