"use server";

import { revalidatePath } from "next/cache";
import { api } from "@/lib/api";
import { toFormState } from "@/lib/forms";
import type { FormState, Member } from "@/lib/types";

function readMember(formData: FormData) {
  return {
    firstName: String(formData.get("firstName") ?? ""),
    lastName: String(formData.get("lastName") ?? ""),
    documentType: String(formData.get("documentType") ?? "CEDULA"),
    documentId: String(formData.get("documentId") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    email: String(formData.get("email") ?? ""),
  };
}

export async function createMember(_state: FormState, formData: FormData): Promise<FormState> {
  try {
    await api<Member>("/members", { method: "POST", body: JSON.stringify(readMember(formData)) });
  } catch (error) {
    return toFormState(error);
  }
  revalidatePath("/panel/members");
  return { ok: true };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function updateMember(
  id: string,
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  // El id viene del cliente: se valida antes de armar la URL de la API.
  if (!UUID.test(id)) {
    return { error: "El socio no existe." };
  }
  try {
    await api<Member>(`/members/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(readMember(formData)),
    });
  } catch (error) {
    return toFormState(error);
  }
  revalidatePath("/panel/members");
  revalidatePath(`/panel/members/${id}`);
  return { ok: true };
}
