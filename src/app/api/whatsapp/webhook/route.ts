import { NextRequest, NextResponse } from 'next/server';
import {
    handleIncomingWhatsAppMessage,
    sendWhatsAppText,
    verifyMetaSignature,
} from '@/lib/whatsapp-bot';

export const dynamic = 'force-dynamic';

/**
 * GET /api/whatsapp/webhook
 * Meta WhatsApp Cloud API webhook verification handshake.
 */
export async function GET(req: NextRequest) {
    const { searchParams } = new URL(req.url);
    const mode = searchParams.get('hub.mode');
    const token = searchParams.get('hub.verify_token');
    const challenge = searchParams.get('hub.challenge');

    const expectedToken = process.env.WHATSAPP_VERIFY_TOKEN;

    if (mode === 'subscribe' && expectedToken && token === expectedToken && challenge) {
        return new NextResponse(challenge, {
            status: 200,
            headers: { 'Content-Type': 'text/plain' },
        });
    }

    return NextResponse.json({ error: 'Webhook verification failed' }, { status: 403 });
}

/**
 * POST /api/whatsapp/webhook
 * Receives incoming WhatsApp messages from Meta Cloud API, queries Supabase,
 * and replies back to the sender.
 */
export async function POST(req: NextRequest) {
    const rawBody = await req.text();
    const signature = req.headers.get('x-hub-signature-256');

    if (!verifyMetaSignature(rawBody, signature)) {
        return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 401 });
    }

    try {
        const payload = JSON.parse(rawBody);

        if (payload?.object !== 'whatsapp_business_account') {
            return NextResponse.json({ status: 'ignored' }, { status: 200 });
        }

        const entries = Array.isArray(payload.entry) ? payload.entry : [];
        for (const entry of entries) {
            const changes = Array.isArray(entry.changes) ? entry.changes : [];
            for (const change of changes) {
                const value = change?.value;
                const messages = Array.isArray(value?.messages) ? value.messages : [];

                for (const message of messages) {
                    const from = message?.from;
                    if (!from) continue;

                    const textBody =
                        message?.type === 'text'
                            ? message.text?.body
                            : message?.type === 'interactive'
                              ? message.interactive?.button_reply?.title || message.interactive?.list_reply?.title
                              : '';

                    if (!textBody) continue;

                    const reply = await handleIncomingWhatsAppMessage(from, textBody);
                    await sendWhatsAppText(from, reply);
                }
            }
        }

        return NextResponse.json({ status: 'ok' }, { status: 200 });
    } catch (err: any) {
        console.error('[WhatsApp Webhook] Processing error:', err?.message || err);
        // Always return 200 to prevent Meta webhook retry storms on malformed payloads
        return NextResponse.json({ status: 'received' }, { status: 200 });
    }
}
