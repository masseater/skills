import { Effect, FileSystem, Path, Schema, String as Str } from "effect";

/** @hime5 cogload.gitbook-pages.links.external-link */
export const EXTERNAL_LINK = /^[a-z][a-z0-9+.-]*:/iu;
/** @hime5 cogload.gitbook-pages.links.safe-link */
const SAFE_LINK = /^(?:https?:|mailto:|tel:|data:image\/(?:png|jpe?g|gif|webp|svg\+xml);)/iu;

const taggedError = Schema.TaggedError;

export class DocumentError extends taggedError<DocumentError, { readonly brand: unique symbol }>()(
  "DocumentError",
  { reason: Schema.String },
) {}

/** @internal */
export const requireFile = Effect.fn("requireFile")(function* requireFile(
  file: string,
  reason: string,
) {
  const fs = yield* FileSystem.FileSystem;
  const present = yield* fs.exists(file);
  if (!present) {
    return yield* DocumentError.make({ reason });
  }
  return file;
});

export const safeLink = Effect.fn("safeLink")(function* safeLink(href: string, source: string) {
  if (EXTERNAL_LINK.test(href) && !SAFE_LINK.test(href)) {
    return yield* DocumentError.make({
      reason: `${source} links ${href}; only http, https, mailto, tel and image data links are allowed`,
    });
  }
  return href;
});

/** @internal */
export const resolveInside = Effect.fn("resolveInside")(function* resolveInside(
  here: string,
  target: string,
  source: string,
) {
  const path = yield* Path.Path;
  const resolved = path.normalize(path.join(here, target));
  if (resolved === ".." || Str.startsWith("../")(resolved)) {
    return yield* DocumentError.make({
      reason: `${source} links ${target}, which is outside the document folder`,
    });
  }
  return resolved;
});

export const decodePath = (encoded: string): Effect.Effect<string, DocumentError> =>
  Effect.try({
    try: () => decodeURI(encoded),
    catch: () =>
      DocumentError.make({
        reason: `${encoded} is not a valid link: it has a % that is not followed by two hex digits`,
      }),
  });
