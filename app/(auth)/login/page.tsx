import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { LoginForm } from "@/features/auth";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ registered?: string }>;
}) {
  const session = await auth();

  if (session?.user) {
    redirect("/admin");
  }

  const query = await searchParams;
  const firebasePublicReady = Boolean(
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY &&
      process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN &&
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  );

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-zinc-100 px-4 py-12">
      {query.registered === "1" ? (
        <p
          className="max-w-md rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-center text-sm text-emerald-900"
          role="status"
        >
          Conta criada com sucesso. Entre com o mesmo e-mail e senha abaixo.
        </p>
      ) : null}
      <LoginForm
        googleEnabled={firebasePublicReady}
        showRegisterLink={firebasePublicReady}
      />
    </main>
  );
}
