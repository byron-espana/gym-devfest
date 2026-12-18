"use server";

import { clearSession } from "@/lib/session";

/** Borra la cookie de sesión. El cliente luego recarga /login por completo (ver app-sidebar). */
export async function logout() {
  await clearSession();
}
