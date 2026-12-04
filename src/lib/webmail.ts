const DEFAULT_WEBMAIL_URL = 'https://app.titan.email/';

/** Titan login for @annoorinternationalschool.com. NEXT_PUBLIC_WEBMAIL_URL overrides the default. */
export function webmailUrl(override?: string): string {
  const fromEnv = override
    ?? (import.meta.env?.NEXT_PUBLIC_WEBMAIL_URL as string | undefined)
    ?? (import.meta.env?.VITE_WEBMAIL_URL as string | undefined);
  const url = (fromEnv || DEFAULT_WEBMAIL_URL).trim();
  return url || DEFAULT_WEBMAIL_URL;
}
