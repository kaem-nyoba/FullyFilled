import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useDerivedValue,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import * as Art from '@/components/nyam/art';
import { computeMotion, type Motion } from '@/components/nyam/motion';
import { POSES, SEGMENT_RADIUS, VIEW, type Point } from '@/components/nyam/poses';
import { NYAM_LABELS, type NyamProps } from '@/components/nyam/types';

const CELEBRATE_MS = 1400;

type Transform = {
  x?: number;
  y?: number;
  rotate?: number;
  scaleX?: number;
  scaleY?: number;
  opacity?: number;
};

type BoneProps = {
  motion: SharedValue<Motion>;
  /** Piksel per satuan SVG. */
  unit: number;
  /** Sendi tempat bagian ini berputar, dalam koordinat SVG. */
  pivot?: Point;
  /** Worklet: transformasi bagian ini pada frame sekarang. */
  move: (m: Motion) => Transform;
  children: ReactNode;
};

/** Satu "tulang": lapisan seukuran kanvas yang bergerak terhadap sendinya. */
function Bone({ motion, unit, pivot = [92, 100], move, children }: BoneProps) {
  const style = useAnimatedStyle(() => {
    const t = move(motion.value);
    return {
      opacity: t.opacity ?? 1,
      transform: [
        { translateX: (t.x ?? 0) * unit },
        { translateY: (t.y ?? 0) * unit },
        { rotate: `${t.rotate ?? 0}deg` },
        { scaleX: t.scaleX ?? 1 },
        { scaleY: t.scaleY ?? 1 },
      ],
    };
  });

  return (
    <Animated.View
      style={[
        StyleSheet.absoluteFill,
        {
          transformOrigin: [(pivot[0] - VIEW.minX) * unit, (pivot[1] - VIEW.minY) * unit, 0],
        },
        style,
      ]}
    >
      {children}
    </Animated.View>
  );
}

/** Titik pertama sebuah path ("M118 43C...") dipakai sebagai sendinya. */
function startOf(d: string): Point {
  const match = /^M\s*(-?[\d.]+)[ ,]+(-?[\d.]+)/.exec(d);
  return match ? [Number(match[1]), Number(match[2])] : [92, 100];
}

/**
 * Nyam si ulat sebagai rig: tiap bagian tubuh bergerak sendiri di UI thread, seperti bone di
 * Rive, tanpa file eksternal dan tetap jalan di Expo Go.
 */
export function NyamRig({ mood = 'idle', width = 160, celebrateKey, testID }: NyamProps) {
  const pose = POSES[mood];
  const reduceMotion = useReducedMotion();
  const unit = width / VIEW.width;
  const height = VIEW.height * unit;

  const time = useSharedValue(0);
  const celebrate = useSharedValue(-1);
  const pop = useSharedValue(1);

  const clock = useFrameCallback((frame) => {
    'worklet';
    time.value += (frame.timeSincePreviousFrame ?? 16) / 1000;
  }, false);

  // Hanya bergerak saat layarnya terlihat, supaya layar di belakang tidak membebani HP.
  useFocusEffect(
    useCallback(() => {
      clock.setActive(!reduceMotion);
      return () => clock.setActive(false);
    }, [clock, reduceMotion]),
  );

  // Ganti pose terasa seperti "membal", bukan sekadar bertukar gambar.
  useEffect(() => {
    if (reduceMotion) return;
    pop.set(
      withSequence(
        withTiming(0.93, { duration: 90, easing: Easing.out(Easing.quad) }),
        withSpring(1, { damping: 9, stiffness: 190 }),
      ),
    );
  }, [mood, reduceMotion, pop]);

  useEffect(() => {
    if (celebrateKey === undefined || reduceMotion) return;
    celebrate.set(0);
    celebrate.set(withTiming(1, { duration: CELEBRATE_MS, easing: Easing.linear }));
  }, [celebrateKey, reduceMotion, celebrate]);

  const motion = useDerivedValue(() => computeMotion(mood, time.value, celebrate.value), [mood]);

  const popStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  const bone = { motion, unit };
  const [hx, hy] = pose.head;

  return (
    <View
      accessibilityLabel={NYAM_LABELS[mood]}
      accessibilityRole="image"
      accessible
      style={{ width, height }}
      testID={testID}
    >
      <Animated.View style={[StyleSheet.absoluteFill, popStyle]}>
        {pose.shadow > 0 ? (
          <Bone
            {...bone}
            move={(m) => {
              'worklet';
              const s = m.shadowScale * pose.shadow;
              return { scaleX: s, scaleY: s };
            }}
            pivot={[92, pose.airborne ? 160 : 149]}
          >
            <Art.GroundShadow airborne={pose.airborne} />
          </Bone>
        ) : null}

        {/* Seluruh badan: lompat dan squash berporos di telapak kaki. */}
        <Bone
          {...bone}
          move={(m) => {
            'worklet';
            return {
              y: m.rootY + (pose.airborne ? -14 : 0),
              rotate: m.rootRotate,
              scaleX: m.rootScaleX,
              scaleY: m.rootScaleY,
            };
          }}
          pivot={[110, 147]}
        >
          {pose.legs.map((d, index) => (
            <Bone
              {...bone}
              key={`leg-${index}`}
              move={(m) => {
                'worklet';
                // Kaki ruas ikut naik bersama ruasnya.
                return {
                  y: index > 1 ? m.segmentY[index - 2] : 0,
                  rotate: m.legRotate[index],
                };
              }}
              pivot={startOf(d)}
            >
              <Art.Limb d={d} />
            </Bone>
          ))}

          {/* Digambar dari ekor ke depan supaya ruas depan menutupi yang di belakang. */}
          {pose.segments
            .map((point, index) => ({ point, index }))
            .reverse()
            .map(({ point, index }) => (
              <Bone
                {...bone}
                key={`segment-${index}`}
                move={(m) => {
                  'worklet';
                  return { y: m.segmentY[index] };
                }}
              >
                <Art.Ball r={SEGMENT_RADIUS} x={point[0]} y={point[1]} />
              </Bone>
            ))}

          {/* Kepala berputar di leher; antena, mata, mulut, dan topi ikut sebagai anaknya. */}
          <Bone
            {...bone}
            move={(m) => {
              'worklet';
              return { y: m.headY, rotate: pose.tilt + m.headRotate };
            }}
            pivot={[hx, hy + 30]}
          >
            {pose.antennae.map((antenna, index) => (
              <Bone
                {...bone}
                key={`antenna-${index}`}
                move={(m) => {
                  'worklet';
                  return { rotate: index === 0 ? m.antennaBack : m.antennaFront };
                }}
                pivot={startOf(antenna.d)}
              >
                <Art.Antenna d={antenna.d} tip={antenna.tip} />
              </Bone>
            ))}
            <Art.Skull head={pose.head} />
            <Bone
              {...bone}
              move={(m) => {
                'worklet';
                return { scaleY: pose.eyes === 'open' || pose.eyes === 'wide' ? m.eyeScaleY : 1 };
              }}
              pivot={Art.eyeCenter(pose)}
            >
              <Art.Eyes pose={pose} />
            </Bone>
            <Bone
              {...bone}
              move={(m) => {
                'worklet';
                return { scaleY: m.mouthScale };
              }}
              pivot={Art.mouthCenter(pose)}
            >
              <Art.MouthShape pose={pose} />
            </Bone>
            <Art.Prop shapes={pose.headProp} />
          </Bone>

          <Bone
            {...bone}
            move={(m) => {
              'worklet';
              return { rotate: m.armBack };
            }}
            pivot={startOf(pose.armBack)}
          >
            <Art.Limb d={pose.armBack} hand={pose.hands[0]} />
          </Bone>
          {/* Benda yang dipegang menjadi anak lengan depan supaya ikut bergerak. */}
          <Bone
            {...bone}
            move={(m) => {
              'worklet';
              return { rotate: m.armFront };
            }}
            pivot={startOf(pose.armFront)}
          >
            <Art.Limb d={pose.armFront} hand={pose.hands[1]} />
            <Art.Prop shapes={pose.handProp} />
          </Bone>
        </Bone>

        <Art.Prop shapes={pose.foreground} />

        {pose.fx.length > 0 ? (
          <Bone
            {...bone}
            move={(m) => {
              'worklet';
              return { y: m.fxY, opacity: m.fxOpacity, scaleX: m.fxScale, scaleY: m.fxScale };
            }}
            pivot={[110, 70]}
          >
            <Art.Prop shapes={pose.fx} />
          </Bone>
        ) : null}
      </Animated.View>
    </View>
  );
}
