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

  if (type === 'email.delivered') {
    await prisma.email.updateMany({
      where: { resendId },
      data: { deliveredAt: new Date() },
    });
  } else if (type === 'email.opened') {
    await prisma.email.updateMany({
      where: { resendId },
      data: { openedAt: new Date() },
    });
  } else if (type === 'email.bounced') {
    await prisma.email.updateMany({
      where: { resendId },
      data: { status: 'FAILED' },
    });
  }

  return NextResponse.json({ received: true });
}
