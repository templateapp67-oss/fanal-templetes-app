import { useCallback, useEffect, useState } from 'react';

// ============================================================================
// Minimal path routing.
//
// The app has no router dependency and switches screens with `AppView` state,
// so nothing had ever read `window.location.pathname`. This adds just enough
// path handling for one real URL — `/customer/bookings` — without pulling a
// router into a project that does not otherwise use one.
//
// Deep links already resolve: `vercel.json` rewrites every non-API path to
// `index.html`, the Express server has `app.get("*", ...)`, and Vite's dev
// middleware does the same. So the browser always gets the SPA; all that was
// missing was something looking at the path once it loaded.
// ============================================================================

export const MY_BOOKINGS_PATH = '/customer/bookings';
export const BOOKING_DETAIL_PREFIX = '/customer/booking';
export const OWNER_DASHBOARD_PATH = '/owner/dashboard';

export function isOwnerDashboardPath(pathname: string): boolean {
  const path = normalizePath(pathname);
  return path === OWNER_DASHBOARD_PATH || path === '/dashboard' || path === '/owner';
}
export const STAFF_PERFORMANCE_PATH = '/owner/dashboard/staff-performance';
export const STAFF_COMMISSION_PATH = '/owner/dashboard/staff-performance/commission';
export const OWNER_STAFF_PERFORMANCE_PATH = STAFF_PERFORMANCE_PATH;

// ---------------------------------------------------------------------------
// Customer App (`/app/...`)
// ---------------------------------------------------------------------------
// The Customer App is a second surface of the same deployment: its own path
// namespace, its own sub-navigation, and no changes to the owner screens. Like
// the booking pages it is state-driven from the URL, so a refresh or a shared
// deep link lands on the same screen.
export const CUSTOMER_APP_ROOT = '/app';

export type CustomerSection =
  | 'auth'
  | 'profile'
  | 'account-settings'
  | 'location'
  | 'home'
  | 'salon'
  | 'book'
  | 'bookings'
  | 'booking'
  | 'reviews'
  | 'favourites'
  | 'wallet'
  | 'qr'
  | 'pass'
  | 'membership'
  | 'referral'
  | 'notifications'
  | 'offers'
  | 'settings'
  | 'data';

export interface CustomerRoute {
  section: CustomerSection;
  /** `:id` segment for salon/booking routes (id or subdomain). */
  id: string;
  /** Second id segment, e.g. `/app/salon/:id/services` as a tab. */
  tab: string;
}

/** True when the path belongs to the Customer App at all. */
export function isCustomerAppPath(pathname: string): boolean {
  const path = normalizePath(pathname);
  return path === CUSTOMER_APP_ROOT || path.startsWith(`${CUSTOMER_APP_ROOT}/`);
}

const CUSTOMER_SECTIONS: Record<string, CustomerSection> = {
  '': 'home',
  auth: 'auth',
  signin: 'auth',
  profile: 'profile',
  me: 'profile',
  location: 'location',
  home: 'home',
  search: 'home',
  salon: 'salon',
  book: 'book',
  bookings: 'bookings',
  booking: 'booking',
  reviews: 'reviews',
  favourites: 'favourites',
  wallet: 'wallet',
  rewards: 'wallet',
  qr: 'qr',
  pass: 'pass',
  salonpass: 'pass',
  membership: 'membership',
  referral: 'referral',
  referrals: 'referral',
  notifications: 'notifications',
  offers: 'offers',
  data: 'data',
  settings: 'settings',
  support: 'settings',
  privacy: 'settings',
};

/**
 * Parse `/app`, `/app/salon/:id`, `/app/salon/:id/services`, `/app/booking/:id`.
 * Unknown sub-paths fall back to `home` rather than a blank screen: a typo in a
 * shared link should still land the customer somewhere they can use.
 */
export function matchCustomerRoute(pathname: string): CustomerRoute {
  const path = normalizePath(pathname);
  const segments = path.split('/').filter((segment) => segment.length > 0);
  if (segments[0]?.toLowerCase() !== 'app') return { section: 'home', id: '', tab: '' };
  const raw = segments.slice(1);
  const head = String(raw[0] || '').toLowerCase();
  const section = CUSTOMER_SECTIONS[head] ?? 'home';
  // Salon/booking routes carry an id; `salon` also carries a tab.
  const id = section === 'salon' || section === 'book' || section === 'booking' ? decodeRouteSegment(raw[1] || '') : '';
  const tab = section === 'salon' ? decodeRouteSegment(raw[2] || '') : '';
  if (id === null || tab === null) return { section: 'home', id: '', tab: '' };
  return { section, id, tab };
}

/** A damaged shared link must not throw during the application's first render. */
function decodeRouteSegment(value: string): string | null {
  try { return decodeURIComponent(value); }
  catch { return null; }
}

export function customerPath(section: CustomerSection, id = '', tab = ''): string {
  const parts = [CUSTOMER_APP_ROOT];
  if (section !== 'home') parts.push(section);
  if (id) parts.push(encodeURIComponent(id));
  if (tab) parts.push(tab);
  return parts.join('/');
}

/**
 * Strip a trailing slash (keeping the bare "/") so both spellings match.
 *
 * Callers sometimes pass a full SPA target (`/editor?site=...`) rather than a
 * bare pathname. Routing decisions must never treat the query string as part
 * of the path, otherwise an owner editor URL can be misclassified and a public
 * `?site=slug` link can be overwritten by a route fallback.
 */
export function normalizePath(pathname: string): string {
  const value = String(pathname ?? '').trim();
  const pathOnly = (value.split(/[?#]/, 1)[0] || '/').trim();
  if (!pathOnly || pathOnly === '/') return '/';
  return pathOnly.replace(/\/+$/, '') || '/';
}


/** True when the path is the customer's "My Bookings" page. */
export function isMyBookingsPath(pathname: string): boolean {
  return normalizePath(pathname).toLowerCase() === MY_BOOKINGS_PATH;
}

/** True when the path is the owner-only Staff Performance dashboard. */
export function isStaffPerformancePath(pathname: string): boolean {
  return normalizePath(pathname).toLowerCase() === STAFF_PERFORMANCE_PATH;
}

/** Alias used by the main-line staff dashboard route. */
export function isOwnerStaffPerformancePath(pathname: string): boolean {
  return isStaffPerformancePath(pathname);
}

/** True when the path is the owner-only Staff Commission settings + payouts page. */
export function isStaffCommissionPath(pathname: string): boolean {
  return normalizePath(pathname).toLowerCase() === STAFF_COMMISSION_PATH;
}

// ---------------------------------------------------------------------------
// Growth Partner area (`/growth-partner/...`)
// ---------------------------------------------------------------------------
// Second surface of the same deployment, same Supabase Auth/database/backend.
// All six sections are real in Phase 6 (commission honestly reports that no
// partner commission model exists yet). Unknown sub-paths fall back to
// `dashboard` rather than a blank screen.
export const GROWTH_PARTNER_PATH = '/growth-partner';
export const GROWTH_PARTNER_LOGIN_PATH = '/growth-partner/login';

export type GrowthPartnerSection =
  | 'dashboard'
  | 'referrals'
  | 'customers'
  // The referral roll (`referrals`) and the filterable list (`customers`) both
  // answer "who signed up"; Referral History answers "which salons did they
  // publish" — one row per referred salon, read from
  // get_my_partner_referred_salons(). It is a real section of this area too,
  // not just of the /partner portal namespace.
  | 'referral-history'
  | 'performance'
  | 'commission'
  | 'profile';

export const GROWTH_PARTNER_SECTIONS: GrowthPartnerSection[] = [
  'dashboard',
  'referrals',
  'customers',
  'referral-history',
  'performance',
  'commission',
  'profile',
];

/** True when the path belongs to the Growth Partner area at all. */
export function isGrowthPartnerPath(pathname: string): boolean {
  const path = normalizePath(pathname).toLowerCase();
  return path === GROWTH_PARTNER_PATH || path.startsWith(`${GROWTH_PARTNER_PATH}/`);
}

/**
 * True when the path is the Growth Partner LOGIN route (a separate surface of
 * the same `/growth-partner/...` namespace: unauthenticated visitors to the
 * area are sent here, and a signed-in partner landing here is verified and
 * forwarded to the area without being asked to log in again).
 */
export function isGrowthPartnerLoginPath(pathname: string): boolean {
  return normalizePath(pathname).toLowerCase() === GROWTH_PARTNER_LOGIN_PATH;
}

/** Canonical URL for the Growth Partner login route. */
export function growthPartnerLoginPath(): string {
  return GROWTH_PARTNER_LOGIN_PATH;
}

/** Section for `/growth-partner` (dashboard) and `/growth-partner/:section`. */
export function matchGrowthPartnerRoute(pathname: string): GrowthPartnerSection {
  const segments = normalizePath(pathname)
    .split('/')
    .filter((segment) => segment.length > 0);
  if (segments[0]?.toLowerCase() !== 'growth-partner') return 'dashboard';
  const raw = String(segments[1] || '').toLowerCase();
  return (GROWTH_PARTNER_SECTIONS as string[]).includes(raw)
    ? (raw as GrowthPartnerSection)
    : 'dashboard';
}

/** Canonical URL for a Growth Partner section. */
export function growthPartnerPath(section: GrowthPartnerSection = 'dashboard'): string {
  return section === 'dashboard' ? GROWTH_PARTNER_PATH : `${GROWTH_PARTNER_PATH}/${section}`;
}

// ---------------------------------------------------------------------------
// Partner portal (`/partner/...`) — the PART 2 canonical Growth Partner routes.
// ---------------------------------------------------------------------------
// A second, shorter alias namespace over the SAME area: `/partner/login` is the
// dedicated login page (Growth Partner Login) and `/partner/dashboard` is where
// a verified, active partner lands after signing in. The legacy
// `/growth-partner/...` routes keep working unchanged — both namespaces render
// the same component, the same Supabase Auth and the same backend RLS checks.
export const PARTNER_PORTAL_ROOT = '/partner';
export const PARTNER_LOGIN_PATH = '/partner/login';
export const PARTNER_DASHBOARD_PATH = '/partner/dashboard';

/** True when the path belongs to the partner portal at all (`/partner`, `/partner/...`). */
export function isPartnerPortalPath(pathname: string): boolean {
  const path = normalizePath(pathname).toLowerCase();
  return path === PARTNER_PORTAL_ROOT || path.startsWith(`${PARTNER_PORTAL_ROOT}/`);
}

/**
 * True when the path is the dedicated partner LOGIN route. Unauthenticated
 * visitors to any `/partner/*` route are sent here; a signed-in, verified,
 * ACTIVE partner landing here is forwarded to `/partner/dashboard` without
 * being asked to log in again.
 */
export function isPartnerLoginPath(pathname: string): boolean {
  return normalizePath(pathname).toLowerCase() === PARTNER_LOGIN_PATH;
}

/**
 * Section of the partner portal. The five primary sections mirror the sidebar
 * menu (Dashboard, My Referral Code, Referred Users, Referral Status,
 * Profile); `performance` and `commission` keep their URL-reachable content
 * (they are real today) but are not in the sidebar menu yet — they will appear
 * once the fuller dashboard modules (Earnings, Commission, Withdrawals, …)
 * land, without redesigning the shell.
 *
 * PART 3: the seven modules that used to be disabled "Soon" slots — Earnings,
 * Withdrawals, Marketing Materials, Partner Levels, Leaderboards, Notifications
 * and Support — are now live routes in the sidebar registry, so every section
 * below resolves to a real page.
 */
export type PartnerPortalSection =
  | 'dashboard'
  | 'referral-code'
  | 'referred-users'
  | 'referral-status'
  // Referral History (/partner/referral-history) — the referred-salons roll
  // backed by get_my_partner_referred_salons(). Registered in the union, the
  // URL sections, the sidebar menu and PARTNER_PORTAL_PATHS below: a live menu
  // entry must resolve its own URL and its own content, never the dashboard.
  | 'referral-history'
  | 'profile'
  | 'account-settings'
  | 'diagnostics'
  | 'rewards'
  | 'performance'
  | 'commission'
  | 'earnings'
  | 'withdrawals'
  | 'marketing-materials'
  | 'partner-levels'
  | 'leaderboards'
  | 'notifications'
  | 'support';

/** Every URL-reachable partner-portal section, in canonical sidebar order. */
export const PARTNER_PORTAL_SECTIONS: PartnerPortalSection[] = [
  'dashboard',
  'referral-code',
  'referred-users',
  'referral-status',
  'referral-history',
  'rewards',
  'performance',
  'commission',
  'earnings',
  'withdrawals',
  'marketing-materials',
  'partner-levels',
  'leaderboards',
  'notifications',
  'support',
  'profile',
  'account-settings',
  'diagnostics',
];

/** Sidebar sections (the menu) — a subset of the URL sections. */
export const PARTNER_PORTAL_MENU_SECTIONS: PartnerPortalSection[] = [
  'dashboard',
  'referral-code',
  'referred-users',
  'referral-status',
  'referral-history',
  'rewards',
  'commission',
  'earnings',
  'withdrawals',
  'partner-levels',
  'leaderboards',
  'marketing-materials',
  'notifications',
  'support',
  'profile',
  'account-settings',
  'diagnostics',
];

/** Canonical URL for each partner-portal section. */
const PARTNER_PORTAL_PATHS: Record<PartnerPortalSection, string> = {
  dashboard: PARTNER_DASHBOARD_PATH,
  'referral-code': `${PARTNER_PORTAL_ROOT}/referral`,
  'referred-users': `${PARTNER_PORTAL_ROOT}/referrals`,
  'referral-status': `${PARTNER_PORTAL_ROOT}/referral-status`,
  'referral-history': `${PARTNER_PORTAL_ROOT}/referral-history`,
  profile: `${PARTNER_PORTAL_ROOT}/profile`,
  'account-settings': `${PARTNER_PORTAL_ROOT}/account-settings`,
  diagnostics: `${PARTNER_PORTAL_ROOT}/diagnostics`,
  rewards: `${PARTNER_PORTAL_ROOT}/rewards`,
  performance: `${PARTNER_PORTAL_ROOT}/performance`,
  commission: `${PARTNER_PORTAL_ROOT}/commission`,
  earnings: `${PARTNER_PORTAL_ROOT}/earnings`,
  withdrawals: `${PARTNER_PORTAL_ROOT}/withdrawals`,
  // The promoted modules keep short URL segments (`/partner/marketing`) while
  // their section ids stay descriptive (`marketing-materials`) — the id names
  // the content, the segment names the address. The long spellings stay
  // resolvable through PARTNER_PORTAL_ALIASES below.
  'marketing-materials': `${PARTNER_PORTAL_ROOT}/marketing`,
  'partner-levels': `${PARTNER_PORTAL_ROOT}/levels`,
  leaderboards: `${PARTNER_PORTAL_ROOT}/leaderboard`,
  notifications: `${PARTNER_PORTAL_ROOT}/notifications`,
  support: `${PARTNER_PORTAL_ROOT}/support`,
};

/**
 * Legacy `/partner/:section` aliases → canonical sections. The portal briefly
 * used the growth-partner section ids (`/partner/referrals`,
 * `/partner/customers`); those links keep working and resolve to the canonical
 * menu sections. The long-form ids of the promoted modules
 * (`/partner/marketing-materials`, `/partner/partner-levels`,
 * `/partner/leaderboards`) resolve too, so a link shared before the segments
 * were shortened is never a dead end.
 */
const PARTNER_PORTAL_ALIASES: Record<string, PartnerPortalSection> = {
  referral: 'referral-code',
  referrals: 'referred-users',
  customers: 'referral-status',
  marketing: 'marketing-materials',
  levels: 'partner-levels',
  leaderboard: 'leaderboards',
};

/**
 * Section for `/partner` (dashboard), `/partner/dashboard` and
 * `/partner/:section`. Legacy aliases resolve to their canonical section and
 * unknown sub-paths fall back to `dashboard` rather than a blank screen — the
 * authorization gate still runs, so an unauthenticated visitor is redirected
 * to the login route and a non-partner still gets the access-denied state (an
 * unknown path is never a bypass).
 */
export function matchPartnerPortalRoute(pathname: string): PartnerPortalSection {
  const segments = normalizePath(pathname)
    .split('/')
    .filter((segment) => segment.length > 0);
  if (segments[0]?.toLowerCase() !== 'partner') return 'dashboard';
  const raw = String(segments[1] || '').toLowerCase();
  if (!raw || raw === 'dashboard') return 'dashboard';
  if ((PARTNER_PORTAL_SECTIONS as string[]).includes(raw)) return raw as PartnerPortalSection;
  const alias = PARTNER_PORTAL_ALIASES[raw];
  return alias ?? 'dashboard';
}

/** Canonical URL for a partner-portal section (always `/partner/<section>`). */
export function partnerPortalPath(section: PartnerPortalSection = 'dashboard'): string {
  return PARTNER_PORTAL_PATHS[section] ?? PARTNER_DASHBOARD_PATH;
}

// ---------------------------------------------------------------------------
// Onboarding App (`/onboarding/...`)
// ---------------------------------------------------------------------------
// A separate frontend surface of the same deployment — same Supabase project,
// same Auth, same database/RPCs/RLS as the Template App. Auth screens are
// public; referral + status are protected (the app resolves the final route
// from the backend onboarding state, so refreshes and deep links land on the
// correct screen). Unknown sub-paths fall back to `login`, never blank.
export const ONBOARDING_PATH = '/onboarding';

export type OnboardingSection = 'login' | 'signup' | 'forgot-password' | 'referral' | 'status' | 'website' | 'shop';

export const ONBOARDING_SECTIONS: OnboardingSection[] = [
  'login',
  'signup',
  'forgot-password',
  'referral',
  'status',
  'website',
  'shop',
];

/** True when the path belongs to the Onboarding App at all. */
export function isOnboardingPath(pathname: string): boolean {
  const path = normalizePath(pathname).toLowerCase();
  if (path === '/onboarding/website' || path === '/onboarding/handoff') return false;
  return path === '/signup' || path === '/register' || path === ONBOARDING_PATH || path.startsWith(`${ONBOARDING_PATH}/`);
}

/** Section for `/onboarding` (login) and `/onboarding/:section`. */
export function matchOnboardingRoute(pathname: string): OnboardingSection {
  if (['/signup', '/register'].includes(normalizePath(pathname).toLowerCase())) return 'signup';
  const segments = normalizePath(pathname)
    .split('/')
    .filter((segment) => segment.length > 0);
  if (segments[0]?.toLowerCase() !== 'onboarding') return 'login';
  const raw = String(segments[1] || '').toLowerCase();
  return (ONBOARDING_SECTIONS as string[]).includes(raw) ? (raw as OnboardingSection) : 'login';
}

/** Canonical URL for an Onboarding App section. */
export function onboardingPath(section: OnboardingSection = 'login'): string {
  return section === 'login' ? `${ONBOARDING_PATH}/login` : `${ONBOARDING_PATH}/${section}`;
}

// ---------------------------------------------------------------------------
// Template App handoff (`/onboarding/handoff?token=…&state=…`)
// ---------------------------------------------------------------------------
// The Template App side of the Phase 4 one-time handoff. The path lives under
// `/onboarding` but is NOT an onboarding screen: App.tsx renders the handoff
// page for it BEFORE the Onboarding App branch. The query carries only the
// short-lived opaque token (+ anti-CSRF state) — never identity, which the
// backend derives from the authenticated session during the exchange.
export const TEMPLATE_HANDOFF_PATH = '/onboarding/handoff';

/** True when the path is the Template App handoff page (query ignored). */
export function isTemplateHandoffPath(pathname: string): boolean {
  return normalizePath(pathname).toLowerCase() === TEMPLATE_HANDOFF_PATH;
}

export interface TemplateHandoffQuery {
  token: string;
  state: string;
}

/** Parse `?token=…&state=…` without touching window (SSR/test safe). */
export function matchTemplateHandoffQuery(search: string): TemplateHandoffQuery {
  try {
    const params = new URLSearchParams(String(search || ''));
    return {
      token: (params.get('token') || '').trim(),
      state: (params.get('state') || '').trim(),
    };
  } catch {
    return { token: '', state: '' };
  }
}

/** Canonical URL for one booking's detail page. */
export function bookingDetailPath(bookingId: string): string {
  return `${BOOKING_DETAIL_PREFIX}/${encodeURIComponent(String(bookingId ?? '').trim())}`;
}

/**
 * Extract the booking id from `/customer/booking/:bookingId`, or null.
 *
 * Matching on exact segments rather than a prefix is load-bearing: the list
 * lives at `/customer/bookings`, which *starts with* the detail prefix, so
 * `startsWith('/customer/booking')` would read the list page as a detail page
 * for a booking called "s".
 */
export function matchBookingDetailPath(pathname: string): string | null {
  const segments = normalizePath(pathname)
    .split('/')
    .filter((segment) => segment.length > 0);
  if (segments.length !== 3) return null;
  if (segments[0].toLowerCase() !== 'customer') return null;
  if (segments[1].toLowerCase() !== 'booking') return null;
  const id = segments[2];
  return id ? decodeRouteSegment(id) : null;
}

// ---------------------------------------------------------------------------
// Admin & Manager management (`/admin/...`)
// ---------------------------------------------------------------------------
// The staff-facing surface: the public manager onboarding form (a link a Super
// Admin shares), plus the operator panels — onboarding link generator, manager
// application review, the area-wise partner directory, work/reward audit and the
// payout desk. `/admin/*` never renders the owner app chrome, and every panel
// resolves the caller's role from SQL (`get_my_admin_access()`), not from the
// URL — a manager who types /admin/staff still gets the supervisor screens they
// are allowed, and a non-staff account gets the access-denied state.
export const ADMIN_ROOT = '/admin';
export const ADMIN_ONBOARD_MANAGER_PATH = '/admin/onboard-manager';
export const ADMIN_DASHBOARD_PATH = '/admin/dashboard';
export const ADMIN_APPLICATIONS_PATH = '/admin/applications';
export const ADMIN_STAFF_PATH = '/admin/staff';
export const ADMIN_PARTNERS_PATH = '/admin/partners';
export const ADMIN_PAYOUTS_PATH = '/admin/payouts';
export const ADMIN_AUDIT_PATH = '/admin/audit';

export function isAdminPath(pathname: string): boolean {
  const path = normalizePath(pathname).toLowerCase();
  return path === ADMIN_ROOT || path.startsWith(`${ADMIN_ROOT}/`);
}

/** The public onboarding form: no session, the link token is the authorization. */
export function isAdminOnboardingFormPath(pathname: string): boolean {
  return normalizePath(pathname).toLowerCase() === ADMIN_ONBOARD_MANAGER_PATH;
}

export type AdminSection = 'dashboard' | 'applications' | 'staff' | 'partners' | 'payouts' | 'audit';

const ADMIN_SECTIONS: AdminSection[] = ['dashboard', 'applications', 'staff', 'partners', 'payouts', 'audit'];

const ADMIN_SECTION_PATHS: Record<AdminSection, string> = {
  dashboard: ADMIN_DASHBOARD_PATH,
  applications: ADMIN_APPLICATIONS_PATH,
  staff: ADMIN_STAFF_PATH,
  partners: ADMIN_PARTNERS_PATH,
  payouts: ADMIN_PAYOUTS_PATH,
  audit: ADMIN_AUDIT_PATH,
};

/** Section for `/admin` (dashboard), `/admin/<section>`; unknown → dashboard. */
export function matchAdminRoute(pathname: string): AdminSection {
  const segments = normalizePath(pathname).split('/').filter(Boolean);
  if (segments[0]?.toLowerCase() !== 'admin') return 'dashboard';
  const raw = String(segments[1] || '').toLowerCase();
  if (!raw) return 'dashboard';
  return (ADMIN_SECTIONS as string[]).includes(raw) ? (raw as AdminSection) : 'dashboard';
}

export function adminPath(section: AdminSection = 'dashboard'): string {
  return ADMIN_SECTION_PATHS[section] ?? ADMIN_DASHBOARD_PATH;
}

export function adminSectionLabel(section: AdminSection): string {
  switch (section) {
    case 'applications': return 'Manager applications';
    case 'staff': return 'Team & roles';
    case 'partners': return 'Partner directory';
    case 'payouts': return 'Payout desk';
    case 'audit': return 'Work & audit report';
    default: return 'Overview';
  }
}

// ---------------------------------------------------------------------------
// Settings, Editor & Onboarding Website Guard Routes
// ---------------------------------------------------------------------------
export const SETTINGS_PROFILE_PATH = '/settings/profile';
export const ONBOARDING_WEBSITE_PATH = '/onboarding/website';
/** Legacy/public setup address kept as an alias for the same screen. */
export const SETUP_PATH = '/setup';
export const EDITOR_PATH = '/editor';
export const TEMPLATES_PATH = '/templates';

export interface TemplateExplorerRoute {
  /** Template shown in the full-screen preview, if any. */
  templateId: string | null;
  preview: boolean;
  /** Explorer filters stay in the URL so sharing/back/refresh are reliable. */
  category: string;
  query: string;
}

export function isTemplatesPath(pathname: string): boolean {
  const path = normalizePath(pathname).toLowerCase();
  return path === TEMPLATES_PATH || path.startsWith(`${TEMPLATES_PATH}/`);
}

/** Parse only the two supported explorer screens; malformed paths fall back to the catalogue. */
export function matchTemplateExplorerRoute(pathname: string, search = ''): TemplateExplorerRoute {
  const path = normalizePath(pathname);
  const parts = path.split('/').filter(Boolean);
  const templateId = parts.length === 3 && parts[0] === 'templates' && parts[2] === 'preview'
    ? decodeRouteSegment(parts[1])
    : null;
  let category = '';
  let query = '';
  try {
    const params = new URLSearchParams(search || '');
    category = (params.get('category') || '').trim().toLowerCase();
    query = (params.get('q') || '').trim();
  } catch {}
  return { templateId, preview: Boolean(templateId), category, query };
}

/** Canonical, URL-encoded explorer path. Empty filters are deliberately omitted. */
export function templateExplorerPath(options: { category?: string; query?: string; templateId?: string; preview?: boolean } = {}): string {
  const params = new URLSearchParams();
  if (options.category?.trim()) params.set('category', options.category.trim().toLowerCase());
  if (options.query?.trim()) params.set('q', options.query.trim());
  const base = options.preview && options.templateId
    ? `${TEMPLATES_PATH}/${encodeURIComponent(options.templateId)}/preview`
    : TEMPLATES_PATH;
  const suffix = params.toString();
  return suffix ? `${base}?${suffix}` : base;
}

export function isSettingsProfilePath(pathname: string): boolean {
  return normalizePath(pathname).toLowerCase().startsWith(SETTINGS_PROFILE_PATH);
}

export function isEditorPath(pathname: string): boolean {
  return normalizePath(pathname).toLowerCase().startsWith(EDITOR_PATH);
}

export function isOnboardingWebsitePath(pathname: string): boolean {
  const p = normalizePath(pathname).toLowerCase();
  return p === ONBOARDING_WEBSITE_PATH || p === SETUP_PATH || p === '/onboarding' || p.startsWith('/onboarding/');
}

export function parseNextUrl(search: string): string | null {
  try {
    const params = new URLSearchParams(String(search || ''));
    const next = params.get('next');
    return next ? (next.startsWith('/') ? next : `/${next}`) : null;
  } catch {
    return null;
  }
}

export function parseSiteParam(search: string): string | null {
  try {
    const params = new URLSearchParams(String(search || ''));
    const site = params.get('site');
    return site ? site.trim() : null;
  } catch {
    return null;
  }
}

/**
 * The selected template travels to the existing editor as a stable registry
 * id. This is intentionally separate from `site`: a first-time owner has no
 * salon id yet, but must still land in the editor after choosing a design.
 */
export function editorTemplateId(search = ''): string | null {
  try {
    const params = new URLSearchParams(search);
    // `templateId` is the public handoff spelling. Accept the short legacy
    // `template` spelling too so old shared links do not enter a setup loop.
    const templateId = (params.get('templateId') || params.get('template'))?.trim();
    return templateId || null;
  } catch {
    return null;
  }
}

export function buildEditorUrl(siteId?: string | null, templateId?: string | null): string {
  const params = new URLSearchParams();
  if (siteId) params.set('site', siteId);
  if (templateId) params.set('templateId', templateId);
  const suffix = params.toString();
  return suffix ? `${EDITOR_PATH}?${suffix}` : EDITOR_PATH;
}

export function buildSettingsProfileUrl(nextPath?: string | null): string {
  return nextPath ? `${SETTINGS_PROFILE_PATH}?next=${encodeURIComponent(nextPath)}` : SETTINGS_PROFILE_PATH;
}

interface PathRouteState {
  path: string;
  search: string;
}

function currentRoute(): PathRouteState {
  if (typeof window === 'undefined' || !window.location) return { path: '/', search: '' };
  return {
    path: normalizePath(window.location.pathname),
    search: window.location.search || '',
  };
}

function parseNavigationTarget(to: string): { href: string; path: string; search: string } {
  const raw = String(to || '/').trim() || '/';
  const base = typeof window !== 'undefined' && window.location?.origin
    ? window.location.origin
    : 'https://nexora.local';
  try {
    const parsed = new URL(raw.startsWith('/') ? raw : `/${raw}`, base);
    return {
      href: `${parsed.pathname}${parsed.search}${parsed.hash}`,
      path: normalizePath(parsed.pathname),
      search: parsed.search || '',
    };
  } catch {
    return { href: '/', path: '/', search: '' };
  }
}

/**
 * Track the current path/search and expose a `navigate` that keeps the URL and
 * rendered screen in step. Subscribes to `popstate` so back/forward work.
 */
export function usePathRoute(): { path: string; search: string; navigate: (to: string) => void } {
  const [route, setRoute] = useState<PathRouteState>(currentRoute);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPop = () => setRoute(currentRoute());
    window.addEventListener('popstate', onPop);
    // Another part of the app may have pushed a route before this mounted.
    setRoute(currentRoute());
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((to: string) => {
    // Route state is always the pathname; search/hash stay visible in the URL
    // but must never become a section id (e.g. "signup?ref=CODE").
    const raw = String(to || '/');
    let next = normalizePath(raw.split(/[?#]/, 1)[0] || '/');
    let href = raw;
    if (typeof window !== 'undefined') {
      const target = new URL(raw, window.location.origin);
      next = normalizePath(target.pathname);
      href = `${target.pathname}${target.search}${target.hash}`;
    }
    if (typeof window === 'undefined' || !window.history?.pushState) {
      setPath(next);
      return;
    }
    const currentHref = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (currentHref !== href) window.history.pushState({}, '', href);
    setPath(next);
    const next = parseNavigationTarget(to);
    if (typeof window === 'undefined' || !window.history?.pushState) {
      setRoute({ path: next.path, search: next.search });
      return;
    }
    const currentHref = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (currentHref !== next.href) {
      window.history.pushState({}, '', next.href);
    }
    setRoute({ path: next.path, search: next.search });
  }, []);

  return { path: route.path, search: route.search, navigate };
}
