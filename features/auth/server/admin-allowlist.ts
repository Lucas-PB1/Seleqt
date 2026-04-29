import "server-only";

import { splitEnvList } from "@/features/shared/server/env";

export function getAdminEmailAllowlist() {
  return splitEnvList(process.env.ADMIN_EMAIL_ALLOWLIST).map((email) =>
    email.toLowerCase(),
  );
}

export function isEmailAllowedAsAdmin(email: string | null | undefined) {
  if (!email) {
    return false;
  }

  const allowlist = getAdminEmailAllowlist();

  if (allowlist.length === 0) {
    return true;
  }

  return allowlist.includes(email.toLowerCase());
}
