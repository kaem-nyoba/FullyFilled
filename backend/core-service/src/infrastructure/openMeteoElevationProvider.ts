import { config } from "../config";
import { DomainError } from "../domain/errors";
import type { ElevationProvider } from "../domain/terrain";
import type { LatLng } from "../domain/walk";

type OpenMeteoResponse = { elevation?: number[] };

export class OpenMeteoElevationProvider implements ElevationProvider {
  async elevations(points: LatLng[]): Promise<number[]> {
    const lat = points.map((p) => p.lat).join(",");
    const lng = points.map((p) => p.lng).join(",");
    const url = `${config.elevationBaseUrl}/v1/elevation?latitude=${lat}&longitude=${lng}`;

    let body: OpenMeteoResponse | null = null;
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
      if (res.ok) body = (await res.json()) as OpenMeteoResponse;
    } catch {
      // jaringan putus atau timeout: ditangani di bawah
    }

    if (!body?.elevation || body.elevation.length !== points.length) {
      throw new DomainError("ELEVATION_UNAVAILABLE", "Layanan elevasi sedang tidak bisa dihubungi, coba lagi nanti.");
    }
    return body.elevation;
  }
}