import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Docker imajını küçültmek için sadece çalışması gereken dosyaları üret.
  output: "standalone",
  // Entrypoint'teki script'ler de bu paketleri doğrudan import ediyor;
  // standalone çıktısında node_modules içinde bulunmaları gerekiyor.
  serverExternalPackages: ["bcryptjs", "pg"],
};

export default nextConfig;
