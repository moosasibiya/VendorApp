import { Injectable, Logger } from '@nestjs/common';
import { Resend } from 'resend';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

type InsiderEmailInput = {
  firstName: string;
  userType: 'CLIENT' | 'ARTIST';
  referralCode?: string;
  inviteLink?: string;
};

@Injectable()
export class MailerService {
  private readonly logger = new Logger(MailerService.name);
  private readonly isProduction = process.env.NODE_ENV === 'production';

  async sendInsiderWelcome(
    to: string,
    input: InsiderEmailInput,
  ): Promise<void> {
    const greeting = `Hi ${input.firstName},`;
    const referralLines =
      input.referralCode && input.inviteLink
        ? [
            `Your referral code: ${input.referralCode}`,
            `Your personal invite link: ${input.inviteLink}`,
            'Share your link — every referral moves you up the founding list.',
          ]
        : [];

    await this.sendEmail({
      to,
      subject: 'Welcome to the VendrStudio Insider Programme',
      text: [
        greeting,
        'Welcome to the VendrStudio Insider Programme.',
        ...referralLines,
        'Follow us for early access updates:',
        'Instagram: https://instagram.com/vendr.studio',
        'TikTok: https://tiktok.com/@vendr.studio',
      ].join('\n\n'),
      html: [
        `<p>${this.greetingHtml(input.firstName)}</p>`,
        '<p>Welcome to the <strong>VendrStudio Insider Programme</strong>.</p>',
        ...(input.referralCode && input.inviteLink
          ? [
              `<p><strong>Your referral code:</strong> ${escapeHtml(input.referralCode)}</p>`,
              `<p><strong>Your invite link:</strong> <a href="${escapeHtml(input.inviteLink)}">${escapeHtml(input.inviteLink)}</a></p>`,
              '<p>Share your link — every referral moves you up the founding list.</p>',
            ]
          : []),
        '<p>Follow us for early access updates:<br/>',
        '<a href="https://instagram.com/vendr.studio">Instagram</a> &nbsp;·&nbsp; ',
        '<a href="https://tiktok.com/@vendr.studio">TikTok</a></p>',
      ].join(''),
    });
  }

  private greetingHtml(name?: string | null): string {
    return name ? `Hi ${escapeHtml(name)},` : 'Hello,';
  }

  private async sendEmail(input: {
    to: string;
    subject: string;
    text: string;
    html: string;
  }): Promise<void> {
    const apiKey = process.env.RESEND_API_KEY?.trim();
    const from = process.env.EMAIL_FROM?.trim();

    if (!apiKey || !from) {
      if (this.isProduction) {
        throw new Error(
          'RESEND_API_KEY and EMAIL_FROM must be configured in production',
        );
      }

      this.logger.warn(
        JSON.stringify({
          type: 'mailer_skipped',
          reason: 'missing_config',
          to: input.to,
          subject: input.subject,
        }),
      );
      return;
    }

    const client = new Resend(apiKey);
    const response = await client.emails.send({
      from,
      to: input.to,
      subject: input.subject,
      text: input.text,
      html: input.html,
    });

    if (response.error) {
      throw new Error(`Resend error: ${response.error.message}`);
    }
  }
}
