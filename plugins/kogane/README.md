# kogane

A Claude Code plugin that tells the agent which workspaces of the current pnpm monorepo may already do what a prompt asks for.

On each prompt, it adds the workspaces whose `description` is close to the prompt to the context:

```text
kogane: these existing workspaces may already do what this prompt needs. Read their AGENTS.md or README before building something new or saying it does not exist.
- @masseater.dev/effect2rs (<repository>/libs/effect2rs): Generates serde Rust types from Effect Schema by walking SchemaRepresentation.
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

| 呼び出し                     | 使う場面                                                                                                                                                                                                                           | 本体のスキル |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| `/kogane:suggest-workspaces` | Use when the kogane Claude Code plugin adds a "kogane:" list of existing workspaces to a prompt, when installing or troubleshooting that plugin, or when writing the package.json description that kogane matches prompts against. |              |

<!-- /skills:generated -->
