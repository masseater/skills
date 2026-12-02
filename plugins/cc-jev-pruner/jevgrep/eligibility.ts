import { Array as Arr, String as Str, pipe } from "effect";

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

const SENSITIVE_SUFFIXES: readonly string[] = [".pem", ".key", ".p12", ".pfx"];

export const MAX_FILE_BYTES = 16_777_216;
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

const BACKSPACE = 8;
const VERTICAL_TAB = 11;
const SHIFT_OUT = 14;
const UNIT_SEPARATOR = 31;
const DELETE = 127;

const isControl = (byte: number): boolean =>
  byte <= BACKSPACE ||
  byte === VERTICAL_TAB ||
  (byte >= SHIFT_OUT && byte <= UNIT_SEPARATOR) ||
  byte === DELETE;
const PRIVATE_KEY = /-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----/u;

export const looksBinary = (bytes: Uint8Array): boolean => {
  for (const byte of bytes) {
    if (isControl(byte)) {
      return true;
    }
  }
  return false;
};

export const holdsPrivateKey = (source: string): boolean => PRIVATE_KEY.test(source);
