import {
  default as makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
} from '@whiskeysockets/baileys';
import qrcode from 'qrcode-terminal';
import pino from 'pino';
import { handleIncomingMessage } from './handler.js';

const logger = pino({ level: process.env.LOG_LEVEL || 'info' });

// Resolved Teh Wiwin identifiers (set after connection.open)
export const TEH_WIWIN_IDS = {
  phone: process.env.TEH_WIWIN_NUMBER,
  lid: null,
  jid: null,
};

export async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState('./data/auth');
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    auth: state,
    printQRInTerminal: false,
    logger: pino({ level: 'silent' }),
  });

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect, qr } = update;

    if (qr) {
      console.log('\n📱 SCAN QR CODE INI PAKE WHATSAPP BARU:');
      console.log('   (Settings → Linked Devices → Link a Device)\n');
      qrcode.generate(qr, { small: true });
    }

    if (connection === 'close') {
      const shouldReconnect =
        lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
      logger.warn(`Connection closed. Reconnect: ${shouldReconnect}`);
      if (shouldReconnect) {
        setTimeout(() => startBot(), 3000);
      } else {
        logger.error('Logged out. Hapus folder data/auth lalu re-pair.');
        process.exit(1);
      }
    } else if (connection === 'open') {
      logger.info('✅ Bot Wiwin connected and listening!');

      try {
        const phone = process.env.TEH_WIWIN_NUMBER;
        const results = await sock.onWhatsApp(phone);
        const result = Array.isArray(results) ? results[0] : results;
        if (result && result.exists) {
          TEH_WIWIN_IDS.jid = result.jid;
          TEH_WIWIN_IDS.lid = result.lid ? result.lid.split('@')[0] : null;
          logger.info({
            phone,
            jid: TEH_WIWIN_IDS.jid,
            lid: TEH_WIWIN_IDS.lid,
          }, '✅ Teh Wiwin resolved');
        } else {
          logger.warn({ phone, result }, '⚠️  Teh Wiwin number not found on WhatsApp');
        }
      } catch (err) {
        logger.error({ err: err.message }, 'failed to resolve Teh Wiwin');
      }
    }
  });

  sock.ev.on('messages.upsert', async (event) => {
    const { messages, type } = event;
    logger.info({ count: messages.length, type }, 'messages.upsert event');

    for (const msg of messages) {
      const remoteJid = msg.key?.remoteJid;
      const fromMe = msg.key?.fromMe;
      const hasMessage = !!msg.message;

      logger.info({
        remoteJid,
        fromMe,
        hasMessage,
        messageType: msg.message ? Object.keys(msg.message)[0] : null,
      }, 'message debug');

      if (!msg.message) continue;
      if (fromMe === true) continue;

      if (!remoteJid || remoteJid.endsWith('@g.us') || remoteJid.endsWith('@broadcast')) {
        logger.info({ remoteJid }, 'skipped non-DM');
        continue;
      }

      const phone = remoteJid.split('@')[0].split(':')[0];
      const isLid = remoteJid.endsWith('@lid');

      const text =
        msg.message.conversation ||
        msg.message.extendedTextMessage?.text ||
        msg.message.imageMessage?.caption ||
        msg.message.videoMessage?.caption ||
        '';

      if (!text.trim()) {
        logger.info({ phone }, 'no text body, skipped');
        continue;
      }

      // Check if this is Teh Wiwin (via phone OR resolved @lid)
      const isTehWiwin =
        phone === TEH_WIWIN_IDS.phone ||
        (TEH_WIWIN_IDS.lid && phone === TEH_WIWIN_IDS.lid);

      logger.info({ phone, isLid, isTehWiwin, text }, '✉️  HANDLING MESSAGE');

      try {
        await handleIncomingMessage(sock, {
          phone,
          jid: remoteJid,
          message: text,
          fromMe,
          isTehWiwin,
        });
        logger.info({ phone }, '✅ handler done');
      } catch (err) {
        logger.error({ err: err.message, stack: err.stack }, '❌ handler error');
      }
    }
  });

  return sock;
}
