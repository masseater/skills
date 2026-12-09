import { noul } from "@typesafe-ai/sdk";
import { Option } from "effect";

import { aiJapanese } from "./japanese.ts";
import { checkOf } from "./jev.ts";
import type { Checks } from "./jev.ts";

export const proseChecks: Checks = {
  aiJapanese,
  missingPath: checkOf(
    noul(
      "`document` mentions something that looks like a file or directory path in this repository (relative to the repository root or to the document) that is not in `repository_files`. `repository_files` lists every existing file and directory (ending in /) whose path or file name appears in the document, relative to the repository root, followed in parentheses by the path relative to the document when the document writes it that way; a path that matches none of them does not exist. URLs, package names, commands, absolute or home-directory paths, obvious placeholders in examples, and paths the document explicitly says belong to another named repository do not count.",
    ),
    "ファイルパスのように書かれているのに、そのファイルがリポジトリにありません。正しいパスに直すか、別のリポジトリのものならどのリポジトリかを書いてください。",
  ),
  missingSkill: checkOf(
    noul(
      "Does `document` refer to a skill by name (such as 「<name> スキル」, `<name>` skill, or `/<name>`) that is not in `available_skills`? Skills the document explicitly says belong to another named repository do not count.",
    ),
    "存在しないスキルを参照しています。参照が切れないよう、実在するスキルを指すか、どこのスキルかを書いてください。",
  ),
  skillPath: checkOf(
    noul(
      "Does `document` tell the reader to follow or read another skill by pointing to that skill's SKILL.md or skill directory by path (for example `.claude/skills/<name>` or `skills/<name>/SKILL.md`) where naming the skill (「<name> スキル」) would do? Paths to scripts, checkers, or data files that a command runs or reads do not count.",
    ),
    "スキルをファイルパスで指しています。置き場所が変わっても参照が切れないよう、スキル名で指してください。",
  ),
  restates: checkOf(
    noul(
      "Does `document` only restate or paraphrase what other documentation (`other_documents`, official docs, or elsewhere in the same document) already says?",
    ),
    "ほかのドキュメントの言い換えになっている箇所があります。書かずに参照先を示してください。",
  ),
};

export const skillChecks: Checks = {
  frontmatter: {
    ...checkOf(
      noul(
        "Does the skill in `document` lack a YAML frontmatter block at the very top (between --- lines) that has both a non-empty `name` and a non-empty `description` saying when to use the skill?",
      ),
      "スキルがいつ使われるかを判断できるよう、frontmatter に名前と使う場面を書いてください。",
    ),
    wholeFile: true,
  },
  reasons: checkOf(
    noul(
      "Does the skill in `document` explain why a rule exists (background, motivation, rationale) where the rule would be clear without the explanation, instead of only telling the reader what to do?",
    ),
    "ルールの理由や背景の説明が長いです。何をすればいいかがすぐ分かるように、短く自然な日本語に書き直してください。",
  ),
  filler: checkOf(
    noul(
      "Does the skill in `document` contain prose that would not change any decision the reader makes, such as introductions, summaries, restatements of the same rule, or generic advice any competent engineer already follows? Concrete references such as library names, file paths, function names, and commands do not count.",
    ),
    "読んでもやることが変わらない文（前置き、まとめ、同じことの繰り返し、当たり前の一般論）があります。何をすればいいかが伝わる自然な日本語に書き直してください。ライブラリ名やパス、関数名などの具体的な情報は残してください。",
  ),
  details: checkOf(
    noul(
      "Does the skill in `document` carry details beyond the principles and the steps to follow, such as lists of libraries or options, file paths, function names, config values, lookup tables, or long examples, instead of moving them to files under `references/` in the skill's directory and pointing to those files? The steps themselves, and the command a step runs, do not count.",
    ),
    "細かい内容が SKILL.md にあります。考え方と手順がすぐ読み取れるよう、細かい内容は references/ に分けて、そこを指してください。",
  ),
};

export const docChecks: Checks = {
  derivable: checkOf(
    noul(
      "Does `document` describe things a reader could learn by reading the code or config, such as the directory or file layout, what each file or function does, function signatures, types, config values, dependency lists, or the list of scripts in package.json? Instructions for users of the project (how to install, how to configure, what it does for them), decisions and conventions that the code cannot show, and pointers to files by path do not count.",
    ),
    "コードや設定を見れば分かること（ファイルの構成、各ファイルや関数が何をするか、型、設定値、依存やスクリプトの一覧など）が書かれています。コードと食い違って古くならないよう、コードを見ても分からないこと（なぜそうしたのか、どう使うのか、守る決まり）を書く形に直し、細かいことは該当する場所を指してください。",
  ),
  enumerates: checkOf(
    noul(
      "Does `document` contain a hardcoded list of three or more files, directories, scripts, commands, dependencies, or options that already exist in the repository and could be found there? Such hardcoded lists do not scale: they fall behind as the repository grows. Install steps and a single example do not count.",
    ),
    "見れば分かるものを列挙しています。ハードコードした一覧は、ものが増えると追いつかなくなります。一例だけにするか、参照先を示してください。",
  ),
};

/** @hime5 cc-jev-teacher.hooks-lib-document-checks.skill */
export const SKILL = "SKILL.md";
/** @hime5 cc-jev-teacher.hooks-lib-document-checks.docs */
const DOCS = new Set(["README.md", "AGENTS.md", "CLAUDE.md"]);

export const checksFor = (name: string): Checks => {
  const skill = Option.match(
    Option.liftPredicate(name, (file) => file === SKILL),
    {
      onNone: () => ({}),
      onSome: () => skillChecks,
    },
  );
  const doc = Option.match(
    Option.liftPredicate(name, (file) => DOCS.has(file)),
    {
      onNone: () => ({}),
      onSome: () => docChecks,
    },
  );
  return { ...proseChecks, ...skill, ...doc };
};
