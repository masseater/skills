import { Option } from "effect";

/** @hime5 cc-jev-pruner.jevgrep-types.mode */
export type Mode = "python" | "typescript" | "go" | "rust" | "text";

/** @hime5 cc-jev-pruner.jevgrep-types.range */
export interface Range {
  readonly startLine: number;
  readonly endLine: number;
}

/** @hime5 cc-jev-pruner.jevgrep-types.byte-span */
export interface ByteSpan {
  readonly start: number;
  readonly end: number;
}

/** @hime5 cc-jev-pruner.jevgrep-types.evidence-range */
export interface EvidenceRange extends Range {
  readonly bytes: Option.Option<ByteSpan>;
}

/** @hime5 cc-jev-pruner.jevgrep-types.excerpt */
export interface Excerpt {
  readonly range: EvidenceRange;
  readonly source: string;
}

/** @hime5 cc-jev-pruner.jevgrep-types.reading-lead */
export interface ReadingLead {
  readonly name: string;
  readonly range: EvidenceRange;
  readonly score: number;
}

/** @hime5 cc-jev-pruner.jevgrep-types.call-lead */
export interface CallLead {
  readonly caller: string;
  readonly name: string;
  readonly range: Range;
  readonly unknownEarlierBases: readonly string[];
}

/** @hime5 cc-jev-pruner.jevgrep-types.source-decision */
export interface SourceDecision {
  readonly range: EvidenceRange;
  readonly score: number;
}

/** @hime5 cc-jev-pruner.jevgrep-types.file-evidence */
export interface FileEvidence {
  readonly path: string;
  readonly contentHash: string;
  readonly score: number;
  readonly priority: Option.Option<number>;
  readonly roles: readonly string[];
  readonly leads: readonly ReadingLead[];
  readonly selected: readonly EvidenceRange[];
  readonly rendered: readonly EvidenceRange[];
  readonly excerpts: readonly Excerpt[];
  readonly presentationExcerpts: Option.Option<readonly Excerpt[]>;
  readonly selectedPresentationExcerpts: Option.Option<readonly Excerpt[]>;
  readonly presentationSelected: Option.Option<readonly EvidenceRange[]>;
  readonly sourceDecisions: readonly SourceDecision[];
  readonly callLeads: readonly CallLead[];
  readonly sourceOmitted: boolean;
}

/** @hime5 cc-jev-pruner.jevgrep-types.snapshot */
export interface Snapshot {
  readonly path: string;
  readonly contentHash: string;
  readonly source: string;
}

/** @hime5 cc-jev-pruner.jevgrep-types.candidate */
export interface Candidate {
  readonly path: string;
  readonly contentHash: string;
  readonly score: number;
}

/** @hime5 cc-jev-pruner.jevgrep-types.tally */
export interface Tally {
  readonly kind: string;
  readonly count: number;
}

/** @hime5 cc-jev-pruner.jevgrep-types.status */
export type Status = "complete" | "incomplete" | "interrupted";

/** @hime5 cc-jev-pruner.jevgrep-types.repository-context */
export interface RepositoryContext {
  readonly instructionFiles: readonly string[];
  readonly lookupIncomplete: boolean;
}

/** @hime5 cc-jev-pruner.jevgrep-types.retrieval-result */
export interface RetrievalResult {
  readonly root: string;
  readonly query: string;
  readonly status: Status;
  readonly files: readonly FileEvidence[];
  readonly issues: readonly Tally[];
  readonly warnings: readonly Tally[];
  readonly providerFailure: Option.Option<string>;
  readonly repositoryContext: RepositoryContext;
}

/** @hime5 cc-jev-pruner.jevgrep-types.filesystem-policy */
export interface FilesystemPolicy {
  readonly hidden: boolean;
  readonly noIgnore: boolean;
  readonly includeDependencies: boolean;
  readonly exclude: readonly string[];
}

export const emptyEvidence = (candidate: Candidate): FileEvidence => ({
  ...candidate,
  priority: Option.none(),
  roles: [],
  leads: [],
  selected: [],
  rendered: [],
  excerpts: [],
  presentationExcerpts: Option.none(),
  selectedPresentationExcerpts: Option.none(),
  presentationSelected: Option.none(),
  sourceDecisions: [],
  callLeads: [],
  sourceOmitted: false,
});
