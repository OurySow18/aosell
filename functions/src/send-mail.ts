// Sends the e-mails queued in the `mail` collection (mail.ts) through Google
// Workspace (smtp.gmail.com) as noreply@aosell.app, with replies going to
// kontakt@aosell.app. Replaces the "Trigger Email from Firestore" extension
// (Firebase Extensions shut down on 2027-03-31) and keeps its document shape:
// { to, message: { subject, text, html } } in, `delivery` written back.
//
// Credentials are secrets, set once from a terminal:
//   firebase functions:secrets:set SMTP_USER      (the Workspace account, e.g. name@domain)
//   firebase functions:secrets:set SMTP_PASSWORD  (an app password of that account)
// The account must have noreply@aosell.app as an alias and as a "Send mail as"
// address, otherwise Gmail rewrites the sender.

import { FieldValue } from 'firebase-admin/firestore';
import { logger } from 'firebase-functions/v2';
import { onDocumentCreated } from 'firebase-functions/v2/firestore';
import { defineSecret } from 'firebase-functions/params';
import nodemailer from 'nodemailer';

import { PLATFORM_EMAIL, PLATFORM_NAME } from './mail';

const smtpUser = defineSecret('SMTP_USER');
const smtpPassword = defineSecret('SMTP_PASSWORD');

export const MAIL_FROM = `${PLATFORM_NAME} <noreply@aosell.app>`;

export const sendQueuedMail = onDocumentCreated(
  { document: 'mail/{mailId}', region: 'europe-west1', secrets: [smtpUser, smtpPassword] },
  async (event) => {
    const snapshot = event.data;
    const mail = snapshot?.data();
    if (!snapshot || !mail || mail.delivery) {
      return;
    }

    const to = String(mail.to ?? '');
    const message = mail.message ?? {};
    if (!to.includes('@') || !message.subject) {
      await snapshot.ref.update({ delivery: { state: 'ERROR', error: 'Missing recipient or subject', endTime: FieldValue.serverTimestamp() } });
      return;
    }

    await snapshot.ref.update({ delivery: { state: 'PROCESSING', startTime: FieldValue.serverTimestamp() } });

    try {
      const transport = nodemailer.createTransport({
        host: 'smtp.gmail.com',
        port: 465,
        secure: true,
        auth: { user: smtpUser.value().trim(), pass: smtpPassword.value().replace(/\s+/g, '') },
      });
      const info = await transport.sendMail({
        from: MAIL_FROM,
        replyTo: PLATFORM_EMAIL,
        to,
        subject: String(message.subject),
        text: message.text ? String(message.text) : undefined,
        html: message.html ? String(message.html) : undefined,
      });
      await snapshot.ref.update({
        delivery: { state: 'SUCCESS', messageId: info.messageId ?? null, endTime: FieldValue.serverTimestamp() },
      });
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      logger.error('sendQueuedMail failed', { mailId: event.params.mailId, reason });
      await snapshot.ref.update({ delivery: { state: 'ERROR', error: reason.slice(0, 500), endTime: FieldValue.serverTimestamp() } });
    }
  },
);
