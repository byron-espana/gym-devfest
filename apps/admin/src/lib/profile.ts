import "server-only";
import { cache } from "react";
import { api } from "./api";
import type { Profile } from "./types";

/** Perfil de la sesión. `cache` evita pedirlo dos veces en el mismo render (layout y página). */
export const getProfile = cache(() => api<Profile>("/auth/me"));
