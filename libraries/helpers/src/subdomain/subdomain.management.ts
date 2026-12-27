import { parse } from 'tldts';

export function getCookieUrlFromDomain(domain: string) {
  // the app and its API share one address, so the session stays on it: the
  // other sites of the same domain never get it
  return parse(domain).hostname!;
}
