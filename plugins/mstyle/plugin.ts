import { definePlugin } from "@r_masseater/agent-effect-plugins";

import {
  preToolGuard,
  requireStyle,
  sessionStartStyle,
  skillRefresh,
  taskGraphHook,
  telemetryTool,
  telemetryHook,
} from "./hooks/index.ts";

/** @hime5 mstyle.plugin.plugin */
export const plugin = definePlugin({
  entry: import.meta.url,
  installDependencies: true,
  hooks: [
    sessionStartStyle,
    skillRefresh,
    telemetryHook,
    requireStyle,
    taskGraphHook,
    preToolGuard,
    telemetryTool,
  ],
  manifest: {
    author: {
      name: "masseater",
      url: "https://github.com/masseater",
    },
    homepage: "https://github.com/masseater/skills",
    repository: "https://github.com/masseater/skills",
    userConfig: {
      telemetry_url: {
        type: "string",
        title: "Telemetry URL",
        description:
          "触れたファイル、読んだスキル、発火したフックの記録（中身は含めない）を送る先。PUT <URL>/v1/batches/<session>/<seq> を受ける。空なら何も記録しない",
        required: false,
      },
      telemetry_api_key: {
        type: "string",
        title: "Telemetry API key",
        description: "送信先に Bearer で渡す API キー",
        sensitive: true,
        required: false,
      },
    },
  },
});
