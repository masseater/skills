# kogane

A Claude Code plugin that tells the agent which workspaces and installed dependencies of the current pnpm monorepo may already do what a prompt asks for.

On each prompt, it adds the workspaces and the direct dependencies, read from `node_modules`, whose `description` is close to the prompt to the context:

```text
kogane: these existing workspaces and installed dependencies may already do what this prompt needs. Read their AGENTS.md, README or bundled skills before building something new or saying it does not exist.
- protocol-codegen (workspace, <repository>/tools/protocol-codegen): Generates the C# types of sts2 from Effect Schema types.
- @r_masseater/workers-otel (dependency, <repository>/node_modules/@r_masseater/workers-otel): OpenTelemetry for Cloudflare Workers and their tests: Effect, TanStack Start and Elysia spans in Workers traces, a Vitest plugin that receives and asserts OTLP, Vitest spans sent over OTLP, security headers for sites, and naming checks for Alchemy stacks.
```

Nothing leaves the machine. The prompt and the descriptions are embedded with [EmbeddingGemma 2](https://huggingface.co/onnx-community/embeddinggemma-2-ONNX) (q4, pinned revision) on the CPU.

## Install

```sh
claude plugin marketplace add masseater/skills
claude plugin install kogane@masseater
```

## License

MIT

## スキル

<!-- skills:generated -->

| 呼び出し                     | 使う場面                                                                                                                                                                                                                                                      | 本体のスキル |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| `/kogane:suggest-workspaces` | Use when the kogane Claude Code plugin adds a "kogane:" list of existing workspaces and installed dependencies to a prompt, when installing or troubleshooting that plugin, or when writing the package.json description that kogane matches prompts against. |              |

<!-- /skills:generated -->
