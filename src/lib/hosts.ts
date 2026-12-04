const DEFAULT_PUBLIC_HOST = 'annoorinternationalschool.com';
const DEFAULT_ADMIN_HOST = 'admin.annoorinternationalschool.com';

export type HostKind = 'public' | 'admin' | 'open';
export type LoginEntry = 'guardian' | 'staff' | 'teacher';

export interface HostEnv {
  publicHost?: string;
  adminHost?: string;
}

/**
 * Host from the browser or from an env value.
 * Strips scheme, path, port, trailing dots, and a leading www on the admin name.
 * `www.admin.example.com` and `ADMIN.example.com:443` both become `admin.example.com`.
 */
export function normalizeHostname(value: string): string {
  let host = (value || '').trim().toLowerCase();
  if (!host) return '';
  host = host.replace(/^[a-z][a-z0-9+.-]*:\/\//, '');
  host = host.split('/')[0]?.split('?')[0]?.split('#')[0] ?? '';
  host = host.replace(/\.+$/, '');
  if (host.startsWith('[')) {
    const end = host.indexOf(']');
    return end >= 0 ? host.slice(0, end + 1) : host;
  }
  const colon = host.lastIndexOf(':');
  if (colon > 0 && /^\d+$/.test(host.slice(colon + 1))) host = host.slice(0, colon);
  if (host.startsWith('www.admin.')) host = host.slice(4);
  return host;
}

function canonicalPublicHost(env: HostEnv = {}): string {
  const host = normalizeHostname(env.publicHost || DEFAULT_PUBLIC_HOST).replace(/^www\./, '');
  return host || DEFAULT_PUBLIC_HOST;
}

function canonicalAdminHost(env: HostEnv = {}): string {
  const publicHost = canonicalPublicHost(env);
  const configured = normalizeHostname(env.adminHost || '');
  if (!configured || configured === publicHost || configured === `www.${publicHost}`) {
    return `admin.${publicHost}`;
  }
  return configured;
}

function isAdminHostname(host: string, adminHost: string, publicHost: string): boolean {
  return host === adminHost
    || host === `www.${adminHost}`
    || host === `admin.${publicHost}`
    || host === `admin.www.${publicHost}`;
}

export function classifyHost(hostname: string, env: HostEnv = {}): HostKind {
  const host = normalizeHostname(hostname);
  if (!host || host === 'localhost' || host === '127.0.0.1' || host.endsWith('.vercel.app')) {
    return 'open';
  }
  const publicHost = canonicalPublicHost(env);
  const adminHost = canonicalAdminHost(env);
  if (isAdminHostname(host, adminHost, publicHost)) return 'admin';
  if (host === publicHost || host === `www.${publicHost}`) return 'public';
  return 'open';
}

function browserHostEnv(): HostEnv {
  return {
    publicHost: import.meta.env?.VITE_PUBLIC_HOST,
    adminHost: import.meta.env?.VITE_ADMIN_HOST,
  };
}

export function currentHostKind(): HostKind {
  if (typeof window === 'undefined') return 'open';
  return classifyHost(window.location.hostname, browserHostEnv());
}

export function publicOrigin(env: HostEnv = browserHostEnv()): string {
  return `https://${canonicalPublicHost(env)}`;
}

export function adminOrigin(env: HostEnv = browserHostEnv()): string {
  return `https://${canonicalAdminHost(env)}`;
}

const PUBLIC_PATHS = new Set([
  '/',
  '/about',
  '/academics',
  '/admission',
  '/facilities',
  '/teachers',
  '/notices',
  '/gallery',
  '/contact',
]);

export function isMarketingPath(pathname: string): boolean {
  return PUBLIC_PATHS.has(pathname) || pathname.startsWith('/departments/');
}

/**
 * Public host: guardian login and guardian dashboard only.
 * Admin host: staff login stays here, including `/` and `/login`.
 * Other marketing pages opened on the admin host go to the public site.
 * localhost and *.vercel.app stay open so every route can be tested.
 */
export function hostRedirect(hostname: string, pathname: string, role: string | null, env: HostEnv = {}): string | null {
  const kind = classifyHost(hostname, env);
  if (kind === 'open') return null;
  const publicHost = canonicalPublicHost(env);
  const adminHost = canonicalAdminHost(env);
  if (kind === 'admin' && pathname !== '/' && pathname !== '/login' && isMarketingPath(pathname)) {
    return `https://${publicHost}${pathname}`;
  }
  if (kind === 'public' && role && role !== 'guardian' && pathname.startsWith('/dashboard')) {
    return `https://${adminHost}/dashboard`;
  }
  if (kind === 'admin' && role === 'guardian' && pathname.startsWith('/dashboard')) {
    return `https://${publicHost}/dashboard`;
  }
  return null;
}

export function loginHostMessage(hostname: string, role: string, env: HostEnv = {}): string | null {
  const kind = classifyHost(hostname, env);
  if (kind === 'open') return null;
  if (kind === 'public' && role !== 'guardian') {
    return 'স্টাফ লগইন শুধু admin সাইটে। এই ঠিকানায় শুধু অভিভাবক লগইন করা যায়।';
  }
  if (kind === 'admin' && role === 'guardian') {
    return 'অভিভাবক লগইন মূল ওয়েবসাইটে। এই ঠিকানায় স্টাফ লগইন।';
  }
  return null;
}

/** Staff email can receive a Firebase reset. Guardian and teacher mobile logins cannot. */
export function passwordResetMode(hostKind: HostKind, entry: LoginEntry): 'email' | 'office' {
  if (hostKind === 'public' || entry !== 'staff') return 'office';
  return 'email';
}

export const OFFICE_PASSWORD_MESSAGE = 'মোবাইল লগইনের পাসওয়ার্ড এখান থেকে বদলানো যায় না। স্কুল অফিসে যোগাযোগ করুন।';
export const RESET_EMAIL_SENT_MESSAGE = 'পাসওয়ার্ড বদলানোর লিঙ্ক ইমেইলে পাঠানো হয়েছে। ইনবক্স দেখুন।';
