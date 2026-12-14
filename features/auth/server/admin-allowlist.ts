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
    /**
     * Lista vazia só libera geral fora de produção. Em produção com cadastro
     * aberto isso transformava qualquer pessoa em admin (e dava acesso a SQL).
     */
    return process.env.NODE_ENV !== "production";
  }

  return allowlist.includes(email.toLowerCase());
}
