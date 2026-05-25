import { parseMessage } from './parser.js';
import {
  getOrCreateCustomer,
  updateCustomer,
  saveOrder,
  getConversation,
  saveConversation,
  clearConversation,
} from './db.js';
import { isOpen, closedMessage } from './hours.js';
import { formatOrderNotification, notifyTehWiwin } from './notify.js';

export async function handleIncomingMessage(sock, { phone, jid, message, fromMe, isTehWiwin }) {
  if (fromMe) return;

  if (isTehWiwin) {
    return handleTehWiwinReply(sock, jid, message);
  }

  if (!isOpen()) {
    await sock.sendMessage(jid, { text: closedMessage() });
    return;
  }

  const customer = getOrCreateCustomer(phone);
  const convo = getConversation(phone);

  const result = await parseMessage({
    phone,
    message,
    history: convo.history,
    draft: convo.draft,
    customer,
  });

  const newHistory = [
    ...convo.history,
    { role: 'user', content: message },
    { role: 'assistant', content: JSON.stringify({ reply: result.reply, action: result.action }) },
  ];

  await sock.sendMessage(jid, { text: result.reply });

  if (result.action === 'FINALIZE_ORDER' && result.draft_order) {
    if (result.extracted_name) {
      updateCustomer(phone, { name: result.extracted_name });
    }

    const orderId = saveOrder({
      phone,
      items: result.draft_order.items,
      total: result.draft_order.total,
      address: result.extracted_address || customer.default_address,
      notes: null,
    });

    const updatedCustomer = getOrCreateCustomer(phone);
    const notifMsg = formatOrderNotification({
      orderId,
      customer: updatedCustomer,
      items: result.draft_order.items,
      total: result.draft_order.total,
      address: result.extracted_address || updatedCustomer.default_address,
      phone,
      notes: null,
    });
    await notifyTehWiwin(sock, notifMsg);

    clearConversation(phone);
  } else {
    saveConversation(phone, {
      state: result.action === 'CANCEL' ? 'INIT' : 'ACTIVE',
      draft: result.draft_order,
      history: newHistory,
    });
  }
}

async function handleTehWiwinReply(sock, tehWiwinJid, message) {
  const raw = message.trim();
  const upperLine = raw.toUpperCase();

  // Match "YA #5 optional notes" or "TOLAK #5 optional reason"
  const confirmMatch = raw.match(/^(?:YA|ya|Ya)\s*#?(\d+)\s*(.*)$/);
  const rejectMatch = raw.match(/^(?:TOLAK|tolak|Tolak)\s*#?(\d+)\s*(.*)$/);
  const helpMatch = upperLine === 'HELP' || upperLine === 'BANTUAN';

  if (helpMatch) {
    await sock.sendMessage(tehWiwinJid, {
      text: `🤖 *Cara Pakai Bot Wiwin*\n\nKalo ada notif order baru, bales:\n\n✅ *YA #N* — confirm order\n   Contoh: \`YA #5\`\n   Bisa tambahin catatan: \`YA #5 estimasi 1 jam ya lagi rame\`\n\n❌ *TOLAK #N <alasan>* — reject order\n   Contoh: \`TOLAK #5 bahan ceker abis\`\n   Alasan auto di-forward ke pelanggan.\n\nGw bakal auto-kabarin pelanggannya. Tinggal masak dehh 🍳`,
    });
    return;
  }

  if (!confirmMatch && !rejectMatch) {
    await sock.sendMessage(tehWiwinJid, {
      text: `Hmm Teh, gw cuma ngerti format:\n\n✅ *YA #N* — confirm (boleh tambah catatan)\n❌ *TOLAK #N <alasan>* — reject dengan alasan\n\nContoh:\n• \`YA #5\`\n• \`YA #5 estimasi 1 jam lagi rame\`\n• \`TOLAK #5 bahan ceker abis\`\n\nKetik *HELP* buat panduan.`,
    });
    return;
  }

  if (confirmMatch) {
    const orderId = parseInt(confirmMatch[1], 10);
    const note = confirmMatch[2].trim();
    const { default: db } = await import('./db.js');
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);

    if (!order) {
      await sock.sendMessage(tehWiwinJid, { text: `⚠️  Order #${orderId} ga ketemu di database.` });
      return;
    }
    if (order.status === 'confirmed') {
      await sock.sendMessage(tehWiwinJid, { text: `ℹ️  Order #${orderId} udah confirmed sebelumnya.` });
      return;
    }
    if (order.status === 'rejected') {
      await sock.sendMessage(tehWiwinJid, { text: `⚠️  Order #${orderId} udah di-tolak sebelumnya.` });
      return;
    }

    db.prepare("UPDATE orders SET status = 'confirmed', notes = ? WHERE id = ?").run(note || null, orderId);

    const customerJid = await resolveCustomerJid(sock, order.customer_phone);
    const customerMsg = note
      ? `✅ Pesananmu udah dikonfirmasi Teh Wiwin!\n\nLagi dimasak sekarang 🍳\n\n📝 Pesan dari Teh Wiwin:\n_"${note}"_`
      : `✅ Pesananmu udah dikonfirmasi Teh Wiwin!\n\nLagi dimasak sekarang 🍳\nEstimasi ready 30-45 menit ya 🙏`;
    await sock.sendMessage(customerJid, { text: customerMsg });

    await sock.sendMessage(tehWiwinJid, {
      text: `✅ Order #${orderId} di-confirm.${note ? `\n📝 Catatan "${note}" udah diteruskan ke pelanggan.` : ''}\n\nPelanggan udah dikabarin 👌`,
    });
  } else if (rejectMatch) {
    const orderId = parseInt(rejectMatch[1], 10);
    const reason = rejectMatch[2].trim();
    const { default: db } = await import('./db.js');
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);

    if (!order) {
      await sock.sendMessage(tehWiwinJid, { text: `⚠️  Order #${orderId} ga ketemu di database.` });
      return;
    }
    if (order.status === 'rejected') {
      await sock.sendMessage(tehWiwinJid, { text: `ℹ️  Order #${orderId} udah di-tolak sebelumnya.` });
      return;
    }
    if (order.status === 'confirmed') {
      await sock.sendMessage(tehWiwinJid, { text: `⚠️  Order #${orderId} udah confirmed, ga bisa di-tolak. Hubungi pelanggan manual.` });
      return;
    }

    db.prepare("UPDATE orders SET status = 'rejected', notes = ? WHERE id = ?").run(reason || null, orderId);

    const customerJid = await resolveCustomerJid(sock, order.customer_phone);
    const customerMsg = reason
      ? `🙏 Sori banget, Teh Wiwin lagi ga bisa take order ini.\n\n📝 Alasan:\n_"${reason}"_\n\nCoba order lagi nanti ya 🙏`
      : `🙏 Sori banget, Teh Wiwin lagi ga bisa take order ini.\n\nCoba order lagi nanti ya, atau tanya ada slot lain di jam berapa.`;
    await sock.sendMessage(customerJid, { text: customerMsg });

    await sock.sendMessage(tehWiwinJid, {
      text: `❌ Order #${orderId} di-tolak.${reason ? `\n📝 Alasan "${reason}" udah diteruskan ke pelanggan.` : ' (no reason)'}\n\nPelanggan udah dikabarin.`,
    });
  }
}

async function resolveCustomerJid(sock, phone) {
  // Phone bisa berupa real phone number atau @lid identifier
  // Coba @s.whatsapp.net dulu, kalo ga bisa fallback @lid
  if (phone.length > 13) {
    // Likely @lid identifier (lid biasanya 15+ digit)
    return `${phone}@lid`;
  }
  return `${phone}@s.whatsapp.net`;
}
