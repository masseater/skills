import { Option } from "effect";

export const STYLE_SKILL = "mstyle";

export const CHECK_REASON = `終える前に、この作業の差分を \`${STYLE_SKILL}\` と照らし合わせること。\`${STYLE_SKILL}\` のスキルを読み、差分が規約に反していないか確かめる。反していれば直してから終える。すでに照らし合わせて反していなければ、そのまま終える。`;

export interface StopInput {
  readonly stopHookActive: boolean;
  readonly masseaterRepository: boolean;
  readonly hasChanges: boolean;
}

export interface StopBlock {
  readonly decision: "block";
  readonly reason: string;
}

const BLOCK: StopBlock = { decision: "block", reason: CHECK_REASON };

export const styleCheckBlock = (input: StopInput): Option.Option<StopBlock> =>
  Option.liftPredicate(
    BLOCK,
    () => !input.stopHookActive && input.masseaterRepository && input.hasChanges,
  );
