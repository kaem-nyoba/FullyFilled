/**
 * Halaman HTML berisi peta Leaflet + ubin OpenStreetMap. Dipakai di dalam WebView (HP)
 * dan iframe (web). Aplikasi mengirim keadaan peta lewat `window.update(state)`, peta
 * mengirim balik ketukan lewat pesan JSON.
 */

export type MapPoint = { lat: number; lng: number };

export type MapMarkerKind = 'origin' | 'destination' | 'place';

export type MapMarker = MapPoint & {
  id: string;
  label: string;
  kind: MapMarkerKind;
  /** Bila diisi (mis. "Ganti"): ketuk penanda membuka pop up label + tombol ini, yang mengirim event `marker`. */
  action?: string;
};

export type MapState = {
  center: MapPoint;
  zoom: number;
  markers: MapMarker[];
  /** Garis rute GeoJSON, urutan koordinat [lng, lat]. */
  line: number[][];
  /** true: peta menyesuaikan diri agar semua penanda dan garis terlihat. */
  fit: boolean;
  /** Pandangan peta hanya diatur ulang ketika nilai ini berubah. */
  viewKey: string;
  /** Ketukan pada peta dikirim sebagai event `press`. */
  tappable: boolean;
};

export type MapEvent =
  | { type: 'ready' }
  | { type: 'press'; lat: number; lng: number }
  | { type: 'marker'; id: string };

/**
 * Ubin resmi OpenStreetMap. Gratis untuk pemakaian ringan, wajib atribusi, dan butuh header
 * Referer yang jelas (lihat `MAP_BASE_URL`). Kebijakan: https://operations.osmfoundation.org/policies/tiles/
 */
const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

/** Alamat asal halaman peta di WebView, dikirim sebagai Referer ke server ubin OSM. */
export const MAP_BASE_URL = 'https://inggrisbng2.stei.site/';

export function buildLeafletHtml(mapId: string, initial: MapPoint, preview = false): string {
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
<style>
  html, body, #map { height: 100%; margin: 0; background: #E8F2EC; }
  .pin { width: 18px; height: 18px; border-radius: 50%; border: 3px solid #fff; box-shadow: 0 1px 6px rgba(0,0,0,.35); }
  .pin-origin { background: #15803D; }
  .pin-destination { background: #FF7A59; width: 22px; height: 22px; }
  .pin-place { background: #0E7490; }
  .leaflet-control-attribution { font-size: 9px; }
  .pick { display: flex; align-items: center; gap: 10px; font: 600 13px system-ui, sans-serif; color: #1F2937; }
  .pick button { border: 0; border-radius: 999px; padding: 6px 12px; background: #D5F3DF; color: #15803D;
    font: 700 12px system-ui, sans-serif; cursor: pointer; }
  .leaflet-popup-content { margin: 8px 10px; }
</style>
</head>
<body>
<div id="map"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
  var MAP_ID = ${JSON.stringify(mapId)};
  function send(message) {
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(message));
    else window.parent.postMessage({ source: 'osm-map', id: MAP_ID, payload: message }, '*');
  }

  var PREVIEW = ${preview ? 'true' : 'false'};
  var map = L.map('map', PREVIEW
    ? { zoomControl: false, dragging: false, touchZoom: false, scrollWheelZoom: false,
        doubleClickZoom: false, boxZoom: false, keyboard: false, tap: false }
    : { zoomControl: true }
  ).setView([${initial.lat}, ${initial.lng}], 15);
  L.tileLayer(${JSON.stringify(TILE_URL)}, {
    maxZoom: 19,
    attribution: ${JSON.stringify(ATTRIBUTION)}
  }).addTo(map);

  var layer = L.layerGroup().addTo(map);
  var tappable = false;
  var lastViewKey = null;

  function pinIcon(kind) {
    var size = kind === 'destination' ? 28 : 24;
    return L.divIcon({
      className: '',
      html: '<div class="pin pin-' + kind + '"></div>',
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2]
    });
  }

  window.update = function (state) {
    tappable = state.tappable;
    layer.clearLayers();
    var points = [];

    if (state.line && state.line.length > 1) {
      var latLngs = state.line.map(function (c) { return [c[1], c[0]]; });
      L.polyline(latLngs, { color: '#15803D', weight: 5, opacity: 0.85 }).addTo(layer);
      points = points.concat(latLngs);
    }

    state.markers.forEach(function (m) {
      var marker = L.marker([m.lat, m.lng], { icon: pinIcon(m.kind), title: m.label }).addTo(layer);
      if (m.action) {
        // Pop up: label + tombol aksi (mis. "Titik awal  [Ganti]").
        var box = document.createElement('div');
        box.className = 'pick';
        var text = document.createElement('span');
        text.textContent = m.label;
        var button = document.createElement('button');
        button.textContent = m.action;
        button.onclick = function () {
          map.closePopup();
          send({ type: 'marker', id: m.id });
        };
        box.appendChild(text);
        box.appendChild(button);
        marker.bindPopup(box, { closeButton: false, offset: [0, -8] });
      } else {
        marker.bindTooltip(m.label, { direction: 'top', offset: [0, -10] });
        if (m.kind === 'place') {
          marker.on('click', function () { send({ type: 'marker', id: m.id }); });
        }
      }
      points.push([m.lat, m.lng]);
    });

    if (state.viewKey !== lastViewKey) {
      lastViewKey = state.viewKey;
      if (state.fit && points.length > 1) map.fitBounds(points, { padding: [36, 36], maxZoom: 17 });
      else map.setView([state.center.lat, state.center.lng], state.zoom);
    }
  };

  map.on('click', function (e) {
    if (tappable) send({ type: 'press', lat: e.latlng.lat, lng: e.latlng.lng });
  });

  window.addEventListener('message', function (event) {
    var data = event.data;
    if (data && data.source === 'osm-map-host') window.update(data.state);
  });

  send({ type: 'ready' });
</script>
</body>
</html>`;
}
