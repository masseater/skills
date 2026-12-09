import { definePlugin } from "@r_masseater/agent-effect-plugins";

import { relatedSkillsHook } from "./related-skills/index.ts";

/** @hime5 cogload.plugin.plugin */
export const plugin = definePlugin({
  entry: import.meta.url,
  installDependencies: true,
  hooks: [relatedSkillsHook],
  modules: ["./register.tsx"],
  manifest: {
    types: "./types/index.d.ts",
    author: {
      name: "masseater",
      url: "https://github.com/masseater",
    },
    homepage: "https://github.com/masseater/skills#cogload",
    repository: "https://github.com/masseater/skills",
    license: "AGPL-3.0-only",
    userConfig: {
      cloudflare_account_id: {
        type: "string",
        title: "Cloudflare account ID",
        description:
          "Cloudflare のアカウント ID。報告を短くする判定に Workers AI の Clef Flash を AI Gateway 経由で使う",
        required: false,
      },
      cloudflare_api_token: {
        type: "string",
        title: "Cloudflare API token",
        description: "Workers AI Read と AI Gateway Run の権限を持つ Cloudflare の API トークン",
        sensitive: true,
        required: false,
      },
      cloudflare_ai_gateway: {
        type: "string",
        title: "AI Gateway ID",
        description: "使う AI Gateway の名前",
        default: "default",
        required: false,
      },
    },
  },
});
