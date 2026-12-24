import { type PartnerInsight } from "@/types/partner-insight";

export function getActivePartnerInsight(
  insights: PartnerInsight[],
  dayInCycle: number | null,
) {
  if (dayInCycle === null) return undefined;
  return insights.findLast((insight) => insight.dayInCycle <= dayInCycle);
}
