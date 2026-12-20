import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // Aucune page ne peut être encadrée, y compris par un autre sous-domaine (détournement de clic).
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "same-origin" }
        ]
      }
    ];
  }
};

export default nextConfig;
