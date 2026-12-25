import nodemailer from 'nodemailer';
import { EMAIL } from '../config.js';

let transport = null;

export const isEmailConfigured = () => Boolean(EMAIL.user && EMAIL.password);

/** Sends a plain text email from the company mailbox. */
export async function sendEmail({ to, subject, text }) {
  transport ??= nodemailer.createTransport({
    host: EMAIL.host,
    port: EMAIL.port,
    // Port 587 starts plain and must switch to an encrypted connection. Other ports are encrypted from the start.
    secure: EMAIL.port !== 587,
    requireTLS: true,
    auth: { user: EMAIL.user, pass: EMAIL.password },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });
  await transport.sendMail({
    from: { name: 'HRMS Portal', address: EMAIL.user },
    to: { name: '', address: to },
    subject,
    text,
  });
}
