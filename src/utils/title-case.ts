/** Satuan yang tetap huruf kecil agar "3 km" tidak menjadi "3 Km". */
const KEEP_LOWER = new Set(['km', 'kg', 'g', 'mg', 'ml', 'm', 'cm', 'kkal', 'kcal', 'x']);

function capitalizeWord(word: string): string {
  // Email, tautan, dan kata yang sudah diawali angka dibiarkan apa adanya.
  if (word.includes('@') || word.includes('://') || /^[\d+\-.,]/.test(word)) return word;
  const core = word.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '');
  if (KEEP_LOWER.has(core)) return word;
  return word.replace(/\p{L}/u, (letter) => letter.toUpperCase());
}

/** Mengubah teks menjadi Title Case: huruf pertama setiap kata kapital, sisanya tidak diubah. */
export function toTitleCase(text: string): string {
  return text
    .split(/(\s+)/)
    .map((part) => (/^\s+$/.test(part) || part === '' ? part : capitalizeWord(part)))
    .join('');
}
