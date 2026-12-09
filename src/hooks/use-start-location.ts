import * as Location from 'expo-location';
import { useEffect, useState } from 'react';

import { USER_LOCATION } from '@/data/places';
import type { LatLng } from '@/services/ApiService';
import { useAppState } from '@/state/app-state';

export type StartLocation =
  | { status: 'locating' }
  | { status: 'ready'; origin: LatLng; label: string; notice?: string };

const GPS_TIMEOUT_MS = 8000;
const LAST_KNOWN_MAX_AGE_MS = 5 * 60 * 1000;

/** Minta izin lalu baca posisi GPS. Melempar Error berisi pesan ramah bila gagal. */
async function readGps(): Promise<LatLng> {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (permission.status !== 'granted') throw new Error('Izin lokasi tidak diberikan.');

  // Posisi terakhir yang masih baru: langsung dipakai supaya cepat.
  const last = await Location.getLastKnownPositionAsync({ maxAge: LAST_KNOWN_MAX_AGE_MS });
  const position =
    last ??
    (await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('GPS terlalu lama merespons.')), GPS_TIMEOUT_MS),
      ),
    ]));

  return { lat: position.coords.latitude, lng: position.coords.longitude };
}

/** Label titik awal yang ditandai sendiri di peta. */
export const MANUAL_START_LABEL = 'Titik pilihanmu di peta';

/**
 * Titik awal rute sesuai pilihan pengguna: GPS, atau titik yang ditandai di peta.
 * GPS gagal → sementara memakai titik bawaan, dengan saran untuk menandai titik di peta.
 */
export function useStartLocation(): StartLocation {
  const { startChoice } = useAppState();
  const [state, setState] = useState<StartLocation>({ status: 'locating' });

  useEffect(() => {
    if (startChoice.mode === 'manual') {
      setState({
        status: 'ready',
        origin: { lat: startChoice.lat, lng: startChoice.lng },
        label: MANUAL_START_LABEL,
      });
      return;
    }

    let active = true;
    setState({ status: 'locating' });
    readGps()
      .then((origin) => {
        if (active) setState({ status: 'ready', origin, label: 'Lokasi saya' });
      })
      .catch((error: unknown) => {
        if (!active) return;
        const reason = error instanceof Error ? error.message : 'Lokasi tidak tersedia.';
        setState({
          status: 'ready',
          origin: USER_LOCATION,
          label: 'Titik bawaan (Bandung)',
          notice: `${reason} Matikan "Gunakan lokasi saat ini" di peta, lalu tandai titik awalmu.`,
        });
      });

    return () => {
      active = false;
    };
  }, [startChoice]);

  return state;
}