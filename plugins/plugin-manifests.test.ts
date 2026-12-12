import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { describe, expect, layer } from "@effect/vitest";
import {
  Array as Arr,
  Context,
  Effect,
  FileSystem,
  Layer,
  Option,
  Order,
  Path,
  Predicate,
  Result,
  Schema,
  Stream,
  String as Str,
  pipe,
} from "effect";
import { ChildProcess } from "effect/process";

/** @hime5 skills.plugin-manifests-test.ran */
interface Ran {
  readonly status: number;
  readonly output: string;
}

const claude = Effect.fn("claude")(function* claude(
  args: readonly string[],
  where: { readonly cwd: string; readonly env: Readonly<Record<string, string>> },
) {
  const path = yield* Path.Path;
  const bin = path.resolve(import.meta.dirname, "../node_modules/.bin/claude");
  const handle = yield* ChildProcess.make(bin, args, {
    cwd: where.cwd,
    env: where.env,
    extendEnv: true,
    stdin: "ignore",
  });
  const output = yield* handle.all.pipe(Stream.decodeText(), Stream.mkString);
  const code = yield* handle.exitCode;
  return { status: Number(code), output } satisfies Ran;
}, Effect.scoped);

/** @hime5 skills.plugin-manifests-test.passed */
const PASSED = 0;
/** @hime5 skills.plugin-manifests-test.md */
const MD = ".md";
/** @hime5 skills.plugin-manifests-test.skill-file */
const SKILL_FILE = "SKILL.md";
/** @hime5 skills.plugin-manifests-test.no-version */
const NO_VERSION = "No version specified";
/** @hime5 skills.plugin-manifests-test.no-description */
const NO_DESCRIPTION = "description: No marketplace description";
/** @hime5 skills.plugin-manifests-test.listed */
const LISTED = /^\s*\S+ \(\d+\)\s*/u;

/** @hime5 skills.plugin-manifests-test.marketplace-entry */
const MarketplaceEntry = Schema.Struct({ name: Schema.String, source: Schema.Unknown });
/** @hime5 skills.plugin-manifests-test.marketplace */
const Marketplace = Schema.fromJsonString(
  Schema.Struct({ name: Schema.String, plugins: Schema.Array(MarketplaceEntry) }),
);

/** @hime5 skills.plugin-manifests-test.warning */
const Warning = Schema.Struct({ path: Schema.String, message: Schema.String });
/** @hime5 skills.plugin-manifests-test.finding */
const Finding = Schema.Struct({ warnings: Schema.Array(Warning) });

/** @hime5 skills.plugin-manifests-test.report */
const Report = Schema.fromJsonString(
  Schema.Struct({ manifest: Finding, contents: Schema.Array(Finding) }),
);

/** @hime5 skills.plugin-manifests-test.local-plugin */
interface LocalPlugin {
  readonly name: string;
  readonly source: string;
}

/** @hime5 skills.plugin-manifests-test.sandbox-shape */
interface SandboxShape {
  readonly root: string;
  readonly repo: string;
  readonly env: Readonly<Record<string, string>>;
  readonly marketplace: string;
  readonly plugins: readonly LocalPlugin[];
}

class Sandbox extends Context.Service<Sandbox, SandboxShape>()(
  "masseater/plugins/plugin-manifests.test/Sandbox",
) {}

const trackedFiles = Effect.fn("trackedFiles")(function* trackedFiles(root: string) {
  const handle = yield* ChildProcess.make(
    "git",
    ["ls-files", "-z", "--cached", "--others", "--exclude-standard"],
    { cwd: root, stdin: "ignore" },
  );
  const listing = yield* handle.stdout.pipe(Stream.decodeText(), Stream.mkString);
  return pipe(Str.split(listing, "\0"), Arr.filter(Str.isNonEmpty));
}, Effect.scoped);

const copyFile = Effect.fn("copyFile")(function* copyFile(
  root: string,
  repo: string,
  file: string,
) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const from = path.join(root, file);
  const to = path.join(repo, file);
  const copied = fs
    .makeDirectory(path.dirname(to), { recursive: true })
    .pipe(Effect.andThen(fs.copyFile(from, to)));
  yield* Effect.when(copied, fs.exists(from));
});

const pluginsOf = (marketplace: typeof Marketplace.Type): readonly LocalPlugin[] =>
  pipe(
    marketplace.plugins,
    Arr.filterMap(({ name, source }) =>
      pipe(
        Option.liftPredicate(source, Predicate.isString),
        Option.map((local): LocalPlugin => ({ name, source: local })),
        Option.match({
          onNone: () => Result.failVoid,
          onSome: (plugin) => Result.succeed(plugin),
        }),
      ),
    ),
  );

const copyTracked = Effect.fn("copyTracked")(function* copyTracked(root: string, repo: string) {
  const files = yield* trackedFiles(root);
  yield* Effect.all(
    pipe(
      files,
      Arr.map((file) => copyFile(root, repo, file)),
    ),
    { concurrency: "unbounded" },
  );
});

const marketplaceOf = Effect.fn("marketplaceOf")(function* marketplaceOf(root: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const text = yield* fs.readFileString(path.join(root, ".claude-plugin/marketplace.json"));
  return yield* Schema.decodeEffect(Marketplace)(text);
});

const addMarketplace = Effect.fn("addMarketplace")(function* addMarketplace(
  repo: string,
  env: Readonly<Record<string, string>>,
) {
  const added = yield* claude(["plugin", "marketplace", "add", repo], { cwd: repo, env });

  expect(added.status, added.output).toBe(PASSED);
});

/** @hime5 skills.plugin-manifests-test.sandbox */
const sandbox = Effect.gen(function* sandbox() {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const root = path.resolve(import.meta.dirname, "..");
  const work = yield* fs.makeTempDirectoryScoped({ prefix: "plugin-manifests-" });
  const repo = path.join(work, "repo");
  const env = { CLAUDE_CONFIG_DIR: path.join(work, "config") };
  yield* copyTracked(root, repo);
  const marketplace = yield* marketplaceOf(root);
  yield* addMarketplace(repo, env);
  return { root, repo, env, marketplace: marketplace.name, plugins: pluginsOf(marketplace) };
});

/** @hime5 skills.plugin-manifests-test.sandbox-live */
const SandboxLive = Layer.effect(Sandbox, sandbox).pipe(Layer.provideMerge(nodeServices));

const inSandbox = Effect.fn("inSandbox")(function* inSandbox(args: readonly string[]) {
  const { repo, env } = yield* Sandbox;
  return yield* claude(args, { cwd: repo, env });
});

const warningsOf = Effect.fn("warningsOf")(function* warningsOf(ran: Ran) {
  expect(ran.status, ran.output).toBe(PASSED);

  const report = yield* Schema.decodeEffect(Report)(ran.output);
  return pipe(
    [report.manifest, ...report.contents],
    Arr.flatMap(({ warnings }) => warnings),
    Arr.map((warning) => `${warning.path}: ${warning.message}`),
  );
});

const listed = (details: string, kind: string): readonly string[] =>
  pipe(
    Str.split(details, "\n"),
    Arr.findFirst((line) => Str.startsWith(`${kind} (`)(Str.trimStart(line))),
    Option.map((line) => Str.trim(Str.replace(LISTED, "")(line))),
    Option.filter(Str.isNonEmpty),
    Option.map((names) => pipe(Str.split(names, ", "), Arr.sortBy(Order.String))),
    Option.getOrElse((): readonly string[] => []),
  );

const namesIn = Effect.fn("namesIn")(function* namesIn(directory: string) {
  const fs = yield* FileSystem.FileSystem;
  return yield* fs.readDirectory(directory).pipe(Effect.orElseSucceed((): readonly string[] => []));
});

/** @hime5 skills.plugin-manifests-test.start */
const START = 0;

const markdownNames = Effect.fn("markdownNames")(function* markdownNames(directory: string) {
  const names = yield* namesIn(directory);
  return pipe(
    names,
    Arr.filter((name) => Str.endsWith(MD)(name)),
    Arr.map((name) => Str.slice(START, -MD.length)(name)),
  );
});

const skillNames = Effect.fn("skillNames")(function* skillNames(pluginRoot: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const directory = path.join(pluginRoot, "skills");
  const names = yield* namesIn(directory);
  return yield* Effect.filter(names, (name) => fs.exists(path.join(directory, name, SKILL_FILE)), {
    concurrency: "unbounded",
  });
});

const expectedNames = Effect.fn("expectedNames")(function* expectedNames(pluginRoot: string) {
  const path = yield* Path.Path;
  const skills = yield* skillNames(pluginRoot);
  const commands = yield* markdownNames(path.join(pluginRoot, "commands"));
  const agents = yield* markdownNames(path.join(pluginRoot, "agents"));
  return {
    skills: pipe([...skills, ...commands], Arr.sortBy(Order.String)),
    agents: pipe(agents, Arr.sortBy(Order.String)),
  };
});

const detailsOf = Effect.fn("detailsOf")(function* detailsOf(plugin: LocalPlugin) {
  const { marketplace } = yield* Sandbox;
  const id = `${plugin.name}@${marketplace}`;
  const installed = yield* inSandbox(["plugin", "install", id, "--scope", "user"]);

  expect(installed.status, installed.output).toBe(PASSED);

  const details = yield* inSandbox(["plugin", "details", id]);

  expect(details.status, details.output).toBe(PASSED);

  return details.output;
});

const contentsMatch = Effect.fn("contentsMatch")(function* contentsMatch(plugin: LocalPlugin) {
  const { root } = yield* Sandbox;
  const path = yield* Path.Path;
  const details = yield* detailsOf(plugin);
  const expected = yield* expectedNames(path.join(root, plugin.source));

  expect(listed(details, "Skills"), details).toStrictEqual(expected.skills);
  expect(listed(details, "Agents"), details).toStrictEqual(expected.agents);
});

const pluginWarnings = Effect.fn("pluginWarnings")(function* pluginWarnings(plugin: LocalPlugin) {
  const ran = yield* inSandbox(["plugin", "validate", plugin.source, "--json"]);
  const warnings = yield* warningsOf(ran);
  return pipe(
    warnings,
    Arr.filter((warning) => !Str.includes(NO_VERSION)(warning)),
    Arr.map((warning) => `${plugin.name} ${warning}`),
  );
});

layer(SandboxLive, { timeout: "10 minutes" })("plugin manifests", (it) => {
  describe("marketplace", () => {
    it.effect(
      "passes claude plugin validate with no warning but the description msch does not generate and the version plugins leave out",
      () =>
        Effect.gen(function* marketplaceValidates() {
          const ran = yield* inSandbox(["plugin", "validate", ".", "--json"]);
          const warnings = yield* warningsOf(ran);
          const unexpected = pipe(
            warnings,
            Arr.filter(
              (warning) =>
                !Str.startsWith(NO_DESCRIPTION)(warning) && !Str.includes(NO_VERSION)(warning),
            ),
          );

          expect(unexpected, ran.output).toStrictEqual([]);
        }),
    );

    it.effect("validates every local plugin with no warning but the missing version", () =>
      Effect.gen(function* pluginsValidate() {
        const { plugins } = yield* Sandbox;
        const warnings = yield* Effect.all(
          pipe(
            plugins,
            Arr.map((plugin) => pluginWarnings(plugin)),
          ),
          { concurrency: 1 },
        );

        expect(Arr.flatten(warnings)).toStrictEqual([]);
      }),
    );

    it.effect("installs every local plugin and loads each of its skills and agents", () =>
      Effect.gen(function* pluginsInstall() {
        const { plugins } = yield* Sandbox;
        yield* Effect.all(
          pipe(
            plugins,
            Arr.map((plugin) => contentsMatch(plugin)),
          ),
          { concurrency: 1 },
        );
      }),
    );
  });
});
