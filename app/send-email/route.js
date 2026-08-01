import { NextResponse } from 'next/server';
import { Resend } from 'resend';
import { prisma } from '@/lib/prisma';

const resend = new Resend(process.env.RESEND_API_KEY);

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const { to, subject, html } = body;

  if (!to || !subject || !html) {
    return NextResponse.json(
      { error: 'to, subject, and html are required' },
      { status: 400 }
    );
  }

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
      data: { resendId: data.id, status: 'SENT' },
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
