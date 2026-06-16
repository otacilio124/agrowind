export const CROP_OPTIONS = [
  { value: "soja", label: "Soja", emoji: "🌱" },
  { value: "milho", label: "Milho", emoji: "🌽" },
  { value: "algodao", label: "Algodão", emoji: "☁️" },
  { value: "cafe", label: "Café", emoji: "☕" },
  { value: "cana", label: "Cana-de-açúcar", emoji: "🎋" },
  { value: "trigo", label: "Trigo", emoji: "🌾" },
  { value: "arroz", label: "Arroz", emoji: "🍚" },
  { value: "feijao", label: "Feijão", emoji: "🫘" },
  { value: "sorgo", label: "Sorgo", emoji: "🌿" },
  { value: "girassol", label: "Girassol", emoji: "🌻" },
  { value: "pastagem", label: "Pastagem", emoji: "🐄" },
  { value: "outro", label: "Outro", emoji: "📍" },
];

export function cropEmoji(crop) {
  return CROP_OPTIONS.find((option) => option.value === crop)?.emoji ?? "📍";
}
