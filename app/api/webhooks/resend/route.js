import { NextResponse } from 'next/server';
import { Webhook } from 'svix';
import { prisma } from '@/lib/prisma';

export async function POST(request) {
  const secret = process.env.RESEND_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json({ error: 'webhook secret not configured' }, { status: 500 });
  }
  const wh = new Webhook(secret);
  const payload = await request.text();

  let event;
  try {
    event = wh.verify(payload, {
      'svix-id': request.headers.get('svix-id'),
      'svix-timestamp': request.headers.get('svix-timestamp'),
      'svix-signature': request.headers.get('svix-signature'),
    });
  } catch {
    return NextResponse.json({ error: 'invalid signature' }, { status: 400 });
  }

  const { type, data } = event;
  const resendId = data.email_id;
  const eventId = request.headers.get('svix-id');
  const occurredAt = new Date(event.created_at || data.created_at || Date.now());

  const email = await prisma.email.findFirst({ where: { resendId } });
  if (!email) {
    return NextResponse.json({ received: true });
  }

  const statusByEvent = {
    'email.delivered': 'DELIVERED',
    'email.opened': 'OPENED',
    'email.bounced': 'BOUNCED',
    'email.complained': 'COMPLAINED',
  };
  const timestampsByEvent = {
    'email.sent': { sentAt: occurredAt },
    'email.delivered': { deliveredAt: occurredAt },
    'email.opened': { openedAt: occurredAt },
    'email.clicked': { clickedAt: occurredAt },
    'email.bounced': { bouncedAt: occurredAt },
    'email.complained': { complainedAt: occurredAt },
    'email.delivery_delayed': { delayedAt: occurredAt },
  };

  // Svix can retry deliveries. Store each webhook once, while retaining the
  // original payload for audit/debugging and updating the email's summary.
  if (eventId) {
    const storedEvent = await prisma.emailEvent.upsert({
      where: { providerEventId: eventId },
      update: {},
      create: {
        providerEventId: eventId,
        type,
        occurredAt,
        payload: event,
        emailId: email.id,
      },
    });

    if (storedEvent.emailId !== email.id) {
      return NextResponse.json({ received: true });
    }
  }

  await prisma.email.update({
    where: { id: email.id },
    data: {
      lastEventType: type,
      lastEventAt: occurredAt,
      ...timestampsByEvent[type],
      ...(statusByEvent[type] ? { status: statusByEvent[type] } : {}),
    },
  });

  return NextResponse.json({ received: true });
}
