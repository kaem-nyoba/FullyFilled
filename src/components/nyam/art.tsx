/**
 * Potongan vektor Nyam. Setiap lapisan digambar di kanvas yang sama sehingga tinggal ditumpuk.
 * Pencahayaan hanya satu arah: kiri atas.
 */
import { memo, useId, type ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Circle, Defs, Ellipse, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { heartPath, INK, VIEW, type Pose, type Point, type Shape } from '@/components/nyam/poses';

const BLUSH = '#FF7A66';

export function Layer({ children }: { children: ReactNode }) {
  return (
    <Svg
      height="100%"
      style={StyleSheet.absoluteFill}
      viewBox={`${VIEW.minX} ${VIEW.minY} ${VIEW.width} ${VIEW.height}`}
      width="100%"
    >
      {children}
    </Svg>
  );
}

/** Gradasi badan. Id dibuat unik karena di web id SVG berlaku untuk seluruh dokumen. */
function useOrbGradient() {
  const id = `nyam-orb-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const defs = (
    <Defs>
      <RadialGradient cx="36%" cy="28%" id={id} r="78%">
        <Stop offset="0" stopColor="#FFC25C" />
        <Stop offset="0.45" stopColor="#FF9A26" />
        <Stop offset="0.8" stopColor="#FA7A0F" />
        <Stop offset="1" stopColor="#E35D03" />
      </RadialGradient>
    </Defs>
  );
  return { fill: `url(#${id})`, defs };
}

export function Shapes({ shapes }: { shapes: readonly Shape[] }) {
  return (
    <>
      {shapes.map((shape, index) => {
        if (shape.kind === 'path') {
          return (
            <Path
              d={shape.d}
              fill={shape.fill ?? 'none'}
              key={index}
              stroke={shape.stroke}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={shape.strokeWidth}
            />
          );
        }
        if (shape.kind === 'circle') {
          return <Circle cx={shape.x} cy={shape.y} fill={shape.fill} key={index} r={shape.r} />;
        }
        if (shape.kind === 'ellipse') {
          return (
            <Ellipse
              cx={shape.x}
              cy={shape.y}
              fill={shape.fill}
              fillOpacity={shape.fillOpacity}
              key={index}
              rx={shape.rx}
              ry={shape.ry}
              stroke={shape.stroke}
              strokeWidth={shape.strokeWidth}
            />
          );
        }
        return (
          <Rect
            fill={shape.fill}
            height={shape.height}
            key={index}
            rx={shape.radius}
            width={shape.width}
            x={shape.x}
            y={shape.y}
          />
        );
      })}
    </>
  );
}

const limb = (d: string, width = 4) => (
  <Path
    d={d}
    fill="none"
    stroke={INK}
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={width}
  />
);

export const GroundShadow = memo(function GroundShadow({ airborne }: { airborne: boolean }) {
  const id = `nyam-ground-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <Layer>
      <Defs>
        <RadialGradient cx="50%" cy="50%" id={id} r="50%">
          <Stop offset="0" stopColor="#3B1C05" stopOpacity={0.22} />
          <Stop offset="1" stopColor="#3B1C05" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Ellipse cx={92} cy={airborne ? 160 : 149} fill={`url(#${id})`} rx={88} ry={7} />
    </Layer>
  );
});

export const Limb = memo(function Limb({ d, hand }: { d: string; hand?: Point }) {
  return (
    <Layer>
      {limb(d)}
      {hand ? <Circle cx={hand[0]} cy={hand[1]} fill={INK} r={4.4} /> : null}
    </Layer>
  );
});

export const Ball = memo(function Ball({ x, y, r }: { x: number; y: number; r: number }) {
  const orb = useOrbGradient();
  return (
    <Layer>
      {orb.defs}
      <Circle cx={x} cy={y} fill={orb.fill} r={r} />
    </Layer>
  );
});

export const Antenna = memo(function Antenna({ d, tip }: { d: string; tip: Point }) {
  const orb = useOrbGradient();
  return (
    <Layer>
      {orb.defs}
      {limb(d, 3.6)}
      <Circle cx={tip[0]} cy={tip[1]} fill={orb.fill} r={7} />
    </Layer>
  );
});

export const Skull = memo(function Skull({ head }: { head: Point }) {
  const orb = useOrbGradient();
  const gloss = `nyam-gloss-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const [x, y] = head;
  return (
    <Layer>
      {orb.defs}
      <Defs>
        <RadialGradient cx="50%" cy="50%" id={gloss} r="50%">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.55} />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Ellipse cx={x} cy={y} fill={orb.fill} rx={43} ry={42} />
      <Ellipse cx={x - 16} cy={y - 25} fill={`url(#${gloss})`} rx={17} ry={10} />
    </Layer>
  );
});

export const eyeCenter = (pose: Pose): Point => [
  pose.head[0] + 7,
  pose.head[1] + (pose.eyes === 'sad' ? 3 : -1),
];

export const Eyes = memo(function Eyes({ pose }: { pose: Pose }) {
  const [hx] = pose.head;
  const y = eyeCenter(pose)[1];
  const [lookX, lookY] = pose.look;

  return (
    <Layer>
      {[hx - 6, hx + 20].map((x, index) => {
        const back = index === 0;
        if (pose.eyes === 'happy' || (pose.eyes === 'wink' && !back)) {
          return (
            <Path
              d={`M${x - 7} ${y + 3}Q${x} ${y - 8} ${x + 7} ${y + 3}`}
              fill="none"
              key={x}
              stroke={INK}
              strokeLinecap="round"
              strokeWidth={4.4}
            />
          );
        }
        if (pose.eyes === 'closed') {
          return (
            <Path
              d={`M${x - 7} ${y}Q${x} ${y + 8} ${x + 7} ${y}`}
              fill="none"
              key={x}
              stroke={INK}
              strokeLinecap="round"
              strokeWidth={3.8}
            />
          );
        }
        if (pose.eyes === 'heart') {
          return <Path d={heartPath(x, y, 7.5)} fill="#FF5C7A" key={x} />;
        }

        let rx = 6;
        let ry = 8.4;
        if (pose.eyes === 'sad') [rx, ry] = [5.2, 6.2];
        if (pose.eyes === 'wide') [rx, ry] = [7.6, 10];
        if (pose.eyes === 'uneven') [rx, ry] = back ? [4.6, 5.6] : [6.8, 9];

        const brow =
          pose.eyes === 'sad'
            ? back
              ? `M${x - 8} ${y - 9}L${x + 4} ${y - 14}`
              : `M${x - 4} ${y - 14}L${x + 8} ${y - 9}`
            : pose.eyes === 'uneven'
              ? back
                ? `M${x - 6} ${y - 10}H${x + 5}`
                : `M${x - 6} ${y - 17}L${x + 7} ${y - 14}`
              : null;

        return [
          <Ellipse cx={x + lookX} cy={y + lookY} fill={INK} key={`ball-${x}`} rx={rx} ry={ry} />,
          <Circle
            cx={x + lookX - 1.9}
            cy={y + lookY - 3}
            fill="#FFFFFF"
            key={`glint-${x}`}
            r={2.1}
          />,
          brow ? (
            <Path d={brow} key={`brow-${x}`} stroke={INK} strokeLinecap="round" strokeWidth={3} />
          ) : null,
        ];
      })}
    </Layer>
  );
});

export const mouthCenter = (pose: Pose): Point => [pose.head[0] + 8, pose.head[1] + 15];

export const MouthShape = memo(function MouthShape({ pose }: { pose: Pose }) {
  const [x, y] = mouthCenter(pose);
  const stroke = (d: string) => (
    <Path d={d} fill="none" stroke={INK} strokeLinecap="round" strokeWidth={3} />
  );
  const tongue = (top: number, w: number, h: number) => (
    <Path
      d={`M${x - w} ${top + h}Q${x} ${top - 1} ${x + w} ${top + h}Q${x + w * 0.6} ${top + h + 4.4} ${x} ${top + h + 4.4}Q${x - w * 0.6} ${top + h + 4.4} ${x - w} ${top + h}Z`}
      fill={BLUSH}
    />
  );

  return (
    <Layer>
      {pose.mouth === 'smile' ? stroke(`M${x - 8} ${y}Q${x} ${y + 8} ${x + 8} ${y}`) : null}
      {pose.mouth === 'frown' ? stroke(`M${x - 7} ${y + 7}Q${x} ${y} ${x + 7} ${y + 7}`) : null}
      {pose.mouth === 'flat' ? stroke(`M${x - 5} ${y + 4}Q${x + 1} ${y + 2} ${x + 7} ${y + 4}`) : null}
      {pose.mouth === 'wavy'
        ? stroke(
            `M${x - 9} ${y + 4}Q${x - 4.5} ${y - 1} ${x} ${y + 4}Q${x + 4.5} ${y + 9} ${x + 9} ${y + 4}`,
          )
        : null}
      {pose.mouth === 'open' ? (
        <>
          <Path
            d={`M${x - 9} ${y - 1}Q${x} ${y + 1} ${x + 9} ${y - 1}Q${x + 8} ${y + 13} ${x} ${y + 13}Q${x - 8} ${y + 13} ${x - 9} ${y - 1}Z`}
            fill={INK}
          />
          {tongue(y + 6, 5, 2)}
        </>
      ) : null}
      {pose.mouth === 'big' ? (
        <>
          <Path
            d={`M${x - 12} ${y - 2}Q${x} ${y + 1} ${x + 12} ${y - 2}Q${x + 11} ${y + 17} ${x} ${y + 17}Q${x - 11} ${y + 17} ${x - 12} ${y - 2}Z`}
            fill={INK}
          />
          {tongue(y + 7, 7, 4.5)}
        </>
      ) : null}
      {pose.mouth === 'o' ? <Ellipse cx={x} cy={y + 4} fill={INK} rx={3.6} ry={4.4} /> : null}
      {pose.mouth === 'O' ? (
        <>
          <Ellipse cx={x} cy={y + 6} fill={INK} rx={7} ry={9} />
          <Ellipse cx={x} cy={y + 11} fill={BLUSH} rx={4} ry={2.6} />
        </>
      ) : null}
      {pose.mouth === 'chew' ? (
        <Path
          d={`M${x - 8} ${y}Q${x} ${y + 14} ${x + 8} ${y}Q${x} ${y + 4} ${x - 8} ${y}Z`}
          fill={INK}
        />
      ) : null}
    </Layer>
  );
});

export const Prop = memo(function Prop({ shapes }: { shapes: readonly Shape[] }) {
  if (shapes.length === 0) return null;
  return (
    <Layer>
      <Shapes shapes={shapes} />
    </Layer>
  );
});
