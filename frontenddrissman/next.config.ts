import type { NextConfig } from "next";

const dev = process.env.NODE_ENV !== "production";

// Les scripts intégrés restent autorisés : Next en écrit dans chaque page, et un nonce imposerait de
// faire passer toutes les pages par proxy.ts. Les scripts d'un autre site, eux, sont refusés.
// « http://127.0.0.1:* » sert au faux Kernel (photos, déconnexion) : à retirer avec lui.
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https: http://127.0.0.1:*",
  "font-src 'self'",
  `connect-src 'self'${dev ? " ws:" : ""}`,
  "frame-src 'self' blob:",
  "object-src 'self' blob:",
  "base-uri 'self'",
  "form-action 'self' https: http://127.0.0.1:*",
  "frame-ancestors 'none'"
].join("; ");

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // Aucune page ne peut être encadrée, y compris par un autre sous-domaine (détournement de clic).
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "same-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), payment=(), geolocation=(self)" },
          // Sans « includeSubDomains » : d'autres applications partagent le domaine.
          ...(dev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=31536000" }])
        ]
      },
      // Les routes /api posent leur propre politique, plus stricte : ne pas la remplacer.
      { source: "/((?!api/).*)", headers: [{ key: "Content-Security-Policy", value: contentSecurityPolicy }] }
    ];
  }
};

export default nextConfig;
