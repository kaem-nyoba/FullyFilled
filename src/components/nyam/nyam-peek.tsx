import {
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  type ComponentRef,
  type Ref,
} from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, G, Path, RadialGradient, Stop } from 'react-native-svg';

import { INK } from '@/components/nyam/poses';

export type NyamPeekHandle = {
  /** Arahkan mata ke titik layar (koordinat jendela, mis. `pageX`/`pageY` sebuah sentuhan). */
  lookAt: (x: number, y: number) => void;
  /** Kembali ke pandangan diam: melirik ke atas. */
  relax: () => void;
};

type NyamPeekProps = {
  width: number;
  ref?: Ref<NyamPeekHandle>;
  testID?: string;
};

/** Kanvas kepala (satuan viewBox): lebar 400, tinggi 248. */
const VIEW_W = 400;
const HEAD_H = 248;
/** Ruang di atas kepala untuk antena (satuan viewBox). */
const ANTENNA_H = 92;
/** Batang antena dari pangkal di kepala sampai ke bola ujungnya, plus posisi bolanya. */
const ANTENNAE = [
  { d: 'M150 16 C 144 -20, 128 -46, 112 -66', base: { x: 150, y: 16 }, tip: { x: 108, y: -72 } },
  { d: 'M250 16 C 256 -20, 272 -46, 288 -66', base: { x: 250, y: 16 }, tip: { x: 292, y: -72 } },
] as const;
/**
 * Goyangan antena saat diam: kecil (±5°) dan pelan, dengan tempo kiri dan kanan berbeda supaya
 * tidak bergerak serempak seperti mesin. Sine in-out karena ini gerak bolak-balik terus-menerus.
 */
const SWAY = [
  { amp: 5, duration: 1900 },
  { amp: 5, duration: 2300 },
] as const;
const SWAY_EASE = Easing.inOut(Easing.sin);
/** Pantulan "boing" saat layar disentuh: ada sentakan, jadi spring boleh memantul. */
const BOING = { dampingRatio: 0.3, duration: 900 } as const;
const TIP_R = 14;
/** Kepala berbentuk lingkaran (satuan viewBox), puncaknya tepat di bawah tepi atas kanvas. */
const HEAD = { cx: 200, cy: 178, r: 172 } as const;
/** Posisi mata, sebagai pecahan lebar dan tinggi kepala. */
const EYES = [
  { x: 0.33, y: 0.5 },
  { x: 0.67, y: 0.5 },
] as const;
const EYE_W = 0.22;
const EYE_H = 0.24;
const PUPIL = 0.5;
/**
 * Lirikan mengikuti sentuhan: spring tanpa pantulan (tidak ada momentum dari jari), cukup cepat
 * supaya terasa langsung menanggapi. Spring juga bisa dibelokkan di tengah jalan.
 */
const LOOK_SPRING = { duration: 320, dampingRatio: 1 } as const;
const BLINK_CLOSE = { duration: 70, easing: Easing.bezier(0.23, 1, 0.32, 1) } as const;
const BLINK_OPEN = { duration: 130, easing: Easing.bezier(0.23, 1, 0.32, 1) } as const;

/** Satu antena di lapisannya sendiri, berputar dari pangkalnya di kepala. */
function Antenna({
  antenna,
  width,
  height,
  scale,
  gradientId,
  rotation,
}: {
  antenna: (typeof ANTENNAE)[number];
  width: number;
  height: number;
  scale: number;
  gradientId: string;
  rotation: SharedValue<number>;
}) {
  const spin = useAnimatedStyle(() => ({ transform: [{ rotate: `${rotation.value}deg` }] }));
  const origin = `${antenna.base.x * scale}px ${(antenna.base.y + ANTENNA_H) * scale}px`;
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: origin }, spin]}>
      <Svg height={height} viewBox={`0 ${-ANTENNA_H} ${VIEW_W} ${HEAD_H + ANTENNA_H}`} width={width}>
        <Defs>
          <RadialGradient cx="35%" cy="30%" id={gradientId} r="75%">
            <Stop offset="0" stopColor="#FFC25C" />
            <Stop offset="0.55" stopColor="#FF9A26" />
            <Stop offset="1" stopColor="#FA7A0F" />
          </RadialGradient>
        </Defs>
        <G>
          <Path d={antenna.d} fill="none" stroke={INK} strokeLinecap="round" strokeWidth={6} />
          <Circle cx={antenna.tip.x} cy={antenna.tip.y} fill={`url(#${gradientId})`} r={TIP_R} />
          <Ellipse
            cx={antenna.tip.x - 4}
            cy={antenna.tip.y - 5}
            fill="#FFFFFF"
            opacity={0.45}
            rx={5}
            ry={3}
          />
        </G>
      </Svg>
    </Animated.View>
  );
}

function Eye({
  size,
  offsetX,
  offsetY,
  blink,
}: {
  size: { w: number; h: number };
  offsetX: SharedValue<number>;
  offsetY: SharedValue<number>;
  blink: SharedValue<number>;
}) {
  const pupil = size.w * PUPIL;
  const lid = useAnimatedStyle(() => ({ transform: [{ scaleY: blink.value }] }));
  const look = useAnimatedStyle(() => ({
    transform: [{ translateX: offsetX.value }, { translateY: offsetY.value }],
  }));
  return (
    <Animated.View
      style={[styles.eye, { width: size.w, height: size.h, borderRadius: size.w / 2 }, lid]}
    >
      <Animated.View
        style={[{ width: pupil, height: pupil, borderRadius: pupil / 2, backgroundColor: INK }, look]}
      >
        {/* Kilau kecil supaya mata terlihat hidup. */}
        <View
          style={{
            position: 'absolute',
            top: pupil * 0.18,
            left: pupil * 0.22,
            width: pupil * 0.28,
            height: pupil * 0.28,
            borderRadius: pupil,
            backgroundColor: '#FFFFFF',
          }}
        />
      </Animated.View>
    </Animated.View>
  );
}

/**
 * Kepala Nyam (dengan antena) yang mengintip dari bawah. Matanya mengikuti titik yang disentuh
 * pengguna lewat `lookAt`, lalu sesekali berkedip.
 */
export function NyamPeek({ width, ref, testID }: NyamPeekProps) {
  const scale = width / VIEW_W;
  const headHeight = HEAD_H * scale;
  const antennaHeight = ANTENNA_H * scale;
  const eye = { w: width * EYE_W, h: width * EYE_H };
  const maxOffset = (eye.w - eye.w * PUPIL) / 2 - 2;
  const restY = -maxOffset * 0.7;
  const reduceMotion = useReducedMotion();
  const gradientId = `nyam-peek-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  const box = useRef<ComponentRef<typeof View>>(null);
  const leftX = useSharedValue(0);
  const leftY = useSharedValue(restY);
  const rightX = useSharedValue(0);
  const rightY = useSharedValue(restY);
  const blink = useSharedValue(1);
  const swayLeft = useSharedValue(0);
  const swayRight = useSharedValue(0);
  const boing = useSharedValue(0);
  // Antena kanan bercermin dengan kiri, jadi pantulannya membuka ke luar bersamaan.
  const leftRotation = useDerivedValue(() => swayLeft.value - boing.value);
  const rightRotation = useDerivedValue(() => swayRight.value + boing.value);

  // Selalu mulai dari posisi yang sedang tampil, jadi sentuhan beruntun tidak membuat mata melompat.
  const move = (sx: SharedValue<number>, sy: SharedValue<number>, x: number, y: number) => {
    sx.set(reduceMotion ? x : withSpring(x, LOOK_SPRING));
    sy.set(reduceMotion ? y : withSpring(y, LOOK_SPRING));
  };

  useImperativeHandle(ref, () => ({
    lookAt: (x, y) => {
      // Sentuhan membuat antena tersentak lalu memantul; spring melanjutkan dari posisi sekarang.
      if (!reduceMotion) boing.set(withSpring(0, { ...BOING, velocity: 220 }));
      box.current?.measureInWindow((left, top) => {
        const pairs = [
          [leftX, leftY],
          [rightX, rightY],
        ] as const;
        EYES.forEach((spot, index) => {
          const dx = x - (left + width * spot.x);
          const dy = y - (top + antennaHeight + headHeight * spot.y);
          const distance = Math.hypot(dx, dy) || 1;
          // Titik yang dekat dengan mata membuat lirikan lebih kecil.
          const reach = Math.min(1, distance / 90) * maxOffset;
          const [sx, sy] = pairs[index];
          move(sx, sy, (dx / distance) * reach, (dy / distance) * reach);
        });
      });
    },
    relax: () => {
      move(leftX, leftY, 0, restY);
      move(rightX, rightY, 0, restY);
    },
  }));

  // Goyangan diam: mulai dari -amp lalu bolak-balik ke +amp tanpa henti.
  useEffect(() => {
    if (reduceMotion) return;
    const pairs = [swayLeft, swayRight] as const;
    pairs.forEach((value, index) => {
      const { amp, duration } = SWAY[index];
      const sign = index === 0 ? -1 : 1;
      value.set(
        withSequence(
          withTiming(sign * amp, { duration: duration / 2, easing: SWAY_EASE }),
          withRepeat(withTiming(-sign * amp, { duration, easing: SWAY_EASE }), -1, true),
        ),
      );
    });
    return () => pairs.forEach((value) => value.set(0));
  }, [reduceMotion, swayLeft, swayRight]);

  // Kedip setiap 3–6 detik. Dimatikan bila pengguna memilih kurangi gerakan.
  useEffect(() => {
    if (reduceMotion) return;
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      timer = setTimeout(
        () => {
          blink.set(withSequence(withTiming(0.1, BLINK_CLOSE), withTiming(1, BLINK_OPEN)));
          schedule();
        },
        3000 + Math.random() * 3000,
      );
    };
    schedule();
    return () => clearTimeout(timer);
  }, [reduceMotion, blink]);

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      ref={box}
      style={{ width, height: antennaHeight + headHeight }}
      testID={testID}
    >
      {/* Antena di lapisan terpisah di belakang kepala, supaya bisa bergoyang dari pangkalnya. */}
      {ANTENNAE.map((antenna, index) => (
        <Antenna
          antenna={antenna}
          gradientId={`${gradientId}-tip${index}`}
          height={antennaHeight + headHeight}
          key={antenna.tip.x}
          rotation={index === 0 ? leftRotation : rightRotation}
          scale={scale}
          width={width}
        />
      ))}
      <Svg
        height={antennaHeight + headHeight}
        style={StyleSheet.absoluteFill}
        viewBox={`0 ${-ANTENNA_H} ${VIEW_W} ${HEAD_H + ANTENNA_H}`}
        width={width}
      >
        <Defs>
          {/* Warna dan arah cahaya sama dengan badan Nyam: kiri atas. */}
          <RadialGradient cx="34%" cy="22%" id={gradientId} r="80%">
            <Stop offset="0" stopColor="#FFC25C" />
            <Stop offset="0.45" stopColor="#FF9A26" />
            <Stop offset="0.8" stopColor="#FA7A0F" />
          </RadialGradient>
        </Defs>
        {/* Kepala bulat sempurna; bagian bawahnya tenggelam di balik tepi kartu. */}
        <Circle cx={HEAD.cx} cy={HEAD.cy} fill={`url(#${gradientId})`} r={HEAD.r} />
        <Ellipse cx={138} cy={50} fill="#FFFFFF" opacity={0.35} rx={44} ry={15} />
        <Ellipse cx={108} cy={190} fill="#FF7A66" opacity={0.55} rx={22} ry={12} />
        <Ellipse cx={292} cy={190} fill="#FF7A66" opacity={0.55} rx={22} ry={12} />
        {/* Senyum: mulut terbuka kecil dengan lidah, gaya yang sama dengan Nyam utuh. */}
        <Path d="M172 194 Q200 236 228 194 Q200 204 172 194 Z" fill={INK} />
        <Path d="M186 214 Q200 206 214 214 Q200 226 186 214 Z" fill="#FF8A8A" />
      </Svg>
      {EYES.map((spot, index) => (
        <View
          key={spot.x}
          style={{
            position: 'absolute',
            left: width * spot.x - eye.w / 2,
            top: antennaHeight + headHeight * spot.y - eye.h / 2,
          }}
        >
          <Eye
            blink={blink}
            offsetX={index === 0 ? leftX : rightX}
            offsetY={index === 0 ? leftY : rightY}
            size={eye}
          />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  eye: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
});
