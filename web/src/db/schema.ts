import {
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import type { AnalysisSummary } from "@/core";

export const analysisReports = pgTable(
  "analysis_reports",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id").notNull(),
    label: text("label").notNull(),
    periodLabel: text("period_label").notNull(),
    summaryJson: jsonb("summary_json").$type<AnalysisSummary>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("analysis_reports_user_created_idx").on(
      table.userId,
      table.createdAt
    ),
  ]
);

export type AnalysisReportRow = typeof analysisReports.$inferSelect;
export type NewAnalysisReportRow = typeof analysisReports.$inferInsert;
