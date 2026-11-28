import { get } from "node:https";
import { config } from "../config";
import { DomainError } from "../domain/errors";
import type { ElevationProvider } from "../domain/terrain";
import type { LatLng } from "../domain/walk";

type OpenMeteoResponse = { elevation?: number[] };

// GET JSON lewat IPv4 saja. DNS di STB (Windows ICS) salah menjawab pertanyaan IPv6
// untuk host tanpa IPv6, dan musl (Alpine) lalu menganggap host itu tidak ada.
function getJsonIpv4(url: string, timeoutMs: number): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const req = get(url, { family: 4, timeout: timeoutMs }, (res) => {
      if (res.statusCode !== 200) {
        res.resume(); // buang isi response supaya koneksi ditutup
        reject(new Error(`HTTP ${res.statusCode}`));
        return;
      }
      let data = "";
      res.setEncoding("utf8");
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => {
        try {
          resolve(JSON.parse(data));
        } catch (err) {
          reject(err);
        }
      });
    });
    req.on("timeout", () => req.destroy(new Error("timeout")));
    req.on("error", reject);
  });
}

export class OpenMeteoElevationProvider implements ElevationProvider {
  async elevations(points: LatLng[]): Promise<number[]> {
    const lat = points.map((p) => p.lat).join(",");
    const lng = points.map((p) => p.lng).join(",");
    const url = `${config.elevationBaseUrl}/v1/elevation?latitude=${lat}&longitude=${lng}`;

    let body: OpenMeteoResponse | null = null;
    try {
      body = (await getJsonIpv4(url, 5000)) as OpenMeteoResponse;
    } catch {
      // jaringan putus, timeout, atau status bukan 200: ditangani di bawah
    }

    if (!body?.elevation || body.elevation.length !== points.length) {
      throw new DomainError("ELEVATION_UNAVAILABLE", "Layanan elevasi sedang tidak bisa dihubungi, coba lagi nanti.");
    }
    return body.elevation;
  }
}