import {
  Nunito_700Bold,
  Nunito_800ExtraBold,
  Nunito_900Black,
} from '@expo-google-fonts/nunito';
import { useFonts } from 'expo-font';

/** Memuat Nunito, font bulat dan tebal ala Duolingo, untuk judul dan isi. Mengembalikan true saat siap. */
export function useAppFonts(): boolean {
  const [loaded, error] = useFonts({
    Nunito_700Bold,
    Nunito_800ExtraBold,
    Nunito_900Black,
  });
  // Jika font gagal dimuat, tetap lanjut dengan font sistem daripada menahan aplikasi.
  return loaded || error != null;
}
