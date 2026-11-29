function priority(name: string, awal?: string): string {
  const nilai = process.env[name] ?? awal;
  if (nilai === undefined || nilai === "") {
    throw new Error(`Variabel lingkungan ${name} belum diisi`);
  }
  return nilai;
}

// Format API_KEYS: "namaKlien:kunci,namaKlien2:kunci2"
function parseApiKeys(raw: string | undefined): Map<string, string> {
  const keys = new Map<string, string>();
  for (const pair of (raw ?? "").split(",")) {
    const [client, key] = pair.split(":").map((part) => part.trim());
    if (client && key) keys.set(key, client);
  }
  return keys;
}

export const config = {
  port: Number(process.env.PORT ?? 3000),
  pbUrl: priority("PB_URL", "http://localhost:8090"),
  osrmBaseUrl: priority("OSRM_BASE_URL", "https://routing.openstreetmap.de/routed-foot"),
  elevationBaseUrl: priority("ELEVATION_BASE_URL", "https://api.open-meteo.com"),
  apiKeys: parseApiKeys(process.env.API_KEYS),
  intakelyBaseUrl: priority("INTAKELY_BASE_URL", "https://jensenhuang.stei.fun"),
  // Boleh kosong: fitur gizi lalu menjawab 503, service lain tetap jalan.
  intakelyKey: process.env.INTAKELY_PARTNER_KEY ?? "",
  // API Trails kelompok Salma: login akun layanan kita di sana, lalu pakai Bearer token-nya.
  // Boleh kosong: fitur trek lalu menjawab 503, service lain tetap jalan.
  salmaBaseUrl: priority("SALMA_BASE_URL", "https://matchabaobei.stei.fun/api/v1"),
  salmaEmail: process.env.SALMA_EMAIL ?? "",
  salmaPassword: process.env.SALMA_PASSWORD ?? "",
  // Akun & data pengguna. Boleh kosong: fitur akun lalu menjawab 503, fitur rute tetap jalan.
  pbAdminEmail: process.env.PB_ADMIN_EMAIL ?? "",
  pbAdminPassword: process.env.PB_ADMIN_PASSWORD ?? "",
  jwtSecret: process.env.JWT_SECRET ?? "",
  jwtExpiresInSec: 7 * 24 * 60 * 60, // token berlaku 7 hari
};