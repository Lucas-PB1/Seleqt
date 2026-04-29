import "server-only";

import { requireAdminSession } from "@/features/auth/server/authorization";
import { getReportRepository } from "@/features/reports/server/report-repository";

export async function listReportsForAdmin() {
  await requireAdminSession();
  return getReportRepository().list();
}

export async function getReportForAdmin(id: string) {
  await requireAdminSession();
  return getReportRepository().get(id);
}
