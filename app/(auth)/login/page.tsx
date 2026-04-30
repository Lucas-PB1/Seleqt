import Image from "next/image";
import { redirect } from "next/navigation";

import { BarChart3, Database, ShieldCheck } from "lucide-react";

import { auth } from "@/auth";
import { LoginForm } from "@/features/auth";
import {
  MotionItem,
  MotionReveal,
  MotionStagger,
} from "@/features/shared/components/motion";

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
    <main className="hd-shell min-h-screen px-4 py-8">
      <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-6xl items-center gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <MotionReveal className="hidden lg:block">
          <section className="relative overflow-hidden rounded-[var(--radius-surface)] bg-[var(--hd-ink)] p-8 text-white shadow-2xl">
            <div className="absolute -right-24 -top-24 h-64 w-64 rounded-full bg-[var(--hd-orange)]/30 blur-3xl" />
            <div className="absolute bottom-0 left-0 h-32 w-full bg-gradient-to-t from-black/25 to-transparent" />

            <div className="relative">
              <Image
                alt="HostDime"
                className="hd-logo w-[190px] brightness-0 invert"
                height={80}
                priority
                src="/brand/hostdime-logo.png"
                width={390}
              />
              <p className="mt-16 text-xs font-semibold uppercase tracking-[0.16em] text-white/55">
                HostDime Reports
              </p>
              <h1 className="mt-4 max-w-xl text-4xl font-semibold leading-tight">
                Acesso seguro ao cockpit de relatórios.
              </h1>
              <p className="mt-4 max-w-lg text-sm leading-7 text-white/68">
                Revise SQL, publique dashboards e mantenha credenciais fora do
                navegador com uma experiência mais rápida e orientada à ação.
              </p>

              <MotionStagger className="mt-10 grid gap-3">
                {[
                  {
                    icon: Database,
                    label: "Fontes protegidas",
                    value: "Credenciais cifradas",
                  },
                  {
                    icon: BarChart3,
                    label: "Páginas públicas",
                    value: "Tabelas responsivas",
                  },
                  {
                    icon: ShieldCheck,
                    label: "Sessão controlada",
                    value: "NextAuth no servidor",
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <MotionItem key={item.label}>
                      <div className="rounded-[var(--radius-surface)] border border-white/10 bg-white/7 p-4">
                        <div className="flex items-center gap-3">
                          <span className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-control)] bg-white/10 text-[var(--hd-orange)]">
                            <Icon aria-hidden className="h-5 w-5" />
                          </span>
                          <div>
                            <p className="text-sm font-semibold">
                              {item.label}
                            </p>
                            <p className="text-xs text-white/55">
                              {item.value}
                            </p>
                          </div>
                        </div>
                      </div>
                    </MotionItem>
                  );
                })}
              </MotionStagger>
            </div>
          </section>
        </MotionReveal>

        <div className="mx-auto w-full max-w-md">
          {query.registered === "1" ? (
            <MotionReveal>
              <p
                className="mb-4 rounded-[var(--radius-surface)] border border-emerald-200 bg-emerald-50 px-4 py-3 text-center text-sm text-emerald-900"
                role="status"
              >
                Conta criada com sucesso. Entre com o mesmo e-mail e senha
                abaixo.
              </p>
            </MotionReveal>
          ) : null}
          <MotionReveal delay={0.08}>
            <LoginForm
              googleEnabled={firebasePublicReady}
              showRegisterLink={firebasePublicReady}
            />
          </MotionReveal>
        </div>
      </div>
    </main>
  );
}
