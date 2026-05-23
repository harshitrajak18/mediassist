import makeWASocket, { useMultiFileAuthState, DisconnectReason, fetchLatestWaWebVersion } from '@whiskeysockets/baileys';
import { Boom } from '@hapi/boom';
import qrcode from 'qrcode-terminal';
import express from 'express';
import pino from 'pino';

const app = express();
app.use(express.json());

let sock = null;
let isConnected = false;

async function connectWhatsApp() {
    const { state, saveCreds } = await useMultiFileAuthState('./session');
    const { version } = await fetchLatestWaWebVersion();

    sock = makeWASocket({
        version,
        auth: state,
        printQRInTerminal: false,
        browser: ['Clinic Bot', 'Chrome', '1.0.0'],
        connectTimeoutMs: 60000,
        keepAliveIntervalMs: 30000,
        logger: pino({ level: 'silent' }),
        mobile: false,
        generateHighQualityLinkPreview: false,
        defaultQueryTimeoutMs: 60000,
    });

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect, qr } = update;

        if (qr) {
            console.log('\n📱 SCAN THIS QR CODE WITH YOUR WHATSAPP:\n');
            qrcode.generate(qr, { small: true });
            console.log('\nOpen WhatsApp → Settings → Linked Devices → Link a Device\n');
        }

        if (connection === 'open') {
            isConnected = true;
            console.log('\n✅ WhatsApp Connected Successfully!\n');
        }

        if (connection === 'close') {
            isConnected = false;
            const statusCode = new Boom(lastDisconnect?.error)?.output?.statusCode;
            const loggedOut = statusCode === DisconnectReason.loggedOut;

            console.log(`\n⚠️ Connection closed (status: ${statusCode})`);

            if (loggedOut) {
                console.log('📱 Session expired. Delete ./session folder and restart to scan QR again.\n');
            } else {
                console.log('🔄 Reconnecting in 5 seconds...\n');
                setTimeout(() => connectWhatsApp(), 5000);
            }
        }
    });

    sock.ev.on('error', (err) => {
        console.error('WebSocket error:', err.message);
    });
}

// ── Send Message Endpoint ─────────────────────────────────────────
app.post('/send', async (req, res) => {
    const { phone, message } = req.body;

    if (!phone || !message) {
        return res.status(400).json({
            error: 'Both "phone" and "message" are required'
        });
    }

    if (!sock || !isConnected) {
        return res.status(503).json({
            error: 'WhatsApp not connected. Please scan QR code first.'
        });
    }

    try {
        const cleanPhone = phone.replace(/[^0-9]/g, '');
        const jid = `${cleanPhone}@s.whatsapp.net`;

        await sock.sendMessage(jid, { text: message });
        console.log(`✅ Message sent to ${cleanPhone}`);
        res.json({ success: true, to: cleanPhone });

    } catch (err) {
        console.error('❌ Send failed:', err.message);
        res.status(500).json({ error: err.message });
    }
});

// ── Health Check Endpoint ─────────────────────────────────────────
app.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        whatsapp_connected: isConnected,
        uptime: process.uptime()
    });
});

// ── Start Server ──────────────────────────────────────────────────
const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
    console.log(`\n🚀 WhatsApp Service running on http://localhost:${PORT}`);
    console.log(`📱 Health check: http://localhost:${PORT}/health`);
    console.log('💬 Connecting to WhatsApp...\n');
});

connectWhatsApp();