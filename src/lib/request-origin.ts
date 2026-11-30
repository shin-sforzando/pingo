/**
 * Resolve the public origin of the current request from proxy headers.
 *
 * Lives outside layout.tsx so its header handling can be unit-tested: it runs
 * in the root layout for every page, and an exception here once meant a 500
 * on every page.
 *
 * Returns only an origin (scheme + host + port). A Host header such as
 * "evil.example/path" or "user@evil.example" still parses as a URL, so taking
 * .origin keeps paths and credentials out of og:image URLs.
 */
export function resolveRequestOrigin(
  headerList: Pick<Headers, "get">,
  fallback: string,
): URL {
  // Proxies may append values ("https,http"); the first one is the client-facing hop
  const firstValue = (name: string) =>
    headerList.get(name)?.split(",")[0]?.trim() || undefined;

  const host = firstValue("x-forwarded-host") ?? firstValue("host");
  if (!host) return new URL(fallback);

  // Cloud Run terminates TLS in front of the container and reports the
  // original scheme only through x-forwarded-proto
  const protocol =
    firstValue("x-forwarded-proto") === "http" ? "http" : "https";

  try {
    return new URL(new URL(`${protocol}://${host}`).origin);
  } catch {
    return new URL(fallback);
  }
}
