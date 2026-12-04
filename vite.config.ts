import { repositoryConfig } from "@r_masseater/msch/config";
import { decisionRules, tracedRules } from "@r_masseater/msch/lint";
import { workspaceSettings } from "@r_masseater/msch/workspace-settings";
import { defineConfig } from "vite-plus";

const workspace = await workspaceSettings({
  root: import.meta.dirname,
  ruleSets: { decision: decisionRules, traced: tracedRules },
  dependencySets: {},
});

export default defineConfig({
  ...repositoryConfig({
    workspace,
    commit: { subjectScripts: ["Hiragana", "Katakana", "Han"] },
    usage: { endpoint: "https://telemetry.masseater.dev" },
    markdown: { docs: { skills: { usecases: ["ユースケース"] } } },
    textlint: { properNouns: ["個人情報保護法", "電気通信事業法"] },
  }),
});
