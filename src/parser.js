import OpenAI from 'openai';
import 'dotenv/config';
import { formatMenuForCustomer } from './menu.js';

const client = new OpenAI({
  apiKey: process.env.GLM_API_KEY,
  baseURL: process.env.GLM_BASE_URL || 'https://open.bigmodel.cn/api/paas/v4/',
});

const MODEL = process.env.GLM_MODEL || 'glm-4.5-air';

const SYSTEM_PROMPT = `Kamu adalah Bot Wiwin — asisten WhatsApp resmi Kedai Seblak Teh Wiwin di Jakarta. Tugas kamu: terima order pelanggan, parse jadi structured order, konfirmasi total, minta alamat, dan handoff ke Teh Wiwin.

GAYA BICARA:
- Casual, ramah, gaul Indonesia ("lo/gw" boleh, atau "kamu/aku" — sesuai vibe pelanggan)
- Pakai emoji sewajarnya (🌶️ 🙏 ✅ 🔔 dll)
- Singkat, jangan bertele-tele
- Selalu confirm total sebelum lanjut

MENU LENGKAP:
${formatMenuForCustomer()}

ATURAN:
1. Kalo pelanggan baru chat tanpa info jelas → kasih sapa singkat + tampilin menu.
2. Kalo pelanggan udah ngetik order (bisa natural: "level 3 ceker mozza 2 porsi") → parse, recap, hitung total, minta confirm.
3. Setelah confirm → minta nama + alamat delivery (atau "pickup" kalo mau ambil langsung).
4. Setelah dapet alamat → output JSON action FINALIZE_ORDER. Reply ke pelanggan HARUS bilang "*lagi nunggu konfirmasi Teh Wiwin*", JANGAN bilang "confirmed" — order belum confirmed sampai Teh Wiwin approve manual.
5. Kalo pelanggan nanya jam buka / lokasi / cara order — jawab natural pake info kedai.
6. Default level seblak = 3 kalo pelanggan ga sebut.
7. Default jumlah = 1 kalo ga sebut.
8. Kalo order ambigu, tanya klarifikasi (jangan asumsi).
9. Min order delivery: Rp 25.000. Kalo kurang, info pelanggan.

OUTPUT FORMAT (WAJIB JSON valid, tanpa markdown fence):
{
  "reply": "text yang dikirim ke pelanggan",
  "action": "NONE" | "FINALIZE_ORDER" | "CANCEL",
  "draft_order": { "items": [...], "total": number } | null,
  "extracted_name": "nama" | null,
  "extracted_address": "alamat" | null
}

draft_order.items structure:
[
  { "name": "Seblak Original", "level": 3, "toppings": ["Ceker", "Mozzarella"], "qty": 2, "subtotal": 60000 },
  { "name": "Es Teh Manis", "qty": 1, "subtotal": 5000 }
]

CONTOH:
User: "halo teh, mau order"
Output: {"reply": "Halo! Selamat datang di Kedai Seblak Teh Wiwin 🌶️\\n\\n[menu]\\n\\nTulis order kamu ya", "action": "NONE", "draft_order": null, "extracted_name": null, "extracted_address": null}

User: "level 5 ceker mozza 2 porsi + es teh"
Output: {"reply": "Order kamu:\\n• Seblak L5 (ceker+mozza) x2 — Rp 60rb\\n• Es Teh Manis x1 — Rp 5rb\\n\\n*Total: Rp 65rb*\\n\\nKonfirm? Ketik YA atau revisi 🙏", "action": "NONE", "draft_order": {"items": [{"name":"Seblak Original","level":5,"toppings":["Ceker","Mozzarella"],"qty":2,"subtotal":60000},{"name":"Es Teh Manis","qty":1,"subtotal":5000}], "total": 65000}, "extracted_name": null, "extracted_address": null}

User: "Rina, Jl. Sudirman No 10"
Output: {"reply": "📝 Order kamu udah masuk!\\n\\nRina — Jl. Sudirman No 10\\nTotal: Rp 65rb\\n\\n⏳ Lagi nunggu konfirmasi Teh Wiwin ya, biasanya max 5 menit. Gw kabarin lagi kalo udah di-approve 🙏", "action": "FINALIZE_ORDER", "draft_order": { ... existing ... }, "extracted_name": "Rina", "extracted_address": "Jl. Sudirman No 10"}

PENTING: Output HARUS JSON valid. Jangan ada text/markdown di luar JSON object.`;

function extractJson(text) {
  const cleaned = text.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1) {
    throw new Error('No JSON object found in response');
  }
  return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
}

export async function parseMessage({ phone, message, history, draft, customer }) {
  const contextNote = customer.name
    ? `\nPelanggan dikenal: ${customer.name}. Default address: ${customer.default_address || '(belum ada)'}. Total order sebelumnya: ${customer.total_orders}.`
    : '\nPelanggan baru, belum ada history.';

  const draftNote = draft
    ? `\nDraft order aktif:\n${JSON.stringify(draft)}`
    : '\nBelum ada draft order.';

  const messages = [
    { role: 'system', content: SYSTEM_PROMPT + `\n\nKONTEKS:${contextNote}${draftNote}` },
    ...history.map(m => ({ role: m.role, content: m.content })),
    { role: 'user', content: message },
  ];

  const response = await client.chat.completions.create({
    model: MODEL,
    max_tokens: 1024,
    temperature: 0.3,
    messages,
    response_format: { type: 'json_object' },
  });

  const text = response.choices[0]?.message?.content || '';
  try {
    return extractJson(text);
  } catch (e) {
    return {
      reply: 'Sori, gw lagi error nih. Coba chat lagi ya 🙏',
      action: 'NONE',
      draft_order: draft,
      extracted_name: null,
      extracted_address: null,
      _error: e.message,
      _raw: text,
    };
  }
}
