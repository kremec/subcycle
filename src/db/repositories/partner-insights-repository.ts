import { eq } from "drizzle-orm";

import { backupDatabaseAfterWrite } from "@/db/automatic-database-backup";
import { db } from "@/db/client";
import { partnerInsightsTable } from "@/db/schema";
import { useLiveRows } from "@/db/use-live-rows";
import { type PartnerInsight } from "@/types/partner-insight";

export function getPartnerInsights(): PartnerInsight[] {
  return db
    .select()
    .from(partnerInsightsTable)
    .orderBy(partnerInsightsTable.dayInCycle)
    .all();
}

export function usePartnerInsightsQuery(): {
  data: PartnerInsight[];
  error?: Error;
} {
  return useLiveRows("partner_insights", getPartnerInsights);
}

export async function savePartnerInsight(
  insight: PartnerInsight,
  previousDayInCycle?: number,
): Promise<void> {
  const query =
    previousDayInCycle === undefined
      ? db.insert(partnerInsightsTable).values(insight)
      : db
          .update(partnerInsightsTable)
          .set(insight)
          .where(eq(partnerInsightsTable.dayInCycle, previousDayInCycle));

  return query.then(() => {
    backupDatabaseAfterWrite();
  });
}

export async function deletePartnerInsight(dayInCycle: number): Promise<void> {
  return db
    .delete(partnerInsightsTable)
    .where(eq(partnerInsightsTable.dayInCycle, dayInCycle))
    .then(() => {
      backupDatabaseAfterWrite();
    });
}
