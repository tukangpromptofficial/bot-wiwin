export const MENU = {
  base: {
    'seblak_original': { name: 'Seblak Original', price: 15000 },
  },
  toppings: {
    'ceker': { name: 'Ceker ayam', price: 8000 },
    'ayam_suwir': { name: 'Ayam suwir', price: 8000 },
    'tulang_ayam': { name: 'Tulang ayam', price: 7000 },
    'mozza': { name: 'Mozzarella', price: 7000, aliases: ['keju', 'cheese'] },
    'bakso': { name: 'Bakso sapi', price: 5000 },
    'sosis': { name: 'Sosis', price: 5000 },
    'telur': { name: 'Telur', price: 4000, aliases: ['telor'] },
    'mie': { name: 'Mie', price: 4000, aliases: ['mi'] },
    'makaroni': { name: 'Makaroni', price: 3000, aliases: ['macaroni'] },
    'sayur_extra': { name: 'Sayur extra', price: 3000 },
  },
  addons: {
    'nasi': { name: 'Nasi putih', price: 5000 },
    'kerupuk_extra': { name: 'Kerupuk extra', price: 3000 },
  },
  drinks: {
    'es_lemon_tea': { name: 'Es Lemon Tea', price: 8000 },
    'es_jeruk': { name: 'Es Jeruk Peras', price: 7000 },
    'es_teh_manis': { name: 'Es Teh Manis', price: 5000 },
    'es_teh_tawar': { name: 'Es Teh Tawar', price: 4000 },
    'air_mineral': { name: 'Air Mineral', price: 4000 },
  },
  packages: {
    'paket_ceker': {
      name: 'Paket Ceker',
      contents: ['Seblak Original', 'Ceker', 'Es Teh Manis'],
      price: 25000,
    },
    'paket_mozza': {
      name: 'Paket Mozza',
      contents: ['Seblak Original', 'Mozzarella', 'Bakso', 'Es Teh Manis'],
      price: 30000,
    },
    'paket_kenyang': {
      name: 'Paket Kenyang',
      contents: ['Seblak Original', 'Nasi', 'Ceker', 'Telur', 'Es Teh Manis'],
      price: 35000,
    },
  },
};

export const SPICE_LEVELS = {
  1: 'Level 1 — ga pedas (1 cabe)',
  2: 'Level 2 — pedas tipis (3 cabe)',
  3: 'Level 3 — pedas standar (5 cabe)',
  4: 'Level 4 — pedas mantap (8 cabe)',
  5: 'Level 5 — pedas dewa (12+ cabe)',
};

export function formatMenuForCustomer() {
  return `📋 *MENU KEDAI SEBLAK TEH WIWIN*

🍜 *Seblak Original* — Rp 15rb
Level 1-5 (harga sama, beda pedasnya)

🥩 *Topping:*
• Ceker — Rp 8rb
• Ayam suwir — Rp 8rb
• Tulang ayam — Rp 7rb
• Mozzarella/Keju — Rp 7rb
• Bakso — Rp 5rb
• Sosis — Rp 5rb
• Telur — Rp 4rb
• Mie — Rp 4rb
• Makaroni — Rp 3rb
• Sayur extra — Rp 3rb

🍚 *Add-on:*
• Nasi — Rp 5rb
• Kerupuk extra — Rp 3rb

🥤 *Minuman:*
• Es Lemon Tea — Rp 8rb
• Es Jeruk Peras — Rp 7rb
• Es Teh Manis — Rp 5rb
• Es Teh Tawar — Rp 4rb
• Air Mineral — Rp 4rb

📦 *Paket Hemat:*
• Paket Ceker (Seblak + Ceker + Es Teh) — Rp 25rb
• Paket Mozza (Seblak + Mozza + Bakso + Es Teh) — Rp 30rb
• Paket Kenyang (Seblak + Nasi + Ceker + Telur + Es Teh) — Rp 35rb

Tulis order kamu, contoh:
"level 3, ceker mozza, 1 porsi + es teh"`;
}
