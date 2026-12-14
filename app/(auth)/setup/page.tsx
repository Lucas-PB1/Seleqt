import { redirect } from "next/navigation";

import { SetupForm } from "@/features/auth";
import { getUserRepository } from "@/features/users/server/user-repository";

export const dynamic = "force-dynamic";

export default async function SetupPage() {
  if ((await getUserRepository().count()) > 0) {
    redirect("/login");
  }

  return (
    <main className="rs-shell flex min-h-screen items-center justify-center px-4 py-12">
      <SetupForm />
    </main>
  );
}
