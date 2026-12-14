import { LoadingState } from "@/features/shared/components/ui";

export default function Loading() {
  return (
    <main className="hd-shell flex min-h-screen items-center justify-center">
      <LoadingState label="Carregando…" />
    </main>
  );
}
