import 'dotenv/config';

const TEH_WIWIN = process.env.TEH_WIWIN_NUMBER;

export function formatOrderNotification({ orderId, customer, items, total, address, phone, notes }) {
  const itemsList = items.map(i => {
    const toppings = i.toppings?.length ? ` (${i.toppings.join(' + ')})` : '';
    const level = i.level ? ` L${i.level}` : '';
    const qty = i.qty > 1 ? ` x${i.qty}` : '';
    return `• ${i.name}${level}${toppings}${qty} — Rp ${(i.subtotal / 1000).toFixed(0)}rb`;
  }).join('\n');

  return `🔔 *ORDER BARU #${orderId}*

*${customer.name || 'Pelanggan baru'}*
📱 ${phone}
📍 ${address}

ITEMS:
${itemsList}

*TOTAL: Rp ${total.toLocaleString('id-ID')}*
${notes ? `\n📝 Catatan: ${notes}` : ''}

Status: PENDING
Bales:
✅ *YA #${orderId}* — confirm (atau *YA #${orderId} <catatan>*)
❌ *TOLAK #${orderId} <alasan>* — reject, alasan diteruskan ke pelanggan`;
}

export async function notifyTehWiwin(sock, message) {
  if (!TEH_WIWIN) {
    console.warn('[notify] TEH_WIWIN_NUMBER not set, skipping notification');
    return;
  }
  const jid = `${TEH_WIWIN}@s.whatsapp.net`;
  await sock.sendMessage(jid, { text: message });
}
