import { execSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";

type Options = Record<string, unknown>;
interface Polled { status: number; json: () => Promise<{ token?: string }> }
interface Fetch {
  (path: string, options: Options): Promise<Polled>;
  json: (path: string, options: Options) => Promise<Record<string, unknown>>;
}
interface Failure { statusCode?: number; body?: { authUrl?: string; doneUrl?: string } }

const USAGE = `usage: npm-web.ts <command>
  login
  claim <package-dir>...
  trust <repository> <workflow-file> <environment> <package-name>...
  deprecate <message> <package-name[@version,version]>...
env NPM_WEB_DIR holds the session token (default: $TMPDIR/npm-web)`;

const REGISTRY = process.env["NPM_WEB_REGISTRY"] ?? "https://registry.npmjs.org/";
const APPROVAL_SECONDS = 300;
const PACE_MILLISECONDS = 1500;
const dir = process.env["NPM_WEB_DIR"] ?? join(process.env["TMPDIR"] ?? "/tmp", "npm-web");
const npmrc = join(dir, "npmrc");
const npmRequire = createRequire(
  join(execSync("npm root -g").toString().trim(), "npm", "package.json"),
);
const npmFetch = npmRequire("npm-registry-fetch") as Fetch;

const say = (kind: string, text: string): void =>{ 
  console.log(`${new Date().toISOString()} ${kind} ${text}`); };
const escaped = (name: string): string => name.replace("/", "%2f");

const optionsFor = (npmCommand: string): Options => {
  const token = /_authToken=(.+)/.exec(readFileSync(npmrc, "utf8"))?.[1]?.trim();
  return { registry: REGISTRY, forceAuth: { token }, authType: "web", npmCommand, maxSockets: 1 };
};

type Outcome<T> = { value: T } | { error: Failure };
interface Job<T> { label: string; run: (code: string | undefined) => Promise<T> }
interface Pending<T> { job: Job<T>; index: number; authUrl: string; doneUrl: string }

const attempt = async <T>(
  job: Job<T>,
  code: string | undefined,
  retries = 2,
): Promise<Outcome<T>> => {
  const outcome: Outcome<T> = await job.run(code).then(
    (value) => ({ value }),
    (error: Failure) => ({ error }),
  );
  if ("value" in outcome || outcome.error.statusCode !== 429 || retries === 0) {return outcome;}
  await wait(PACE_MILLISECONDS);
  return attempt(job, undefined, retries - 1);
};

const poll = async (
  doneUrl: string,
  options: Options,
): Promise<{ status: number; token?: string }> => {
  const polled = await npmFetch(doneUrl, { ...options, cache: false }).catch(
    (error: Failure): Polled => ({ status: error.statusCode ?? 0, json: async () => ({}) }),
  );
  return polled.status === 200
    ? { status: 200, token: (await polled.json()).token }
    : { status: polled.status };
};

const approved = async (url: string, doneUrl: string, options: Options): Promise<string> => {
  say("APPROVAL", url);
  for (let waited = 0; waited < APPROVAL_SECONDS; waited += 1) {
    const { token } = await poll(doneUrl, options);
    if (token !== undefined) {return token;}
    await wait(1000);
  }
  throw new Error(`the link was not approved within ${String(APPROVAL_SECONDS)} seconds: ${url}`);
};

const writeAll = async <T>(options: Options, jobs: Job<T>[]): Promise<T[]> => {
  const results = new Map<number, T>();
  const unfinished: string[] = [];
  const pending: Pending<T>[] = [];
  for (const [index, job] of jobs.entries()) {
    const outcome = await attempt(job, undefined);
    if ("value" in outcome) {
      results.set(index, outcome.value);
      say("DONE", job.label);
      continue;
    }
    const { authUrl, doneUrl } = outcome.error.body ?? {};
    if (authUrl === undefined || doneUrl === undefined) {throw outcome.error;}
    pending.push({ job, index, authUrl, doneUrl });
    await wait(PACE_MILLISECONDS);
  }
  for (const { job, authUrl } of pending) {say("APPROVAL", `${authUrl} ${job.label}`);}
  if (pending.length > 0) {say("APPROVALS", String(pending.length));}
  const deadline = Date.now() + APPROVAL_SECONDS * 1000;
  const open = new Set(pending);
  const close = (item: Pending<T>, outcome: Outcome<T>, note = ""): void => {
    open.delete(item);
    if ("value" in outcome) {
      results.set(item.index, outcome.value);
      say("DONE", `${item.job.label}${note}`);
    } else {
      say("FAILED", `${item.job.label} ${String(outcome.error.statusCode)}`);
      unfinished.push(item.job.label);
    }
  };
  while (open.size > 0 && Date.now() < deadline) {
    for (const item of [...open]) {
      if (!open.has(item)) {continue;}
      const { status, token } = await poll(item.doneUrl, options);
      if (status === 404) {
        open.delete(item);
        say("EXPIRED", item.job.label);
        unfinished.push(item.job.label);
      }
      if (token === undefined) {continue;}
      await wait(PACE_MILLISECONDS);
      const outcome = await attempt(item.job, token);
      close(item, outcome);
      if (!("value" in outcome)) {continue;}
      for (const other of [...open]) {
        const reused = await attempt(other.job, undefined, 0);
        if ("value" in reused) {close(other, reused, " (no approval needed)");}
      }
    }
    await wait(1000);
  }
  for (const { job } of open) {
    say("EXPIRED", job.label);
    unfinished.push(job.label);
  }
  if (unfinished.length > 0) {throw new Error(`not completed: ${unfinished.join(", ")}`);}
  return jobs.map((_, index) => results.get(index) as T);
};

const write = async <T>(options: Options, label: string, run: Job<T>["run"]): Promise<T> => {
  const [value] = await writeAll(options, [{ label, run }]);
  return value as T;
};

const send = (path: string, options: Options) => (code: string | undefined) =>
  npmFetch(path, { ...options, ...(code === undefined ? {} : { otp: code }) });

const login = async (): Promise<void> => {
  const options = { registry: REGISTRY, authType: "web", npmCommand: "login", maxSockets: 1 };
  const { loginUrl, doneUrl } = (await npmFetch.json("/-/v1/login", {
    ...options,
    method: "POST",
    body: {},
  })) as {
    loginUrl: string;
    doneUrl: string;
  };
  const token = await approved(loginUrl, doneUrl, options);
  writeFileSync(npmrc, `//registry.npmjs.org/:_authToken=${token}\n`, { mode: 0o600 });
  say("LOGGED_IN", npmrc);
};

const visible = async (name: string): Promise<void> => {
  for (;;) {
    const found = await npmFetch
      .json(`/${escaped(name)}`, { registry: REGISTRY, preferOnline: true })
      .then(
        () => true,
        () => false,
      );
    if (found) {return;}
    await wait(10_000);
  }
};

const prepareClaim = async (packageDir: string): Promise<Job<unknown> & { name: string }> => {
  const source = JSON.parse(readFileSync(join(packageDir, "package.json"), "utf8")) as Record<
    string,
    unknown
  >;
  const name = source["name"] as string;
  const manifest = {
    name,
    version: "0.0.0",
    description: "Reserves the name until the first release from CI.",
    license: source["license"],
    repository: source["repository"],
    homepage: source["homepage"],
    bugs: source["bugs"],
  };
  const placeholder = join(dir, "placeholders", escaped(name));
  mkdirSync(placeholder, { recursive: true });
  writeFileSync(join(placeholder, "package.json"), JSON.stringify(manifest, null, 2));
  writeFileSync(
    join(placeholder, "README.md"),
    `# ${name}\n\nThis version only reserves the name. Releases come from CI.\n`,
  );
  const { publish } = npmRequire("libnpmpublish") as {
    publish: (manifest: unknown, tarball: Buffer, options: Options) => Promise<unknown>;
  };
  const pacote = npmRequire("pacote") as {
    tarball: (spec: string, options: Options) => Promise<Buffer>;
  };
  const tarball = await pacote.tarball(`file:${placeholder}`, {
    Arborist: npmRequire("@npmcli/arborist"),
  });
  const options = { ...optionsFor("publish"), access: "public", provenance: false };
  return {
    name,
    label: `claim ${name}`,
    run: (code) =>
      publish(manifest, tarball, { ...options, ...(code === undefined ? {} : { otp: code }) }),
  };
};

const claim = async (packageDirs: string[]): Promise<void> => {
  const jobs: (Job<unknown> & { name: string })[] = [];
  for (const packageDir of packageDirs) {jobs.push(await prepareClaim(packageDir));}
  await writeAll(optionsFor("publish"), jobs);
  for (const { name } of jobs) {
    await visible(name);
    say("VISIBLE", name);
  }
};

const trust = async (
  repository: string,
  file: string,
  environment: string,
  name: string,
): Promise<void> => {
  const path = `/-/package/${escaped(name)}/trust`;
  const options = optionsFor("trust");
  const listed = await write(
    options,
    `list trust ${name}`,
    send(path, { ...options, method: "GET" }),
  ).then((response) => response.json());
  const current = listed as unknown as { id: string }[] | { configs?: { id: string }[] };
  const configs = Array.isArray(current) ? current : (current.configs ?? []);
  for (const { id } of configs) {
    await wait(PACE_MILLISECONDS);
    await write(
      options,
      `untrust ${name} ${id}`,
      send(`${path}/${id}`, { ...options, method: "DELETE", ignoreBody: true }),
    );
    say("UNTRUSTED", `${name} ${id}`);
  }
  await wait(PACE_MILLISECONDS);
  const body = [
    {
      type: "github",
      claims: { repository, workflow_ref: { file }, environment },
      permissions: ["createPackage"],
    },
  ];
  await write(
    options,
    `trust ${name}`,
    send(path, { ...options, method: "POST", body, ignoreBody: true }),
  );
  say("TRUSTED", `${name} ${repository} ${file} ${environment}`);
};

const prepareDeprecate = async (message: string, target: string): Promise<Job<unknown>> => {
  const at = target.lastIndexOf("@");
  const name = at > 0 ? target.slice(0, at) : target;
  const only = at > 0 ? target.slice(at + 1).split(",") : undefined;
  const uri = `/${escaped(name)}`;
  const options = optionsFor("deprecate");
  const packument = (await npmFetch.json(uri, { ...options, query: { write: true } })) as {
    versions: Record<string, { deprecated?: string }>;
  };
  for (const version of only ?? Object.keys(packument.versions)) {
    const entry = packument.versions[version];
    if (entry === undefined) {say("MISSING", `${name}@${version}`);}
    else {entry.deprecated = message;}
  }
  return {
    label: `deprecate ${target}`,
    run: send(uri, { ...options, method: "PUT", body: packument, ignoreBody: true }),
  };
};

const deprecate = async (message: string, targets: string[]): Promise<void> => {
  const jobs: Job<unknown>[] = [];
  for (const target of targets) {jobs.push(await prepareDeprecate(message, target));}
  await writeAll(optionsFor("deprecate"), jobs);
};

const [command, ...rest] = process.argv.slice(2);
mkdirSync(dir, { recursive: true });
if (command === "login") {
  await login();
} else if (command !== "claim" && command !== "trust" && command !== "deprecate") {
  console.error(USAGE);
  process.exit(2);
} else if (!existsSync(npmrc)) {
  throw new Error(`no session token at ${npmrc}; run login first`);
} else if (command === "claim" && rest.length > 0) {
  await claim(rest);
} else if (command === "trust" && rest.length > 3) {
  const [repository = "", file = "", environment = "", ...names] = rest;
  for (const name of names) {await trust(repository, file, environment, name);}
} else if (command === "deprecate" && rest.length > 1) {
  const [message = "", ...targets] = rest;
  await deprecate(message, targets);
} else {
  console.error(USAGE);
  process.exit(2);
}
say("FINISHED", command ?? "");
