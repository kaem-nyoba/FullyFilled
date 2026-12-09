import { useEffect, useId, useRef, useState, type ComponentType, type Ref } from 'react';
import { View } from 'react-native';
import {
  WebView as WebViewClass,
  type WebViewMessageEvent,
  type WebViewProps,
} from 'react-native-webview';

type WebViewHandle = { injectJavaScript: (script: string) => void };

// Tipe kelas WebView belum cocok dengan @types/react 19 (props terbaca `never`), jadi dibungkus
// dengan tipe komponen biasa. Perilakunya tetap komponen WebView yang sama.
const WebView = WebViewClass as unknown as ComponentType<WebViewProps & { ref?: Ref<WebViewHandle> }>;

import { radius } from '@/constants/theme';

import { buildLeafletHtml, MAP_BASE_URL, type MapEvent } from './leaflet-html';
import { handleMapEvent, toMapState, type OsmMapProps } from './props';

export type { MapMarker, MapPoint } from './leaflet-html';
export type { OsmMapProps } from './props';

/** Peta OpenStreetMap sungguhan (Leaflet di dalam WebView). Versi web: `index.web.tsx`. */
export function OsmMap(props: OsmMapProps) {
  const { height = 300, accessibilityLabel, testID } = props;
  const webRef = useRef<WebViewHandle>(null);
  const mapId = useId();
  const [ready, setReady] = useState(false);
  // HTML dibuat sekali saja; perubahan berikutnya dikirim lewat window.update().
  const [html] = useState(() => buildLeafletHtml(mapId, props.center, props.preview));
  // Callback terbaru disimpan di ref, supaya pesan dari peta selalu memanggil versi terbaru.
  const callbacks = useRef(props);
  useEffect(() => {
    callbacks.current = props;
  });

  const stateJson = JSON.stringify(toMapState(props));
  useEffect(() => {
    if (ready) webRef.current?.injectJavaScript(`window.update(${stateJson}); true;`);
  }, [ready, stateJson]);

  const onMessage = (event: WebViewMessageEvent) => {
    try {
      const message = JSON.parse(event.nativeEvent.data) as MapEvent;
      handleMapEvent(message, callbacks.current, () => setReady(true));
    } catch {
      // Pesan yang tidak dikenal diabaikan.
    }
  };

  return (
    <View
      accessibilityLabel={accessibilityLabel}
      style={{
        height,
        borderRadius: radius.xl,
        overflow: 'hidden',
        // Pratinjau tidak menerima sentuhan: ketukan diteruskan ke kartu di sekitarnya.
        pointerEvents: props.preview ? 'none' : 'auto',
      }}
      testID={testID}
    >
      <WebView
        javaScriptEnabled
        nestedScrollEnabled
        onMessage={onMessage}
        originWhitelist={['*']}
        ref={webRef}
        setSupportMultipleWindows={false}
        source={{ html, baseUrl: MAP_BASE_URL }}
        style={{ flex: 1 }}
      />
    </View>
  );
}
