import { Array as Arr, String as Str, pipe } from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-bash-retention.information-category */
export type InformationCategory = "reference" | "diagnostic" | "result" | "progress" | "unknown";

/** @hime5 cc-jev-pruner.hooks-bash-retention.reference-pattern */
const REFERENCE_PATTERN = new RegExp(
  pipe(
    [
      "^#{1,6} +\\S|^```|^~~~",
      String.raw`^---\r?\n[\w-]+:`,
      String.raw`^\S[^\n]*\n(?:={3,}|-{3,})\s*$`,
      "^Help on (?:class|function|module)",
      String.raw`^\s*\|?\s*(?:Parameters|Returns|Examples)\s*$`,
      String.raw`^\s*(?:export\s+)?(?:async\s+)?(?:function|class|def)\s+\w`,
      String.raw`^\s*(?:export\s+)?(?:const|let|var)\s+\w+\s*[=:]`,
      String.raw`^\s*(?:from\s+[\w.]+\s+import|import\s+.+(?:from\s+|;|$))`,
      String.raw`^\s*#include\s*[<"]`,
      String.raw`^\s*(?:(?:static|inline|const)\s+)*(?:void|int|char|float|double|bool)\s+\w+\s*\(`,
      String.raw`^\s*(?:0x)?[\da-fA-F]{4,}:\s+(?:(?:[\da-fA-F]{2}\s+)+)?[a-zA-Z][\w.]*\s+\S`,
      String.raw`^\s*[\da-fA-F]{4,}\s+<[^>]+>:\s*$`,
    ],
    Arr.join("|"),
  ),
  "mu",
);

/** @hime5 cc-jev-pruner.hooks-bash-retention.diagnostic-pattern */
const DIAGNOSTIC_PATTERN = new RegExp(
  pipe(
    [
      String.raw`\b(ERROR|FATAL|FAILED|FAILURE|PANIC|WARN|WARNING)\b`,
      String.raw`\b(error|warning|failure|exception|panic|traceback|assertion)s?\s*:`,
      String.raw`\berror TS\d+:|^E\s+\S`,
      String.raw`\b(failed|failing|cannot|could not|unable to|denied|refused|timed out)\s+\w`,
      String.raw`\b\w*(Error|Exception)\b\s*[:(]`,
      String.raw`\bTraceback \(most recent call last\)`,
      String.raw`^\s*at\s+\S+\(.*:\d+`,
      String.raw`\b(severity )?vulnerabilit(y|ies)\b`,
      String.raw`\bCrashLoopBackOff\b|\bOOMKilled\b`,
      String.raw`\bHTTP/[0-9.]+ [45]\d\d\b|\bstatus[=: ]\s*[45]\d\d\b`,
    ],
    Arr.join("|"),
  ),
  "mu",
);
/** @hime5 cc-jev-pruner.hooks-bash-retention.result-pattern */
const RESULT_PATTERN =
  /^\s*(?:(?:Test Suites|Tests|Snapshots|Coverage|Results?|Summary|Exit code|Exit status)\s*:|(?:Build|Compilation|Tests?)\s+(?:succeeded|completed|finished|passed|failed)\b|(?:Artifact|Output file|Report|Coverage report)(?: path)?\s*[:=]\s*\S)/imu;
/** @hime5 cc-jev-pruner.hooks-bash-retention.pytest-result-pattern */
const PYTEST_RESULT_PATTERN =
  /^=+ .*\b\d+ (?:passed|failed|skipped|deselected|xfailed|xpassed|errors?|warnings?)\b.*=+\s*$/imu;
/** @hime5 cc-jev-pruner.hooks-bash-retention.test-progress-pattern */
const TEST_PROGRESS_PATTERN = /^\S+::\S+\s+PASSED(?:\s+\[\s*\d+%\])?\s*$/iu;
/** @hime5 cc-jev-pruner.hooks-bash-retention.progress-pattern */
const PROGRESS_PATTERN =
  /^\s*(?:\[[^\]\n]+\]\s*)?(?:INFO\s+)?(?:progress\b|cache(?:d)?\b|download(?:ing)?\b|compil(?:ing|ed)\b)/iu;
/** @hime5 cc-jev-pruner.hooks-bash-retention.max-disposable-keep-probability */
const MAX_DISPOSABLE_KEEP_PROBABILITY = 0.1;

/** @hime5 cc-jev-pruner.hooks-bash-retention.line-prefix */
const LINE_PREFIX = /^(?:[^\n]*?:\d+(?::\d+)?:|\s*\d+\t)\s*/gmu;

export const isProtectedLine = (text: string): boolean =>
  DIAGNOSTIC_PATTERN.test(text) || RESULT_PATTERN.test(text) || PYTEST_RESULT_PATTERN.test(text);

const isProgress = (line: string): boolean =>
  PROGRESS_PATTERN.test(line) || TEST_PROGRESS_PATTERN.test(line);

const allProgress = (text: string): boolean => {
  const lines = pipe(
    Str.split("\n")(text),
    Arr.filter((line) => Str.isNonEmpty(Str.trim(line))),
  );
  return (
    Arr.isReadonlyArrayNonEmpty(lines) &&
    pipe(
      lines,
      Arr.every((line) => isProgress(line)),
    )
  );
};

export const classifyInformation = (text: string): InformationCategory => {
  if (REFERENCE_PATTERN.test(Str.replaceAll(LINE_PREFIX, "")(text))) {
    return "reference";
  }
  if (DIAGNOSTIC_PATTERN.test(text)) {
    return "diagnostic";
  }
  if (RESULT_PATTERN.test(text) || PYTEST_RESULT_PATTERN.test(text)) {
    return "result";
  }
  if (allProgress(text)) {
    return "progress";
  }
  return "unknown";
};

export const keepScore = (score: number, threshold: number): boolean =>
  score >= threshold || score > MAX_DISPOSABLE_KEEP_PROBABILITY;
