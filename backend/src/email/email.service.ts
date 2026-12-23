/**
 * Email Service
 *
 * Thin wrapper around the Resend SDK.
 * The sender address is read dynamically from EMAIL_FROM env var — never hardcoded.
 *
 * Usage:
 *   const res = await emailService.send({ to: 'user@example.com', subject: '...', html: '...' });
 */

import { Resend } from 'resend';
import { generateWelcomeEmail } from './templates/welcome';
import {
  customCommissionConfirmationTemplate,
  customCommissionAdminNotificationTemplate,
  CustomCommissionEmailPayload,
} from './templates/custom-commission-confirmation';
import logger from '../lib/logger';

export interface SendEmailParams {
  to: string | string[];
  subject: string;
  html: string;
  attachments?: Array<{
    filename: string;
    content: Buffer | Uint8Array;
    contentType?: string;
  }>;
}

export interface SendEmailResult {
  success: boolean;
  id?: string;
  error?: any;
}

export const emailService = {
  send: async (params: SendEmailParams): Promise<SendEmailResult> => {
    const apiKey = process.env.RESEND_API_KEY;
    const fromAddress = process.env.EMAIL_FROM || 'Two Threads Studio <onboarding@resend.dev>';

    if (!apiKey) {
      logger.warn({ to: params.to, subject: params.subject }, '[Email] RESEND_API_KEY not set — skipping email dispatch');
      return { success: false, error: 'RESEND_API_KEY environment variable is missing' };
    }

    try {
      const isTestEmail = Array.isArray(params.to)
        ? params.to.some((e) => e.includes('@twothreadsstudio.com') || e.includes('@example.com'))
        : params.to.includes('@twothreadsstudio.com') || params.to.includes('@example.com');

      if (process.env.NODE_ENV === 'development' && isTestEmail) {
        logger.info(
          { recipient: params.to, subject: params.subject },
          '[Email] Mocking email dispatch in development for test address'
        );
        return { success: true, id: 'mock_email_id_' + Date.now() };
      }

      const resend = new Resend(apiKey);
      const payload: any = {
        from: fromAddress,
        to: Array.isArray(params.to) ? params.to : [params.to],
        subject: params.subject,
        html: params.html,
      };

      if (params.attachments && params.attachments.length > 0) {
        payload.attachments = params.attachments.map((a) => ({
          filename: a.filename,
          content: Buffer.from(a.content).toString('base64'),
          ...(a.contentType ? { content_type: a.contentType } : {}),
        }));
      }

      logger.info({ recipient: params.to, subject: params.subject, from: fromAddress }, '[Email] Sending email...');

      const response = await resend.emails.send(payload);

      if (response.error) {
        logger.error(
          {
            error: response.error,
            recipient: params.to,
            subject: params.subject,
            from: fromAddress,
          },
          '[Email] Failed to send email via Resend API'
        );
        return { success: false, error: response.error };
      }

      logger.info(
        {
          id: response.data?.id,
          recipient: params.to,
          subject: params.subject,
          from: fromAddress,
        },
        '[Email] Email sent successfully'
      );

      return { success: true, id: response.data?.id };
    } catch (err: any) {
      logger.error(
        {
          err,
          message: err.message,
          stack: err.stack,
          recipient: params.to,
          subject: params.subject,
          from: fromAddress,
        },
        '[Email] Unexpected exception during email dispatch'
      );
      return { success: false, error: err };
    }
  },

  /**
   * Helper to send Welcome Email to a newly registered customer.
   */
  sendWelcomeEmail: async (params: {
    email: string;
    firstName: string;
    verificationUrl?: string;
  }): Promise<SendEmailResult> => {
    const { subject, html } = generateWelcomeEmail({
      email: params.email,
      firstName: params.firstName,
      verificationUrl: params.verificationUrl,
    });

    return emailService.send({
      to: params.email,
      subject,
      html,
    });
  },

  /**
   * Helper to send Custom Commission Request Confirmation to customer.
   */
  sendCustomCommissionConfirmation: async (
    payload: CustomCommissionEmailPayload
  ): Promise<SendEmailResult> => {
    if (!payload.email) {
      return { success: false, error: 'No customer email provided' };
    }
    const { subject, html } = customCommissionConfirmationTemplate(payload);
    return emailService.send({
      to: payload.email,
      subject,
      html,
    });
  },

  /**
   * Helper to notify configured admin emails of a new custom commission request.
   */
  sendAdminCustomCommissionNotification: async (
    payload: CustomCommissionEmailPayload
  ): Promise<SendEmailResult | null> => {
    const rawAdmins = process.env.ADMIN_NOTIFICATION_EMAILS;
    if (!rawAdmins) return null;

    const recipients = rawAdmins
      .split(',')
      .map((e) => e.trim())
      .filter(Boolean);
    if (recipients.length === 0) return null;

    const { subject, html } = customCommissionAdminNotificationTemplate(payload);
    return emailService.send({
      to: recipients,
      subject,
      html,
    });
  },
};

