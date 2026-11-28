/**
 * Geometri 20 pose Nyam, sama dengan komponen "Nyam" di Figma. Koordinat memakai kanvas
 * viewBox "-10 -14 230 190". Nyam menghadap kanan.
 */
import type { NyamMood } from '@/components/nyam/types';

export const VIEW = { minX: -10, minY: -14, width: 230, height: 190 } as const;
export const INK = '#2A1608';
export const SEGMENT_RADIUS = 28;

export type Shape =
  | { kind: 'path'; d: string; stroke?: string; strokeWidth?: number; fill?: string }
  | { kind: 'circle'; x: number; y: number; r: number; fill: string }
  | {
      kind: 'ellipse';
      x: number;
      y: number;
      rx: number;
      ry: number;
      fill: string;
      fillOpacity?: number;
      stroke?: string;
      strokeWidth?: number;
    }
  | {
      kind: 'rect';
      x: number;
      y: number;
      width: number;
      height: number;
      radius: number;
      fill: string;
    };

export type Point = readonly [number, number];

export type Eyes = 'open' | 'happy' | 'wink' | 'closed' | 'heart' | 'sad' | 'wide' | 'uneven';
export type Mouth = 'smile' | 'open' | 'big' | 'frown' | 'flat' | 'o' | 'O' | 'chew' | 'wavy';

export type Pose = {
  head: Point;
  tilt: number;
  /** Ruas badan, dimulai dari yang paling dekat dengan kepala. */
  segments: readonly Point[];
  /** Antena belakang lalu depan: batang dan ujung bulatnya. */
  antennae: readonly { d: string; tip: Point }[];
  armBack: string;
  armFront: string;
  hands: readonly [Point, Point];
  legs: readonly string[];
  eyes: Eyes;
  mouth: Mouth;
  look: Point;
  /** Aksesori yang menempel di kepala (topi, ikat kepala). */
  headProp: readonly Shape[];
  /** Benda yang dipegang tangan depan. */
  handProp: readonly Shape[];
  /** Latar depan yang tidak ikut bergerak (tebing untuk mengintip). */
  foreground: readonly Shape[];
  fx: readonly Shape[];
  /** 0 = tanpa bayangan. */
  shadow: number;
  /** Bayangan turun saat badan melayang. */
  airborne: boolean;
};

const line = (d: string, strokeWidth = 4, stroke: string = INK): Shape => ({
  kind: 'path',
  d,
  stroke,
  strokeWidth,
});
const area = (d: string, fill: string): Shape => ({ kind: 'path', d, fill });
const dot = (x: number, y: number, r: number, fill: string): Shape => ({
  kind: 'circle',
  x,
  y,
  r,
  fill,
});
const star = (x: number, y: number, r: number, fill = '#FFC93C') =>
  area(
    `M${x} ${y - r}L${x + r * 0.3} ${y - r * 0.3}L${x + r} ${y}L${x + r * 0.3} ${y + r * 0.3}L${x} ${y + r}L${x - r * 0.3} ${y + r * 0.3}L${x - r} ${y}L${x - r * 0.3} ${y - r * 0.3}Z`,
    fill,
  );
export const heartPath = (x: number, y: number, s: number) =>
  `M${x} ${y + s * 0.9}C${x - s * 1.5} ${y - s * 0.1} ${x - s * 0.7} ${y - s * 1.2} ${x} ${y - s * 0.35}C${x + s * 0.7} ${y - s * 1.2} ${x + s * 1.5} ${y - s * 0.1} ${x} ${y + s * 0.9}Z`;
const heart = (x: number, y: number, s: number, fill = '#FF5C7A') => area(heartPath(x, y, s), fill);
const drop = (x: number, y: number) =>
  area(
    `M${x} ${y}C${x + 5} ${y + 8} ${x + 5} ${y + 14} ${x} ${y + 16}C${x - 5} ${y + 14} ${x - 5} ${y + 8} ${x} ${y}Z`,
    '#7FD0F7',
  );

const BASE: Pose = {
  head: [132, 82],
  tilt: 0,
  segments: [
    [92, 106],
    [63, 106],
    [34, 106],
  ],
  antennae: [
    { d: 'M118 43C115 31 112 25 106 23', tip: [106, 23] },
    { d: 'M146 42C149 30 157 24 165 23', tip: [165, 23] },
  ],
  armBack: 'M97 97C85 102 81 111 83 120',
  armFront: 'M163 98C175 104 180 113 177 122',
  hands: [
    [83, 121],
    [177, 123],
  ],
  legs: [
    'M146 122L148 146L157 147',
    'M118 121L116 146L125 147',
    'M92 131L92 147L99 147',
    'M63 131L63 147L70 147',
    'M34 131L34 147L41 147',
  ],
  eyes: 'open',
  mouth: 'smile',
  look: [0, 0],
  headProp: [],
  handProp: [],
  foreground: [],
  fx: [],
  shadow: 1,
  airborne: false,
};

const airborne: Partial<Pose> = {
  segments: [
    [94, 112],
    [68, 125],
    [41, 132],
  ],
  antennae: [
    { d: 'M118 43C114 28 106 20 98 20', tip: [98, 20] },
    { d: 'M146 42C151 27 159 19 169 19', tip: [169, 19] },
  ],
  legs: [
    'M146 122L160 140L169 138',
    'M118 122L106 140L115 138',
    'M94 137L98 152L105 151',
    'M66 149L65 163L72 162',
    'M39 155L33 166L40 167',
  ],
  armBack: 'M96 90C82 82 77 68 80 54',
  armFront: 'M168 90C182 82 188 68 185 54',
  hands: [
    [80, 52],
    [185, 52],
  ],
  eyes: 'happy',
  mouth: 'big',
  shadow: 0.55,
  airborne: true,
};

const droopy: Partial<Pose> = {
  head: [132, 89],
  tilt: -6,
  segments: [
    [92, 108],
    [63, 108],
    [34, 108],
  ],
  antennae: [
    { d: 'M117 50C108 39 94 42 89 54', tip: [89, 54] },
    { d: 'M146 49C156 39 170 42 175 55', tip: [175, 55] },
  ],
  armBack: 'M99 106C91 114 90 124 92 134',
  armFront: 'M165 107C172 115 173 125 171 135',
  hands: [
    [92, 135],
    [171, 136],
  ],
  legs: [
    'M146 129L146 146L154 147',
    'M118 128L118 146L126 147',
    'M92 133L92 147L99 147',
    'M63 133L63 147L70 147',
    'M34 133L34 147L41 147',
  ],
};

const pose = (...parts: Partial<Pose>[]): Pose => Object.assign({}, BASE, ...parts);

export const POSES: Record<NyamMood, Pose> = {
  idle: pose(),
  wave: pose({
    tilt: 5,
    mouth: 'open',
    armFront: 'M168 90C184 84 191 71 189 56',
    hands: [
      [83, 121],
      [189, 54],
    ],
    fx: [
      line('M198 44C202 49 202 56 199 62', 3.4, '#FFB020'),
      line('M204 37C210 46 210 58 205 67', 3, '#FFCB66'),
    ],
  }),
  happy: pose({
    eyes: 'happy',
    mouth: 'open',
    armBack: 'M99 98C87 96 82 88 87 79',
    armFront: 'M164 99C176 97 181 89 176 80',
    hands: [
      [87, 78],
      [176, 79],
    ],
    antennae: [
      { d: 'M118 43C112 29 104 25 97 27', tip: [97, 27] },
      { d: 'M146 42C152 28 160 24 168 26', tip: [168, 26] },
    ],
  }),
  walk: pose({
    head: [136, 82],
    tilt: 5,
    look: [2, 0],
    antennae: [
      { d: 'M122 43C119 31 116 25 110 23', tip: [110, 23] },
      { d: 'M150 42C153 30 161 24 169 23', tip: [169, 23] },
    ],
    armBack: 'M101 97C94 108 84 110 77 104',
    armFront: 'M170 94C182 92 189 100 189 109',
    hands: [
      [76, 103],
      [189, 110],
    ],
    segments: [
      [97, 104],
      [70, 100],
      [42, 105],
    ],
    legs: [
      'M150 121L160 146L169 147',
      'M124 123L114 144L123 146',
      'M97 129L99 146L106 147',
      'M71 125L74 143L81 144',
      'M42 130L38 147L45 147',
    ],
    fx: [line('M4 90H15', 3.4, '#FFB37A'), line('M6 104H14', 3.4, '#FFB37A')],
  }),
  run: pose({
    head: [140, 80],
    tilt: 12,
    eyes: 'happy',
    mouth: 'open',
    segments: [
      [101, 100],
      [72, 106],
      [43, 98],
    ],
    antennae: [
      { d: 'M126 41C114 31 102 30 94 36', tip: [94, 36] },
      { d: 'M154 40C148 28 136 23 124 24', tip: [124, 24] },
    ],
    armBack: 'M105 95C92 90 80 94 74 84',
    armFront: 'M173 96C184 104 194 100 197 90',
    hands: [
      [73, 82],
      [198, 88],
    ],
    legs: [
      'M154 119L176 138L184 134',
      'M128 121L108 138L100 132',
      'M101 125L112 144L119 142',
      'M72 131L58 144L52 140',
      'M43 123L28 133L24 128',
    ],
    fx: [
      line('M0 72H20', 3.4, '#FFB37A'),
      line('M4 120H18', 3.4, '#FFB37A'),
      line('M2 138H12', 3.4, '#FFB37A'),
    ],
  }),
  jump: pose(airborne, { fx: [star(66, 34, 9), star(200, 40, 10), star(204, 100, 6)] }),
  cheer: pose(airborne, {
    headProp: [
      area('M118 41L136 4L152 40C140 36 128 37 118 41Z', '#18924A'),
      dot(136, 4, 5, '#FFC93C'),
      line('M126 26L146 24', 3, '#BBF7D0'),
    ],
    fx: [
      area('M30 30h10v6H30z', '#4CC3F0'),
      area('M58 8h6v10h-6z', '#FF5C7A'),
      area('M196 22h10v6h-10z', '#FFC93C'),
      area('M20 66h6v9h-6z', '#22C55E'),
      dot(204, 66, 4, '#4CC3F0'),
      dot(78, 22, 4, '#FFC93C'),
      star(14, 44, 7),
    ],
  }),
  sad: pose(droopy, { eyes: 'sad', mouth: 'frown', fx: [drop(186, 58)] }),
  thinking: pose({
    tilt: -6,
    look: [-3, -4],
    mouth: 'flat',
    armFront: 'M165 98C172 120 156 126 140 118',
    hands: [
      [83, 121],
      [139, 117],
    ],
    fx: [dot(78, 52, 3.5, '#FFB020'), dot(65, 39, 5, '#FFB020'), dot(47, 24, 7, '#FFB020')],
  }),
  pointing: pose({
    tilt: 3,
    eyes: 'wink',
    mouth: 'open',
    armFront: 'M170 94C184 94 194 88 202 78',
    hands: [
      [83, 121],
      [203, 77],
    ],
  }),
  eating: pose({
    eyes: 'happy',
    mouth: 'chew',
    armBack: 'M101 104C112 122 140 128 160 118',
    armFront: 'M170 96C192 100 196 114 186 118',
    hands: [
      [161, 117],
      [185, 117],
    ],
    handProp: [
      area('M156 117C158 97 178 91 194 98C192 116 174 125 156 117Z', '#4CBB5A'),
      line('M158 116C170 111 180 105 190 100', 2, '#2E8B3E'),
    ],
    fx: [
      dot(199, 96, 2.6, '#4CBB5A'),
      dot(193, 86, 1.8, '#4CBB5A'),
      dot(203, 108, 2, '#4CBB5A'),
    ],
  }),
  sleeping: pose(droopy, {
    tilt: -10,
    eyes: 'closed',
    mouth: 'o',
    fx: [
      line('M178 46H190L178 59H190', 3.4, '#38BDF8'),
      line('M192 24H201L192 34H201', 3, '#7DD3FC'),
      line('M202 8H208L202 15H208', 2.4, '#BAE6FD'),
    ],
  }),
  surprised: pose({
    eyes: 'wide',
    mouth: 'O',
    antennae: [
      { d: 'M118 43C116 28 114 20 110 15', tip: [110, 15] },
      { d: 'M146 42C148 27 152 19 158 14', tip: [158, 14] },
    ],
    armBack: 'M97 94C84 90 76 82 76 72',
    armFront: 'M167 94C180 90 188 82 188 72',
    hands: [
      [76, 70],
      [188, 70],
    ],
    fx: [
      line('M196 22V38', 4.4, '#FF7A59'),
      dot(196, 47, 2.8, '#FF7A59'),
      line('M207 30V42', 3.6, '#FF7A59'),
      dot(207, 50, 2.3, '#FF7A59'),
    ],
  }),
  love: pose({
    eyes: 'heart',
    mouth: 'open',
    armBack: 'M101 105C116 122 130 118 134 110',
    armFront: 'M166 104C160 122 146 118 142 110',
    hands: [
      [134, 109],
      [142, 109],
    ],
    fx: [heart(78, 38, 9), heart(60, 60, 6, '#FF8FA3'), heart(198, 34, 7)],
  }),
  searching: pose({
    look: [3, 1],
    armFront: 'M168 100C182 112 192 112 196 104',
    hands: [
      [83, 121],
      [196, 104],
    ],
    handProp: [
      line('M193 100L184 90', 7, '#0F766E'),
      {
        kind: 'ellipse',
        x: 171,
        y: 76,
        rx: 19,
        ry: 19,
        fill: '#DDF6FA',
        fillOpacity: 0.45,
        stroke: '#14B8A6',
        strokeWidth: 5,
      },
      { kind: 'ellipse', x: 170, y: 77, rx: 8, ry: 11, fill: INK },
      dot(167, 72.5, 2.8, '#FFFFFF'),
      line('M160 66C163 61 168 59 173 60', 2.4, '#FFFFFF'),
    ],
  }),
  workout: pose({
    eyes: 'happy',
    mouth: 'open',
    armFront: 'M168 92C184 90 192 78 190 62',
    hands: [
      [83, 121],
      [190, 60],
    ],
    headProp: [area('M98 56C116 46 150 44 170 56L168 63C148 53 118 54 100 63Z', '#18924A')],
    handProp: [
      line('M176 56H206', 4.4, '#334155'),
      area('M174 46h7v20h-7z', '#475569'),
      area('M201 46h7v20h-7z', '#475569'),
      area('M168 50h6v12h-6z', '#64748B'),
      area('M208 50h6v12h-6z', '#64748B'),
    ],
    fx: [drop(92, 40), drop(80, 60)],
  }),
  drinking: pose({
    eyes: 'closed',
    mouth: 'o',
    armFront: 'M167 102C180 116 190 114 188 104',
    hands: [
      [83, 121],
      [188, 104],
    ],
    handProp: [
      area('M174 86H198L195 114H177Z', '#E2F5FD'),
      area('M175.5 96H196.5L195 112H177Z', '#4CC3F0'),
      line('M174 86H198L195 114H177Z', 2.4, '#2B9BC4'),
      line('M182 98L158 98', 3.6, '#FF5C7A'),
    ],
    fx: [drop(205, 72)],
  }),
  cooking: pose({
    eyes: 'happy',
    mouth: 'open',
    armFront: 'M167 102C178 112 186 112 190 108',
    hands: [
      [83, 121],
      [190, 108],
    ],
    headProp: [
      area(
        'M112 42C100 40 98 24 112 22C112 8 134 4 140 16C152 6 170 14 162 28C174 34 164 46 154 42Z',
        '#FFFFFF',
      ),
      line(
        'M112 42C100 40 98 24 112 22C112 8 134 4 140 16C152 6 170 14 162 28C174 34 164 46 154 42',
        2,
        '#D6DEE6',
      ),
      area('M114 38H154V48H114Z', '#FFFFFF'),
      line('M114 48H154', 2, '#D6DEE6'),
    ],
    handProp: [
      line('M190 108L204 108', 5, '#475569'),
      area('M168 86C168 82 214 82 214 86C212 98 172 98 168 86Z', '#334155'),
      dot(184, 85, 6, '#FFF4D1'),
      dot(184, 85, 2.8, '#FFC93C'),
      dot(200, 84, 4, '#4CBB5A'),
    ],
    fx: [
      line('M182 74C178 68 186 66 182 60', 2.4, '#CBD5E1'),
      line('M198 72C194 66 202 64 198 58', 2.4, '#CBD5E1'),
    ],
  }),
  confused: pose({
    tilt: 9,
    eyes: 'uneven',
    mouth: 'wavy',
    armBack: 'M97 94C84 94 76 88 76 78',
    hands: [
      [76, 76],
      [177, 123],
    ],
    fx: [
      line('M188 28C188 18 205 18 204 28C204 35 196 35 196 43', 4, '#38BDF8'),
      dot(196, 52, 2.8, '#38BDF8'),
      line('M74 26C74 19 86 19 85 27C85 32 80 32 80 38', 3, '#7DD3FC'),
      dot(80, 45, 2.2, '#7DD3FC'),
    ],
  }),
  peek: pose({
    head: [110, 118],
    segments: [],
    antennae: [
      { d: 'M96 79C93 67 90 61 84 59', tip: [84, 59] },
      { d: 'M124 78C127 66 135 60 143 59', tip: [143, 59] },
    ],
    armBack: 'M74 132L66 124',
    armFront: 'M150 130L160 124',
    hands: [
      [70, 128],
      [156, 128],
    ],
    legs: [],
    shadow: 0,
    foreground: [
      { kind: 'rect', x: -10, y: 128, width: 230, height: 48, radius: 18, fill: '#BBF7D0' },
      dot(70, 128, 7, INK),
      dot(156, 128, 7, INK),
    ],
  }),
};
