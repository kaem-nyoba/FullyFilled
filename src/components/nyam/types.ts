/**
 * Kontrak animasi Nyam. Layar hanya bergantung pada tipe ini, bukan pada cara merender,
 * sehingga renderer Rive (.riv) bisa menggantikan rig ini tanpa mengubah layar.
 * Lihat docs/nyam-animation.md.
 */

export type NyamMood =
  | 'idle'
  | 'wave'
  | 'happy'
  | 'walk'
  | 'run'
  | 'jump'
  | 'cheer'
  | 'sad'
  | 'thinking'
  | 'pointing'
  | 'eating'
  | 'sleeping'
  | 'surprised'
  | 'love'
  | 'searching'
  | 'workout'
  | 'drinking'
  | 'cooking'
  | 'confused'
  | 'peek';

export type NyamProps = {
  mood?: NyamMood;
  /** Lebar tampil dalam piksel; tinggi mengikuti rasio kanvas 230 x 190. */
  width?: number;
  /**
   * Memicu lompatan perayaan. Diputar saat komponen pertama tampil dengan nilai ini, dan diputar
   * ulang setiap kali nilainya berubah.
   */
  celebrateKey?: number | string;
  testID?: string;
};

export const NYAM_LABELS: Record<NyamMood, string> = {
  idle: 'Nyam si ulat',
  wave: 'Nyam melambai',
  happy: 'Nyam senang',
  walk: 'Nyam merayap',
  run: 'Nyam berlari',
  jump: 'Nyam melompat',
  cheer: 'Nyam merayakan',
  sad: 'Nyam tampak sedih',
  thinking: 'Nyam sedang berpikir',
  pointing: 'Nyam menunjuk',
  eating: 'Nyam makan daun',
  sleeping: 'Nyam tidur',
  surprised: 'Nyam terkejut',
  love: 'Nyam jatuh hati',
  searching: 'Nyam mencari',
  workout: 'Nyam berolahraga',
  drinking: 'Nyam minum',
  cooking: 'Nyam memasak',
  confused: 'Nyam bingung',
  peek: 'Nyam mengintip',
};
