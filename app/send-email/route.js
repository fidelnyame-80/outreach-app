import { NextResponse } from 'next/server';
import { Resend } from 'resend';
import { prisma } from '@/lib/prisma';

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const { to, subject, html } = body;

  if (!to || !subject || !html) {
    return NextResponse.json(
      { error: 'to, subject, and html are required' },
      { status: 400 }
    );
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: 'Email service is not configured' },
      { status: 503 }
    );
  }

  // Initialize only for an actual request. This keeps builds working when
  // deployment-only secrets are not available during route discovery.
  const resend = new Resend(apiKey);

  const email = await prisma.email.create({
    data: { toEmail: to, subject, html },
  });

  try {
    const { data, error } = await resend.emails.send({
      from: process.env.RESEND_FROM || 'Infinity Tech Solutions <infinitytechsolutions@beaufiniti.site>',
      to,
      subject,
      html,
    });

    if (error) {
      await prisma.email.update({
        where: { id: email.id },
        data: { status: 'FAILED' },
      });
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await prisma.email.update({
      where: { id: email.id },
      data: { resendId: data.id, status: 'SENT', sentAt: new Date() },
    });

    return NextResponse.json({ success: true, id: email.id, resendId: data.id });
  } catch (err) {
    await prisma.email.update({
      where: { id: email.id },
      data: { status: 'FAILED' },
    });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
