import { blob, sqliteTable, text } from "drizzle-orm/sqlite-core";

/** @hime5 kogane.hooks-serve-suggestions-vector-table.vectors */
export const vectors = sqliteTable("vectors", {
  key: text().primaryKey(),
  vector: blob({ mode: "buffer" }).notNull(),
});
