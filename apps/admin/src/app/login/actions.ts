"use server";

import { redirect } from "next/navigation";
import { ApiError, publicApi } from "@/lib/api";
import { setSession } from "@/lib/session";
import type { FormState } from "@/lib/types";

export async function login(_state: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) {
    return { error: "Ingresa tu correo y tu contraseña." };
  }

  try {
    const { accessToken } = await publicApi<{ accessToken: string }>("/auth/login", {
      email,
      password,
    });
    await setSession(accessToken);
  } catch (error) {
    if (error instanceof ApiError && error.status < 500) {
      return { error: error.detail };
    }
    return { error: "No pudimos conectar con el servidor. Intenta de nuevo." };
  }
  redirect("/panel");
}
