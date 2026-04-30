import { LogOut } from "lucide-react";

import { signOutAction } from "@/features/auth/server/actions";
import { Button } from "@/features/shared/components/ui";

export function SignOutButton() {
  return (
    <form action={signOutAction}>
      <Button icon={LogOut} type="submit" variant="secondary">
        Sair
      </Button>
    </form>
  );
}
