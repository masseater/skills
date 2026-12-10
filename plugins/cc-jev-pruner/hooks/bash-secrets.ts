import { Predicate, String as Str } from "./vendor/effect.js";
import { basename } from "./vendor/pathe.js";
import { parse } from "./vendor/shell-quote.js";

/** @hime5 cc-jev-pruner.hooks-bash-secrets.env-programs */
const ENV_PROGRAMS: ReadonlySet<string> = new Set(["printenv", "env"]);
/** @hime5 cc-jev-pruner.hooks-bash-secrets.separators */
const SEPARATORS: ReadonlySet<string> = new Set([";", "&&", "||", "|", "&", "|&", "(", ")", ";;"]);
/** @hime5 cc-jev-pruner.hooks-bash-secrets.secret-command-keywords */
const SECRET_COMMAND_KEYWORDS =
  /\.env\b|\b(?:secret|secrets|credential|credentials|password|token|keychain|netrc|id_rsa|private[_-]?key)\b/iu;
/** @hime5 cc-jev-pruner.hooks-bash-secrets.secret-output */
const SECRET_OUTPUT =
  /-----BEGIN [A-Z ]*PRIVATE KEY-----|\b(?:aws_secret_access_key|api[_-]?key|access[_-]?token|client[_-]?secret|password)\s*[=:]\s*\S|:\/\/[^\s:@/]+:[^\s:@/]+@/iu;

const runsEnvCommand = (command: string): boolean => {
  const entries = parse(command, (key) => `$${key}`);
  let atStart = true;
  for (const entry of entries) {
    if (Predicate.isString(entry)) {
      if (atStart) {
        if (!Str.includes("=")(entry)) {
          if (ENV_PROGRAMS.has(basename(entry))) {
            return true;
          }
          atStart = false;
        }
      }
    } else if ("op" in entry && SEPARATORS.has(entry.op)) {
      atStart = true;
    }
  }
  return false;
};

export const looksSecret = (command: string, output: string): boolean =>
  runsEnvCommand(command) || SECRET_COMMAND_KEYWORDS.test(command) || SECRET_OUTPUT.test(output);
