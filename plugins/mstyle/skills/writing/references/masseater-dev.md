---
description: masseater.dev に記事を置くときの置き場所と書式を確かめるときに読む。
---

# masseater.dev での置き場所と書式

[`apps/portfolio/AGENTS.md`](github:masseater/masseater.dev/apps/portfolio/AGENTS.md) の「記事」節も読むこと。

| 対象                                                      | 置き場所                                                                                 | 文体・検査                        |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------------- | --------------------------------- |
| AI が書いた調査メモ・ポエム・論説・技術記事・教えてClaude | `apps/portfolio/content/slogs/`（サイト上は Slog、「AI（Claude）が書いた文章」帯が付く） | `.textlintrc` 対象・「である」調  |
| masseater 本人が書いた文章                                | `apps/portfolio/content/blogs/`（AI が書いた文章は置かない）                             | `.textlintrc` 対象・「である」調  |
| scrap                                                     | `apps/portfolio/content/scraps/`                                                         | `.textlintrc` 対象                |
| Zenn に出す技術記事                                       | `apps/zenn-articles/articles/`                                                           | textlint 対象外・「です・ます」調 |

frontmatter の項目は `apps/portfolio/src/entities/entry/model/entry.ts` の `Frontmatter` に従う。
