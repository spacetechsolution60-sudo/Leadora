export type DashboardMetrics = {
  total_leads: number;
  won_leads: number;
  open_pipeline: number;
  overdue_tasks: number;
  total_contacts: number;
  total_companies: number;
  open_tasks: number;
  stages: Record<string, number>;
};

export function parseDashboardMetrics(value: unknown): DashboardMetrics {
  if (!value || typeof value !== "object") throw new Error("The CRM dashboard returned invalid metrics.");
  const metrics = value as Record<string, unknown>;
  const numericKeys = [
    "total_leads",
    "won_leads",
    "open_pipeline",
    "overdue_tasks",
    "total_contacts",
    "total_companies",
    "open_tasks",
  ] as const;
  for (const key of numericKeys) {
    if (typeof metrics[key] !== "number") throw new Error(`The CRM dashboard returned an invalid ${key} value.`);
  }
  const stages = metrics.stages;
  if (!stages || typeof stages !== "object" || Array.isArray(stages)) {
    throw new Error("The CRM dashboard returned incomplete pipeline metrics.");
  }
  const stageCounts: Record<string, number> = {};
  for (const [status, count] of Object.entries(stages)) {
    if (typeof count !== "number") throw new Error("The CRM dashboard returned an invalid pipeline total.");
    stageCounts[status] = count;
  }
  return {
    total_leads: metrics.total_leads as number,
    won_leads: metrics.won_leads as number,
    open_pipeline: metrics.open_pipeline as number,
    overdue_tasks: metrics.overdue_tasks as number,
    total_contacts: metrics.total_contacts as number,
    total_companies: metrics.total_companies as number,
    open_tasks: metrics.open_tasks as number,
    stages: stageCounts,
  };
}
