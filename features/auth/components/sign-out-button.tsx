import { LogOut } from "lucide-react";

import { signOutAction } from "@/features/auth/server/actions";
import { Button } from "@/features/shared/components/ui";

export function SignOutButton() {
  return (
    <form action={signOutAction}>
      <Button
        aria-label="Sair"
        icon={LogOut}
        size="sm"
        title="Sair"
        type="submit"
        variant="secondary"
      >
        <span className="hidden sm:inline">Sair</span>
      </Button>
    </form>
  );
}
