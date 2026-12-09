import type { Option } from "effect";
import { Effect, FileSystem, Path, Schema } from "effect";

import { approved } from "./approval.ts";
import type { Job } from "./approval.ts";
import { writeAll } from "./approvals.ts";
import { escaped, npmCall, optionsFor, otpOf, say } from "./npm-registry.ts";
import type { NpmFailed, Session } from "./npm-registry.ts";

/** @hime5 mstyle.mstyle.npm-claim.indent */
const INDENT = 2;
/** @hime5 mstyle.mstyle.npm-claim.owner-only */
const OWNER_ONLY = 0o600;
/** @hime5 mstyle.mstyle.npm-claim.one-socket */
const ONE_SOCKET = 1;
/** @hime5 mstyle.mstyle.npm-claim.visible-again */
const VISIBLE_AGAIN = "10 seconds";
/** @hime5 mstyle.mstyle.npm-claim.sequential */
const sequential = { concurrency: 1 } as const;
/** @hime5 mstyle.mstyle.npm-claim.login-shape */
const LoginShape = Schema.Struct({ loginUrl: Schema.String, doneUrl: Schema.String });
/** @hime5 mstyle.mstyle.npm-claim.package-shape */
const PackageShape = Schema.fromJsonString(
  Schema.Struct({
    name: Schema.String,
    license: Schema.optionalKey(Schema.Unknown),
    repository: Schema.optionalKey(Schema.Unknown),
    homepage: Schema.optionalKey(Schema.Unknown),
    bugs: Schema.optionalKey(Schema.Unknown),
  }),
);
const encodePretty = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown, { space: INDENT }));

/** @internal */
export const login = Effect.fn("login")(function* login(session: Session) {
  const fs = yield* FileSystem.FileSystem;
  const options = {
    registry: session.registry,
    authType: "web",
    npmCommand: "login",
    maxSockets: ONE_SOCKET,
  };
  const started = yield* npmCall(() =>
    session.fetch.json("/-/v1/login", { ...options, method: "POST", body: {} }),
  );
  const { loginUrl, doneUrl } = yield* Schema.decodeUnknownEffect(LoginShape)(started);
  const token = yield* approved(session, options, { url: loginUrl, doneUrl });
  yield* fs.writeFileString(session.npmrc, `//registry.npmjs.org/:_authToken=${token}\n`, {
    mode: OWNER_ONLY,
  });
  yield* say("LOGGED_IN", session.npmrc);
});

const visible = (session: Session, name: string): Effect.Effect<void> =>
  npmCall(() =>
    session.fetch.json(`/${escaped(name)}`, { registry: session.registry, preferOnline: true }),
  ).pipe(
    Effect.asVoid,
    Effect.catchTag("NpmFailed", () =>
      Effect.andThen(
        Effect.sleep(VISIBLE_AGAIN),
        Effect.suspend(() => visible(session, name)),
      ),
    ),
  );

const placeholderOf = Effect.fn("placeholderOf")(function* placeholderOf(
  session: Session,
  manifest: { readonly name: string },
) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const placeholder = path.join(session.dir, "placeholders", escaped(manifest.name));
  yield* fs.makeDirectory(placeholder, { recursive: true });
  const text = yield* encodePretty(manifest);
  yield* fs.writeFileString(path.join(placeholder, "package.json"), text);
  yield* fs.writeFileString(
    path.join(placeholder, "README.md"),
    `# ${manifest.name}\n\nThis version only reserves the name. Releases come from CI.\n`,
  );
  return placeholder;
});

const claimJob = Effect.fn("claimJob")(function* claimJob(session: Session, packageDir: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const text = yield* fs.readFileString(path.join(packageDir, "package.json"));
  const { name, ...links } = yield* Schema.decodeEffect(PackageShape)(text);
  const manifest = {
    name,
    version: "0.0.0",
    description: "Reserves the name until the first release from CI.",
    ...links,
  };
  const placeholder = yield* placeholderOf(session, manifest);
  const tarball = yield* npmCall(() =>
    session.tarball(`file:${placeholder}`, { Arborist: session.arborist }),
  );
  const base = yield* optionsFor(session, "publish");
  const options = { ...base, access: "public", provenance: false };
  return {
    name,
    label: `claim ${name}`,
    run: (code: Option.Option<string>): Effect.Effect<unknown, NpmFailed> =>
      npmCall(() => session.publish(manifest, tarball, { ...options, ...otpOf(code) })),
  } satisfies Job & { readonly name: string };
});

/** @internal */
export const claim = Effect.fn("claim")(function* claim(
  session: Session,
  packageDirs: readonly string[],
) {
  const jobs = yield* Effect.forEach(
    packageDirs,
    (packageDir) => claimJob(session, packageDir),
    sequential,
  );
  const options = yield* optionsFor(session, "publish");
  yield* writeAll(session, options, jobs);
  yield* Effect.forEach(
    jobs,
    ({ name }) => visible(session, name).pipe(Effect.andThen(say("VISIBLE", name))),
    sequential,
  );
});
