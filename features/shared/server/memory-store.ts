import "server-only";

/**
 * Armazenamento em memória compartilhado entre bundles/rotas (dev e testes sem
 * Firebase). Sem isto, cada rota do Next carrega a própria cópia do módulo e o
 * que uma grava (ex.: o admin no login) a outra não enxerga.
 */
export function sharedMemoryMap<V>(name: string): Map<string, V> {
  const root = globalThis as unknown as {
    __relatoriosMemory?: Record<string, Map<string, unknown>>;
  };
  root.__relatoriosMemory ??= {};
  root.__relatoriosMemory[name] ??= new Map();

  return root.__relatoriosMemory[name] as Map<string, V>;
}
