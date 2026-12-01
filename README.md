# skills

masseater のリポジトリで使うエージェント向けプラグインを配布する、Claude Code のプラグインマーケットプレイスである。
各プラグインの説明は [plugins](plugins) 配下の README.md に書いてある。

## Claude Code にインストール

```sh
/plugin marketplace add masseater/skills
/plugin install <プラグイン名>@masseater
```

### チームで使う

`.claude/settings.json`

```json
{
  "extraKnownMarketplaces": {
    "masseater": {
      "source": { "source": "github", "repo": "masseater/skills" }
    }
  },
  "enabledPlugins": {
    "<プラグイン名>@masseater": true
  }
}
```

## skills CLI でインストール

プラグインに対応していないエージェントには、skills CLI でスキルを入れられる。

```sh
npx skills add masseater/skills
```
