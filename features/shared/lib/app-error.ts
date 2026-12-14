export type AppErrorCode =
  | "BAD_REQUEST"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "INTEGRATION_ERROR"
  | "CONFIGURATION_ERROR";

export class AppError extends Error {
  readonly code: AppErrorCode;
  readonly status: number;

  constructor(code: AppErrorCode, message: string, status = 400) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.status = status;
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}

const APP_ERROR_CODES = new Set<AppErrorCode>([
  "BAD_REQUEST",
  "UNAUTHORIZED",
  "FORBIDDEN",
  "NOT_FOUND",
  "CONFLICT",
  "INTEGRATION_ERROR",
  "CONFIGURATION_ERROR",
]);

/**
 * Identifica AppError quando `instanceof` falha (dois bundles carregando a mesma classe),
 * útil em server actions + Auth.js.
 */
export function pickAppErrorPayload(
  error: unknown,
): { code: AppErrorCode; message: string } | undefined {
  if (isAppError(error)) {
    return { code: error.code, message: error.message };
  }

  if (
    error instanceof Error &&
    error.name === "AppError" &&
    "code" in error &&
    typeof (error as { code: unknown }).code === "string"
  ) {
    const code = (error as { code: string }).code;
    if (APP_ERROR_CODES.has(code as AppErrorCode)) {
      return { code: code as AppErrorCode, message: error.message };
    }
  }

  return undefined;
}

export function badRequest(message: string) {
  return new AppError("BAD_REQUEST", message, 400);
}

export function unauthorized(message = "Sessao obrigatoria.") {
  return new AppError("UNAUTHORIZED", message, 401);
}

export function forbidden(message = "Acesso negado.") {
  return new AppError("FORBIDDEN", message, 403);
}

export function notFound(message = "Recurso nao encontrado.") {
  return new AppError("NOT_FOUND", message, 404);
}

export function conflict(message: string) {
  return new AppError("CONFLICT", message, 409);
}

export function configurationError(message: string) {
  return new AppError("CONFIGURATION_ERROR", message, 500);
}

export function integrationError(message = "Integracao indisponivel.") {
  return new AppError("INTEGRATION_ERROR", message, 502);
}
