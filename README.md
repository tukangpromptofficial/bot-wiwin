# Bot Wiwin

WhatsApp order bot untuk **Kedai Seblak Teh Wiwin** — powered by OpenClaw.

## Apa yang Bot Lakuin

- Auto-greeting + tampilin menu ke pelanggan baru
- Parse order natural language (Indonesia, casual): "level 5 ceker mozza 2 porsi"
- Hitung total + konfirmasi sama pelanggan
- Collect nama + alamat delivery
- Forward order ke WhatsApp pribadi Teh Wiwin
- Teh Wiwin tinggal bales "YA #123" buat confirm — pelanggan auto-dapet update
- Record customer ke SQLite (buat segmentasi ke depan)
- Auto-reply "lagi tutup" di luar jam operasional

## Tech Stack

- **Node.js 20+**
- **[Baileys](https://github.com/WhiskeySockets/Baileys)** — WhatsApp Web protocol
- **[Anthropic SDK](https://docs.anthropic.com)** — Claude Haiku 4.5 untuk parsing natural language + reply
- **better-sqlite3** — storage (customer, order, conversation state)

## Setup

```bash
# 1. Install deps
npm install

# 2. Copy env template, isi API key + nomor Teh Wiwin
cp .env.example .env
# edit .env, isi ANTHROPIC_API_KEY dan TEH_WIWIN_NUMBER

# 3. Run bot
npm start
```

Pertama kali run, bot akan tampilin QR code di terminal. Scan pake WhatsApp di nomor baru (Settings → Linked Devices → Link a Device).

Setelah scan, bot connected & ready listen pesan. Auth disimpen di `data/auth/` — gausa scan ulang kecuali session expired.

## Folder Structure

```
bot-wiwin/
├── src/
│   ├── index.js        # Entry point
│   ├── wa.js           # Baileys WhatsApp connection
│   ├── handler.js      # Routing pesan masuk
│   ├── parser.js       # Claude API integration (parse + reply)
│   ├── menu.js         # Menu data + formatter
│   ├── hours.js        # Cek jam operasional
│   ├── notify.js       # Format notif ke Teh Wiwin
│   └── db.js           # SQLite ops
├── data/               # Auto-created (auth + DB) — gitignored
├── .env.example
└── package.json
```

## Cara Pakai (untuk Teh Wiwin)

Setelah bot live di nomor baru, Teh Wiwin tinggal:
1. Pelanggan chat ke nomor bot
2. Bot otomatis bales, tangkep order, konfirmasi
3. Saat order siap di-confirm, Teh Wiwin dapet notif di WA pribadi:
   ```
   🔔 ORDER BARU #5
   Rina — Jl. Sudirman No 10
   • Seblak L5 (ceker+mozza) x2
   • Es Teh Manis x1
   TOTAL: Rp 65.000
   Bales YA #5 buat confirm
   ```
4. Teh Wiwin bales `YA #5` → bot auto-update pelanggan
5. Atau `TOLAK #5` kalo lagi ga bisa take order

## Roadmap (Future Episodes)

- Ep 3: Stock alert + auto-order supplier
- Ep 4: Daily revenue dashboard
- Ep 5: Customer segmentation (VIP detection, dormant follow-up)
- Ep 6: Personalized promo broadcast
- Ep 7: Voice order (transcribe + parse)

---

Part of **Special Project #001 — Business Efficiency**.
