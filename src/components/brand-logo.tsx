import { Image } from 'expo-image';
import { View } from 'react-native';

const LOGO = require('@/assets/brand/fullyfilled-logo.svg');

/** Kanvas file SVG dan batas gambar sebenarnya di dalamnya (diukur dengan getBBox). */
const CANVAS = { w: 997, h: 319 } as const;
const ART = { x: 53, y: 52.6, w: 895.8, h: 221.9 } as const;

/**
 * Logo tulisan FullyFilled dari assets/brand. Ruang kosong di sekeliling gambar dipotong,
 * jadi `height` adalah tinggi huruf sebenarnya dan lebarnya mengikuti rasio logo.
 */
export function BrandLogo({ height = 32 }: { height?: number }) {
  const scale = height / ART.h;
  return (
    <View
      accessibilityLabel="FullyFilled"
      accessibilityRole="image"
      accessible
      style={{ width: ART.w * scale, height, overflow: 'hidden' }}
    >
      <Image
        contentFit="fill"
        source={LOGO}
        style={{
          position: 'absolute',
          left: -ART.x * scale,
          top: -ART.y * scale,
          width: CANVAS.w * scale,
          height: CANVAS.h * scale,
        }}
      />
    </View>
  );
}
