import { baseLayout, formatDate } from './_base';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface CustomCommissionEmailPayload {
  referenceNumber: string;
  fullName: string;
  email: string;
  phone: string;
  categoryLabel: string;
  description: string;
  dimensions: string;
  colorPalette: string;
  quantity: number;
  budgetRange?: string | null;
  desiredCompletionDate?: Date | string | null;
  referenceImageCount: number;
  createdAt: Date | string;
}

export function customCommissionConfirmationTemplate(commission: CustomCommissionEmailPayload): {
  subject: string;
  html: string;
} {
  const safeName = escapeHtml(commission.fullName);
  const safeRef = escapeHtml(commission.referenceNumber);
  const safeCategory = escapeHtml(commission.categoryLabel);
  const safeDimensions = escapeHtml(commission.dimensions);
  const safePalette = escapeHtml(commission.colorPalette);
  const safeDescription = escapeHtml(commission.description).replace(/\n/g, '<br/>');
  const safeBudget = commission.budgetRange ? escapeHtml(commission.budgetRange) : 'Not specified';
  const formattedDesiredDate = commission.desiredCompletionDate
    ? formatDate(commission.desiredCompletionDate)
    : 'Flexible';

  const content = `
    <p class="section-label">Bespoke Commission Request Received</p>
    <h1 class="title">Thank You, ${safeName}</h1>
    <p class="text">
      We have received your bespoke commission request with care. Each custom piece at Two Threads Studio begins as a quiet conversation — our studio team will review your notes and reference inspirations personally before sharing a tailored quotation and timeline.
    </p>

    <div class="order-box" style="border-left: 3px solid #A34A38;">
      <p class="section-label" style="color:#A34A38;margin-bottom:6px;">Please Note</p>
      <p class="text" style="margin-bottom:0;color:#1C1C1B;">
        <strong>This submission is a request for review</strong>, not an accepted order or confirmed quotation. No payment has been charged, and production begins only after you approve a personalised studio quotation.
      </p>
    </div>

    <div class="order-box">
      <div class="order-row">
        <span class="order-label">Commission Reference</span>
        <span class="order-value accent">${safeRef}</span>
      </div>
      <div class="order-row">
        <span class="order-label">Submitted On</span>
        <span class="order-value">${formatDate(commission.createdAt)}</span>
      </div>
      <div class="order-row">
        <span class="order-label">Category</span>
        <span class="order-value">${safeCategory}</span>
      </div>
      <div class="order-row">
        <span class="order-label">Quantity</span>
        <span class="order-value">${commission.quantity}</span>
      </div>
      <div class="order-row">
        <span class="order-label">Preferred Dimensions</span>
        <span class="order-value">${safeDimensions}</span>
      </div>
      <div class="order-row">
        <span class="order-label">Colour Palette</span>
        <span class="order-value">${safePalette}</span>
      </div>
      <div class="order-row">
        <span class="order-label">Budget Range</span>
        <span class="order-value">${safeBudget}</span>
      </div>
      <div class="order-row">
        <span class="order-label">Desired Completion Date</span>
        <span class="order-value">${formattedDesiredDate}</span>
      </div>
      <div class="order-row">
        <span class="order-label">Reference Images Attached</span>
        <span class="order-value">${commission.referenceImageCount}</span>
      </div>
    </div>

    <div class="divider"></div>
    <p class="section-label">Your Vision</p>
    <p class="text" style="color:#1C1C1B;">${safeDescription}</p>

    <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/custom-orders" class="cta-btn">
      Visit Custom Commissions
    </a>

    <p class="text" style="font-size:11px;color:#888;">
      Please keep your reference number (${safeRef}) handy if you reply to us at hello@twothreadsstudio.com.
    </p>
  `;

  return {
    subject: `Commission Request Received — ${commission.referenceNumber} | Two Threads Studio`,
    html: baseLayout(`Commission Request — ${safeRef}`, content),
  };
}

export function customCommissionAdminNotificationTemplate(commission: CustomCommissionEmailPayload): {
  subject: string;
  html: string;
} {
  const safeRef = escapeHtml(commission.referenceNumber);
  const safeName = escapeHtml(commission.fullName);
  const safeEmail = escapeHtml(commission.email);
  const safePhone = escapeHtml(commission.phone);
  const safeCategory = escapeHtml(commission.categoryLabel);
  const safeDescription = escapeHtml(commission.description).replace(/\n/g, '<br/>');

  const adminUrl = `${process.env.ADMIN_FRONTEND_URL || process.env.FRONTEND_URL || 'http://localhost:3000'}/admin/custom-commissions`;

  const content = `
    <p class="section-label">New Studio Inquiry</p>
    <h1 class="title">New Custom Commission Request</h1>
    <p class="text">A customer has submitted a bespoke commission request for studio review.</p>

    <div class="order-box">
      <div class="order-row">
        <span class="order-label">Reference</span>
        <span class="order-value accent">${safeRef}</span>
      </div>
      <div class="order-row">
        <span class="order-label">Customer</span>
        <span class="order-value">${safeName}</span>
      </div>
      <div class="order-row">
        <span class="order-label">Email</span>
        <span class="order-value">${safeEmail}</span>
      </div>
      <div class="order-row">
        <span class="order-label">Phone</span>
        <span class="order-value">${safePhone}</span>
      </div>
      <div class="order-row">
        <span class="order-label">Category</span>
        <span class="order-value">${safeCategory}</span>
      </div>
      <div class="order-row">
        <span class="order-label">Quantity</span>
        <span class="order-value">${commission.quantity}</span>
      </div>
      <div class="order-row">
        <span class="order-label">Reference Images</span>
        <span class="order-value">${commission.referenceImageCount}</span>
      </div>
    </div>

    <p class="section-label">Customer Brief</p>
    <p class="text" style="color:#1C1C1B;">${safeDescription}</p>

    <a href="${adminUrl}" class="cta-btn">Review in Admin Dashboard</a>
  `;

  return {
    subject: `[Custom Commission] ${commission.referenceNumber} — ${commission.categoryLabel}`,
    html: baseLayout(`New Commission ${safeRef}`, content),
  };
}
