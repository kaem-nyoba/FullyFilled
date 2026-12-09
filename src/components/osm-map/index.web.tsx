import { useEffect, useId, useRef, useState } from 'react';
import { View } from 'react-native';

import { radius } from '@/constants/theme';

import { buildLeafletHtml, type MapEvent } from './leaflet-html';
import { handleMapEvent, toMapState, type OsmMapProps } from './props';

export type { MapMarker, MapPoint } from './leaflet-html';
export type { OsmMapProps } from './props';

/** Versi web: peta Leaflet di dalam iframe, berkomunikasi lewat postMessage. */
export function OsmMap(props: OsmMapProps) {
  const { height = 300, accessibilityLabel, testID } = props;
  const frameRef = useRef<HTMLIFrameElement>(null);
  const mapId = useId();
  const [ready, setReady] = useState(false);
  const [html] = useState(() => buildLeafletHtml(mapId, props.center, props.preview));
  // Callback terbaru disimpan di ref, supaya pesan dari peta selalu memanggil versi terbaru.
  const callbacks = useRef(props);
  useEffect(() => {
    callbacks.current = props;
  });

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const data = event.data as { source?: string; id?: string; payload?: MapEvent } | null;
      if (!data || data.source !== 'osm-map' || data.id !== mapId || !data.payload) return;
      handleMapEvent(data.payload, callbacks.current, () => setReady(true));
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [mapId]);

  const stateJson = JSON.stringify(toMapState(props));
  useEffect(() => {
    if (!ready) return;
    frameRef.current?.contentWindow?.postMessage(
      { source: 'osm-map-host', state: JSON.parse(stateJson) },
      '*',
    );
  }, [ready, stateJson]);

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
      <iframe
        ref={frameRef}
        srcDoc={html}
        style={{ border: 0, width: '100%', height: '100%' }}
        title={accessibilityLabel}
      />
    </View>
  );
}
