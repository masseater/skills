import type { PluginState } from "claude-code";

export type Report = PluginState["cogload"]["report"];

export const EMPTY_REPORT: Report = { ask: [], full: "", dropped: 0 };
