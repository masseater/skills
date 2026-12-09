import { Array as Arr, Number as Num, String as Str, pipe } from "effect";

/** @hime5 cc-jev-pruner.jevgrep-eligibility.dependency-directories */
const DEPENDENCY_DIRECTORIES: readonly string[] = [
  "node_modules",
  "vendor",
  "venv",
  ".venv",
  ".tox",
  "__pycache__",
  "dist",
  "build",
  "coverage",
  "target",
  ".next",
  ".nuxt",
  ".turbo",
];

/** @hime5 cc-jev-pruner.jevgrep-eligibility.sensitive-names */
const SENSITIVE_NAMES: readonly string[] = [
  "credentials",
  "credentials.json",
  "secrets.json",
  "secrets.yaml",
  "secrets.yml",
  "id_rsa",
  "id_dsa",
  "id_ecdsa",
  "id_ed25519",
  ".netrc",
  ".npmrc",
  ".pypirc",
];

/** @hime5 cc-jev-pruner.jevgrep-eligibility.sensitive-suffixes */
const SENSITIVE_SUFFIXES: readonly string[] = [".pem", ".key", ".p12", ".pfx"];

/** @hime5 cc-jev-pruner.jevgrep-eligibility.max-file-bytes */
export const MAX_FILE_BYTES = 16_777_216;
/** @hime5 cc-jev-pruner.jevgrep-eligibility.max-ignore-bytes */
export const MAX_IGNORE_BYTES = 1_048_576;

export const isDependencyDirectory = (name: string): boolean =>
  Arr.contains(DEPENDENCY_DIRECTORIES, name);

export const isSensitiveName = (name: string): boolean => {
  const lower = Str.toLowerCase(name);
  return (
    lower === ".env" ||
    Str.startsWith(".env.")(lower) ||
    Arr.contains(SENSITIVE_NAMES, lower) ||
    pipe(
      SENSITIVE_SUFFIXES,
      Arr.some((suffix) => Str.endsWith(suffix)(lower)),
    )
  );
};

export const isHidden = (name: string): boolean => Str.startsWith(".")(name);

/** @hime5 cc-jev-pruner.jevgrep-eligibility.backspace */
const BACKSPACE = 8;
/** @hime5 cc-jev-pruner.jevgrep-eligibility.vertical-tab */
const VERTICAL_TAB = 11;
/** @hime5 cc-jev-pruner.jevgrep-eligibility.shift-out */
const SHIFT_OUT = 14;
/** @hime5 cc-jev-pruner.jevgrep-eligibility.unit-separator */
const UNIT_SEPARATOR = 31;
/** @hime5 cc-jev-pruner.jevgrep-eligibility.delete */
const DELETE = 127;

const isControl = (byte: number): boolean =>
  byte <= BACKSPACE ||
  byte === VERTICAL_TAB ||
  Num.between(byte, { minimum: SHIFT_OUT, maximum: UNIT_SEPARATOR }) ||
  byte === DELETE;
/** @hime5 cc-jev-pruner.jevgrep-eligibility.private-key */
export const PRIVATE_KEY = /-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----/u;

export const looksBinary = (bytes: Uint8Array): boolean => {
  for (const byte of bytes) {
    if (isControl(byte)) {
      return true;
    }
  }
  return false;
};
