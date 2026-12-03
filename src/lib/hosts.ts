const DEFAULT_PUBLIC_HOST = 'annoorinternationalschool.com';
const DEFAULT_ADMIN_HOST = 'admin.annoorinternationalschool.com';

export type HostKind = 'public' | 'admin' | 'open';

export interface HostEnv {
  publicHost?: string;
  adminHost?: string;
}

export function classifyHost(hostname: string, env: HostEnv = {}): HostKind {
  const host = hostname.trim().toLowerCase().split(':')[0];
  if (!host || host === 'localhost' || host === '127.0.0.1' || host.endsWith('.vercel.app')) {
    return 'open';
  }
  const publicHost = (env.publicHost || DEFAULT_PUBLIC_HOST).trim().toLowerCase();
  const adminHost = (env.adminHost || DEFAULT_ADMIN_HOST).trim().toLowerCase();
  if (host === adminHost) return 'admin';
  if (host === publicHost || host === `www.${publicHost}`) return 'public';
  return 'open';
}

export function currentHostKind(): HostKind {
  if (typeof window === 'undefined') return 'open';
  return classifyHost(window.location.hostname, {
    publicHost: import.meta.env.VITE_PUBLIC_HOST,
    adminHost: import.meta.env.VITE_ADMIN_HOST,
  });
}

export function publicOrigin(): string {
  const host = (import.meta.env.VITE_PUBLIC_HOST || DEFAULT_PUBLIC_HOST).trim().toLowerCase();
  return `https://${host}`;
}

export function adminOrigin(): string {
  const host = (import.meta.env.VITE_ADMIN_HOST || DEFAULT_ADMIN_HOST).trim().toLowerCase();
  return `https://${host}`;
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
 * Admin host: staff login. Guardian sessions are sent back to the public host.
 * localhost and *.vercel.app stay open so every route can be tested.
 */
export function hostRedirect(hostname: string, pathname: string, role: string | null, env: HostEnv = {}): string | null {
  const kind = classifyHost(hostname, env);
  if (kind === 'open') return null;
  const publicHost = (env.publicHost || DEFAULT_PUBLIC_HOST).trim().toLowerCase();
  const adminHost = (env.adminHost || DEFAULT_ADMIN_HOST).trim().toLowerCase();
  if (kind === 'admin' && isMarketingPath(pathname)) {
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
