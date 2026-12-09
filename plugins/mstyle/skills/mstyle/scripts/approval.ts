import { Effect, Option, Schema, pipe } from "effect";

import { npmCall, npmFailure, say } from "./npm-registry.ts";
import type { NpmFailed, Options, Session } from "./npm-registry.ts";

/** @hime5 mstyle.mstyle.approval.job */
export interface Job {
  readonly label: string;
  readonly run: (code: Option.Option<string>) => Effect.Effect<unknown, NpmFailed>;
}

/** @hime5 mstyle.mstyle.approval.approval */
export interface Approval {
  readonly url: string;
  readonly doneUrl: string;
}

/** @hime5 mstyle.mstyle.approval.polled */
export interface Polled {
  readonly status: number;
  readonly token: Option.Option<string>;
}

/** @hime5 mstyle.mstyle.approval.ok */
const OK = 200;
/** @hime5 mstyle.mstyle.approval.too-many */
const TOO_MANY = 429;
/** @hime5 mstyle.mstyle.approval.retries */
export const RETRIES = 2;
/** @hime5 mstyle.mstyle.approval.no-retry */
export const NO_RETRY = 0;
/** @hime5 mstyle.mstyle.approval.one */
const ONE = 1;
/** @hime5 mstyle.mstyle.approval.approval-seconds */
export const APPROVAL_SECONDS = 300;
/** @hime5 mstyle.mstyle.approval.pace-duration */
const PACE = "1500 millis";
/** @hime5 mstyle.mstyle.approval.tick */
export const TICK = "1 second";
/** @hime5 mstyle.mstyle.approval.token-shape */
const TokenShape = Schema.Struct({ token: Schema.String });

/** @hime5 mstyle.mstyle.approval.pace */
export const pace = Effect.sleep(PACE);

export const attempt = (
  job: Job,
  code: Option.Option<string>,
  retries: number,
): Effect.Effect<unknown, NpmFailed> =>
  job.run(code).pipe(
    Effect.catchIf(
      (failure) => failure.status === TOO_MANY && retries > NO_RETRY,
      () =>
        Effect.andThen(
          pace,
          Effect.suspend(() => attempt(job, Option.none(), retries - ONE)),
        ),
    ),
  );

export const poll = (session: Session, options: Options, doneUrl: string): Effect.Effect<Polled> =>
  npmCall(() => session.fetch(doneUrl, { ...options, cache: false })).pipe(
    Effect.flatMap((response) => {
      if (response.status !== OK) {
        return Effect.succeed({ status: response.status, token: Option.none<string>() });
      }
      return npmCall(() => response.json()).pipe(
        Effect.map((body) => ({
          status: OK,
          token: pipe(
            Schema.decodeUnknownOption(TokenShape)(body),
            Option.map((shape) => shape.token),
          ),
        })),
      );
    }),
    Effect.catchTag("NpmFailed", (failure) =>
      Effect.succeed({ status: failure.status, token: Option.none<string>() }),
    ),
  );

/** @hime5 mstyle.mstyle.approval.polling */
interface Polling {
  readonly session: Session;
  readonly options: Options;
  readonly approval: Approval;
}

const tokenWithin = (polling: Polling, seconds: number): Effect.Effect<string, NpmFailed> =>
  poll(polling.session, polling.options, polling.approval.doneUrl).pipe(
    Effect.flatMap((polled) =>
      Option.match(polled.token, {
        onSome: Effect.succeed,
        onNone: () => {
          if (seconds <= NO_RETRY) {
            return Effect.fail(
              npmFailure(
                `the link was not approved within ${String(APPROVAL_SECONDS)} seconds: ${polling.approval.url}`,
              ),
            );
          }
          return Effect.andThen(
            Effect.sleep(TICK),
            Effect.suspend(() => tokenWithin(polling, seconds - ONE)),
          );
        },
      }),
    ),
  );

export const approved = Effect.fn("approved")(function* approved(
  session: Session,
  options: Options,
  approval: Approval,
) {
  yield* say("APPROVAL", approval.url);
  return yield* tokenWithin({ session, options, approval }, APPROVAL_SECONDS);
});
