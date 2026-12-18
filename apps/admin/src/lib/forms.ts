import "server-only";
import { ApiError } from "./api";
import type { FormState } from "./types";

/**
 * Convierte un error de la API en el estado del formulario.
 * Los errores de validación llegan como "campo: mensaje" (StandardSchemaValidationPipe).
 */
export function toFormState(error: unknown): FormState {
  if (!(error instanceof ApiError)) {
    throw error;
  }
  if (error.status === 400 && error.errors.length > 0) {
    const fieldErrors: Record<string, string> = {};
    for (const entry of error.errors) {
      const [field, ...message] = entry.split(": ");
      if (message.length > 0 && !fieldErrors[field]) {
        fieldErrors[field] = message.join(": ");
      }
    }
    return { error: "Revisa los campos marcados.", fieldErrors };
  }
  if (error.status < 500) {
    return { error: error.detail };
  }
  return { error: "No pudimos guardar los cambios. Intenta de nuevo." };
}
