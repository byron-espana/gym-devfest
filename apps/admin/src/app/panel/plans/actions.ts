"use server";

import { revalidatePath } from "next/cache";
import { isAmbiguousAmount, parseUsdToCents } from "@mensualia/shared";
import { api } from "@/lib/api";
import { toFormState } from "@/lib/forms";
import type { FormState, Plan } from "@/lib/types";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function readPlan(formData: FormData): { body?: object; state?: FormState } {
  const raw = String(formData.get("price") ?? "");
  const priceCents = parseUsdToCents(raw);
  if (priceCents === null) {
    const message = isAmbiguousAmount(raw)
      ? `“${raw}” puede ser mil o un dólar. Escríbelo con decimales, por ejemplo 1.000,00 o 1,00`
      : "Escribe el precio en dólares, por ejemplo 35,00";
    return { state: { error: "Revisa los campos marcados.", fieldErrors: { priceCents: message } } };
  }
  return {
    body: {
      name: String(formData.get("name") ?? ""),
      description: String(formData.get("description") ?? ""),
      priceCents,
      intervalMonths: Number(formData.get("intervalMonths") ?? 1),
    },
  };
}

export async function savePlan(
  id: string | null,
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  if (id !== null && !UUID.test(id)) {
    return { error: "El plan no existe." };
  }
  const { body, state } = readPlan(formData);
  if (state) return state;
  try {
    await api<Plan>(id ? `/plans/${id}` : "/plans", {
      method: id ? "PUT" : "POST",
      body: JSON.stringify(body),
    });
  } catch (error) {
    return toFormState(error);
  }
  revalidatePath("/panel/plans");
  return { ok: true };
}

export async function setPlanActive(id: string, active: boolean): Promise<FormState> {
  if (!UUID.test(id)) {
    return { error: "El plan no existe." };
  }
  try {
    await api<Plan>(`/plans/${id}/status`, { method: "PATCH", body: JSON.stringify({ active }) });
  } catch (error) {
    return toFormState(error);
  }
  revalidatePath("/panel/plans");
  return { ok: true };
}
