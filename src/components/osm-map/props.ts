import type { MapEvent, MapMarker, MapPoint, MapState } from './leaflet-html';

export type OsmMapProps = {
  /** Titik tengah awal, dan titik tengah setiap kali `viewKey` berubah (bila `fit` false). */
  center: MapPoint;
  zoom?: number;
  markers: MapMarker[];
  /** Garis rute GeoJSON, urutan koordinat [lng, lat]. */
  line?: number[][];
  fit?: boolean;
  viewKey: string;
  height?: number;
  /** Peta pratinjau: diam (tidak bisa digeser, di-zoom, atau diketuk) dan tanpa tombol zoom. */
  preview?: boolean;
  /** Ketukan di peta (mis. untuk menaruh titik akhir). */
  onPress?: (point: MapPoint) => void;
  /** Ketukan pada penanda tempat. */
  onMarkerPress?: (id: string) => void;
  accessibilityLabel: string;
  testID?: string;
};

export function toMapState(props: OsmMapProps): MapState {
  return {
    center: props.center,
    zoom: props.zoom ?? 15,
    markers: props.markers,
    line: props.line ?? [],
    fit: props.fit ?? false,
    viewKey: props.viewKey,
    tappable: props.onPress !== undefined,
  };
}

export function handleMapEvent(
  event: MapEvent,
  props: Pick<OsmMapProps, 'onPress' | 'onMarkerPress'>,
  onReady: () => void,
) {
  if (event.type === 'ready') onReady();
  else if (event.type === 'press') props.onPress?.({ lat: event.lat, lng: event.lng });
  else if (event.type === 'marker') props.onMarkerPress?.(event.id);
}
