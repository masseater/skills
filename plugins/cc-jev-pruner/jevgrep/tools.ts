import { Schema } from "effect";
import { Tool, Toolkit } from "effect/ai";

const policyFields = {
  exclude: Schema.optional(
    Schema.Array(Schema.String).annotate({
      description: "gitignore patterns relative to the root, for paths the search must skip",
    }),
  ),
  hidden: Schema.optional(Schema.Boolean.annotate({ description: "Include hidden paths" })),
  noIgnore: Schema.optional(
    Schema.Boolean.annotate({ description: "Disable .gitignore and .ignore patterns" }),
  ),
  includeDependencies: Schema.optional(
    Schema.Boolean.annotate({ description: "Include dependency and build directories" }),
  ),
};

const PolicySchema = Schema.Struct(policyFields);

export type PolicyArgs = typeof PolicySchema.Type;

const SearchArgs = Schema.Struct({
  query: Schema.NonEmptyString.annotate({
    description: "The behavior to find, as a natural-language question",
  }),
  root: Schema.optional(
    Schema.String.annotate({
      description: "Directory to search, relative to the project. Defaults to the project root",
    }),
  ),
  ...policyFields,
});

const FilesArgs = Schema.Struct({
  root: Schema.optional(
    Schema.String.annotate({
      description: "Directory to count, relative to the project. Defaults to the project root",
    }),
  ),
  ...policyFields,
});

const Search = Tool.make("search", {
  description:
    "Find the code behind a behavior by asking about it in natural language. Returns a summary, the relevant files, verbatim source excerpts and reading leads. Use for how, why or where questions about a repository; use grep or file search for exact symbols, strings or filenames.",
  parameters: SearchArgs,
  success: Schema.String,
  failure: Schema.String,
});

const Files = Tool.make("files", {
  description:
    "Count the files a search under a root may read, grouped by top-level directory. Sends nothing to the decision model. Use it before searching a large or unfamiliar root.",
  parameters: FilesArgs,
  success: Schema.String,
  failure: Schema.String,
});

/** @internal */
export const JevgrepTools = Toolkit.make(Search, Files);
