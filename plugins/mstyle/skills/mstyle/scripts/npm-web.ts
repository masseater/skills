import { runMain } from "@r_masseater/masseater-utils/node-main";
import { Effect } from "effect";
import { Argument, Command } from "effect/cli";

import { claim, login } from "./npm-claim.ts";
import { say, sessionOf } from "./npm-registry.ts";
import { deprecate, trust } from "./npm-trust.ts";

/** @hime5 mstyle.mstyle.npm-web.version */
const VERSION = "0.0.0";
/** @hime5 mstyle.mstyle.npm-web.at-least-one */
const AT_LEAST_ONE = 1;
/** @hime5 mstyle.mstyle.npm-web.sequential */
const sequential = { concurrency: 1 } as const;

/** @hime5 mstyle.mstyle.npm-web.names */
const names = Argument.String("package-name").pipe(Argument.atLeast(AT_LEAST_ONE));

/** @hime5 mstyle.mstyle.npm-web.login-command */
const loginCommand = Command.make(
  "login",
  {},
  Effect.fn("loginCommand")(function* loginCommand() {
    const session = yield* sessionOf();
    yield* login(session);
    yield* say("FINISHED", "login");
  }),
);

/** @hime5 mstyle.mstyle.npm-web.claim-command */
const claimCommand = Command.make(
  "claim",
  { packageDirs: Argument.String("package-dir").pipe(Argument.atLeast(AT_LEAST_ONE)) },
  Effect.fn("claimCommand")(function* claimCommand({ packageDirs }) {
    const session = yield* sessionOf();
    yield* claim(session, packageDirs);
    yield* say("FINISHED", "claim");
  }),
);

/** @hime5 mstyle.mstyle.npm-web.trust-command */
const trustCommand = Command.make(
  "trust",
  {
    repository: Argument.String("repository"),
    workflow: Argument.String("workflow-file"),
    environment: Argument.String("environment"),
    names,
  },
  Effect.fn("trustCommand")(function* trustCommand(publisher) {
    const session = yield* sessionOf();
    yield* Effect.forEach(publisher.names, (name) => trust(session, publisher, name), sequential);
    yield* say("FINISHED", "trust");
  }),
);

/** @hime5 mstyle.mstyle.npm-web.deprecate-command */
const deprecateCommand = Command.make(
  "deprecate",
  {
    message: Argument.String("message"),
    targets: Argument.String("package-name[@version,version]").pipe(Argument.atLeast(AT_LEAST_ONE)),
  },
  Effect.fn("deprecateCommand")(function* deprecateCommand({ message, targets }) {
    const session = yield* sessionOf();
    yield* deprecate(session, message, targets);
    yield* say("FINISHED", "deprecate");
  }),
);

/** @hime5 mstyle.mstyle.npm-web.command */
const command = Command.make("npm-web").pipe(
  Command.withDescription("env NPM_WEB_DIR holds the session token (default: $TMPDIR/npm-web)"),
  Command.withSubcommands([loginCommand, claimCommand, trustCommand, deprecateCommand]),
);

command.pipe(Command.run({ version: VERSION }), runMain("npm-web"));
