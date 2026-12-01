import { badgeOf } from "@masseater.dev/ui/badge";
import { Button } from "@masseater.dev/ui/button";
import { Heading } from "@masseater.dev/ui/heading";
import { PageFooter } from "@masseater.dev/ui/page-footer";
import { PageHeader } from "@masseater.dev/ui/page-header";
import { PortfolioHeader, SiteStage } from "@masseater.dev/ui";
import { ScrollChipRow } from "@masseater.dev/ui/scroll-chip-row";
import { INPUT_CLASS } from "@masseater.dev/ui/input-class";
import { NATIVE_SELECT_CLASS } from "@masseater.dev/ui/native-select-class";
import { ColumnHeadings, Table, TableBody, TableCell, TableRow } from "@masseater.dev/ui/table";
import { Titled } from "@masseater.dev/ui/titled";
import { StrictMode } from "react";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";

import { ApiKeyInput } from "@web-ui/shared/ui/api-key-input.tsx";
import { Input } from "@web-ui/shared/ui/input.tsx";

const Badge = badgeOf({
  base: "inline-flex w-fit shrink-0 items-center rounded-full border border-transparent px-2 py-0.5 text-xs font-bold whitespace-nowrap",
  variants: {
    default: "bg-primary text-primary-foreground",
    secondary: "bg-secondary text-secondary-foreground",
    outline: "border-border text-foreground",
  },
  fallback: "default",
});

const TAGS = [
  "自己紹介",
  "デザイン",
  "部品",
  "OSS",
  "セキュリティ",
  "AIエージェント",
  "Claude",
  "MCP",
  "ガバメントAI",
  "国産LLM",
  "AI",
  "ベンチマーク",
  "クラウド",
  "行政",
];

const CHIP =
  "border-border hover:bg-muted aria-[current=true]:bg-primary aria-[current=true]:border-primary aria-[current=true]:text-primary-foreground inline-flex min-h-8 items-center rounded-full border px-3 text-sm";

const Chips = ({ tags }: Readonly<{ tags: readonly string[] }>): ReactNode => (
  <ScrollChipRow label="タグで絞る">
    <li>
      <a aria-current="true" className={CHIP} href="#all">
        すべて
      </a>
    </li>
    {tags.map((tag) => (
      <li key={tag}>
        <a className={CHIP} href={"#" + tag}>
          {tag}
        </a>
      </li>
    ))}
  </ScrollChipRow>
);

const COLUMNS = [{ label: "名前" }, { label: "種類" }, { label: "件数", className: "text-right" }];

const ROWS = [
  ["ボタン", "操作", "71"],
  ["バッジ", "ラベル", "2"],
  ["表", "データ", "20"],
] as const;

const Shot = ({ width, children }: Readonly<{ width: number; children: ReactNode }>): ReactNode => (
  <section className="bg-background p-6" style={{ width }}>
    {children}
  </section>
);

const Labeled = ({
  name,
  children,
}: Readonly<{ name: string; children: ReactNode }>): ReactNode => (
  <div className="flex flex-col gap-2">
    <code className="text-muted-foreground text-xs">{name}</code>
    {children}
  </div>
);

const SHOTS: Readonly<Record<string, ReactNode>> = {
  button: (
    <Shot width={640}>
      <div className="flex flex-wrap items-center gap-3">
        <Button>保存</Button>
        <Button variant="secondary">下書き</Button>
        <Button variant="outline">キャンセル</Button>
        <Button variant="ghost">閉じる</Button>
        <Button variant="destructive">削除</Button>
        <Button variant="link">詳しく見る</Button>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button size="xs">xs</Button>
        <Button size="sm">sm</Button>
        <Button size="default">default</Button>
        <Button size="lg">lg</Button>
        <Button disabled>無効</Button>
        <Button asChild>
          <a href="#link">ボタンの見た目のリンク</a>
        </Button>
      </div>
    </Shot>
  ),
  "scroll-chip-row": (
    <Shot width={640}>
      <div className="flex flex-col gap-6">
        <Labeled name="収まらないとき: 1 行のまま横にスクロールし、端が薄れ、矢印が出る">
          <Chips tags={TAGS} />
        </Labeled>
        <Labeled name="収まるとき: 薄れも矢印も出ない">
          <Chips tags={TAGS.slice(0, 3)} />
        </Labeled>
      </div>
    </Shot>
  ),
  badge: (
    <Shot width={640}>
      <div className="flex flex-wrap items-center gap-2">
        <Badge>公開中</Badge>
        <Badge variant="secondary">下書き</Badge>
        <Badge variant="outline">動画</Badge>
      </div>
    </Shot>
  ),
  heading: (
    <Shot width={640}>
      <div className="flex flex-col gap-6">
        <Labeled name='variant="marked"'>
          <Heading variant="marked" count={12}>
            新着
          </Heading>
        </Labeled>
        <Labeled name='variant="ruled"'>
          <Heading variant="ruled" count="3 件">
            カテゴリ
          </Heading>
        </Labeled>
      </div>
    </Shot>
  ),
  titled: (
    <Shot width={640}>
      <div className="flex flex-col gap-8">
        <Labeled name='kind="section"'>
          <Titled kind="section" title="使い方">
            <p className="text-sm">節のタイトルと、その内容のまとまり。</p>
          </Titled>
        </Labeled>
        <Labeled name='kind="figure"'>
          <Titled kind="figure" title="図 1. 処理時間の推移">
            <div className="bg-muted h-24 rounded-md" />
          </Titled>
        </Labeled>
      </div>
    </Shot>
  ),
  "page-header": (
    <Shot width={720}>
      <div className="flex flex-col gap-8">
        <Labeled name='layout="stacked"'>
          <PageHeader layout="stacked" title="ページのタイトル">
            <p className="text-muted-foreground">導入文から始まるページの見出し。</p>
          </PageHeader>
        </Labeled>
        <Labeled name='layout="bar"'>
          <PageHeader layout="bar" title="面接の振り返り">
            <Button variant="outline" size="sm">
              コピー
            </Button>
            <Button size="sm">保存</Button>
          </PageHeader>
        </Labeled>
      </div>
    </Shot>
  ),
  "page-footer": (
    <Shot width={720}>
      <div className="flex flex-col gap-6">
        <Labeled name='variant="rule"'>
          <PageFooter variant="rule">サイト名 ― サイトの説明</PageFooter>
        </Labeled>
        <Labeled name='variant="links"'>
          <PageFooter variant="links">
            <a href="#a">GitHub</a>
            <a href="#b">X</a>
          </PageFooter>
        </Labeled>
        <Labeled name='variant="credit"'>
          <PageFooter variant="credit">Illustration by someone</PageFooter>
        </Labeled>
      </div>
    </Shot>
  ),
  table: (
    <Shot width={640}>
      <div className="flex flex-col gap-6">
        {(["plain", "tinted", "ruled", "compact"] as const).map((variant) => (
          <Labeled key={variant} name={`variant="${variant}"`}>
            <Table>
              <ColumnHeadings columns={COLUMNS} variant={variant} />
              <TableBody>
                {ROWS.map(([name, kind, count]) => (
                  <TableRow key={name}>
                    <TableCell>{name}</TableCell>
                    <TableCell>{kind}</TableCell>
                    <TableCell className="text-right">{count}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Labeled>
        ))}
      </div>
    </Shot>
  ),
  input: (
    <Shot width={480}>
      <div className="flex flex-col gap-3">
        <Input placeholder="テキスト入力" />
        <ApiKeyInput label="API キー" value="secret-value" onValueChange={() => undefined} />
        <select className={NATIVE_SELECT_CLASS} defaultValue="a">
          <option value="a">select の選択肢</option>
        </select>
        <input className={INPUT_CLASS} aria-invalid defaultValue="不正な値" />
      </div>
    </Shot>
  ),
  "site-frame": (
    <SiteStage>
      <PortfolioHeader />
    </SiteStage>
  ),
};

const root = document.querySelector("#root");
const wanted = new URLSearchParams(location.search).get("shot");

if (root !== null) {
  const shown =
    wanted === null ? <ul data-ids={Object.keys(SHOTS).join(",")} /> : (SHOTS[wanted] ?? false);
  createRoot(root).render(<StrictMode>{shown}</StrictMode>);
}
