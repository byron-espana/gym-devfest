import path from "node:path";
import type { NextConfig } from "next";

/**
 * Cabeceras de seguridad para el sitio y el panel (auditoría del 17 dic).
 * - Nadie puede meter el sitio en un iframe (frame-ancestors / X-Frame-Options).
 * - Referrer-Policy: a otros sitios solo viaja el origen, nunca la ruta.
 * - HSTS: los navegadores la ignoran por http (local) y la respetan en HTTPS.
 */
const securityHeaders = [
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "origin-when-cross-origin" },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  // Imagen de Docker liviana: solo el servidor y lo que usa (infra/docker/Dockerfile, target admin).
  output: "standalone",
  outputFileTracingRoot: path.join(import.meta.dirname, "../.."),
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
