const FALLBACK = '/dashboard';

/** Where to go after login. `next` comes from the URL, so only same-origin paths are followed. */
export function safeDestination(next: string | null, origin: string): string {
  if (!next) return FALLBACK;
  try {
    // Parse like the browser does: it reads "/\evil.example" as another host.
    const url = new URL(next, origin);
    if (url.origin !== origin || url.pathname.startsWith('//')) return FALLBACK;
    return url.pathname + url.search + url.hash;
  } catch {
    return FALLBACK;
  }
}
