import path from "node:path";

const SCHEME = /^[a-z][a-z0-9+.-]*:/i;
const SAFE_LINK = /^(?:https?:|mailto:|tel:|data:image\/(?:png|jpe?g|gif|webp|svg\+xml);)/i;

export function isExternalLink(href: string): boolean {
  return SCHEME.test(href);
}

export function assertSafeLink(href: string, source: string): void {
  if (SCHEME.test(href) && !SAFE_LINK.test(href)) {
    throw new Error(
      `${source} links ${href}; only http, https, mailto, tel and image data links are allowed`,
    );
  }
}

export function resolveInside(here: string, target: string, source: string): string {
  const resolved = path.posix.normalize(path.posix.join(here, target));
  if (resolved === ".." || resolved.startsWith("../")) {
    throw new Error(`${source} links ${target}, which is outside the document folder`);
  }
  return resolved;
}
