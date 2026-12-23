import { baseLayout, formatDate } from './_base';

function escapeHtml(value: string | null | undefined): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function row(label: string, value: string | number | null | undefined, accent = false): string {
  if (value === undefined || value === null || value === '') return '';
  const safeVal = escapeHtml(String(value));
  return `
      <div class="order-row">
        <span class="order-label">${escapeHtml(label)}</span>
        <span class="order-value${accent ? ' accent' : ''}">${safeVal}</span>
      </div>`;
}

export interface CustomCommissionEmailPayload {
  referenceNumber: string;
  fullName: string;
  email?: string | null;
  phone: string;
  interest?: string | null;
  serviceType: 'PERSONALISED_GARMENT' | 'TEXTILE_GIFT_ACCESSORY' | 'DIY_KIT';
  serviceTypeLabel: string;
  fulfilmentMethod: 'STUDIO_VISIT' | 'STUDIO_SOURCED_ONLINE' | 'DIY_KIT';
  fulfilmentMethodLabel: string;
  categoryLabel: string;
  description: string;
  dimensions?: string | null;
  colorPalette?: string | null;
  quantity: number;
  budgetRange?: string | null;
  desiredCompletionDate?: Date | string | null;
  referenceImageCount: number;
  createdAt: Date | string;

  // Garment specifics
  garmentType?: string | null;
  garmentSize?: string | null;
  garmentColor?: string | null;
  fitPreference?: string | null;
  fabricPreference?: string | null;
  embroideryStyle?: string | null;
  embroideryPlacement?: string | null;
  embroideryDimensions?: string | null;
  threadColors?: string | null;

  // Textile Gift / Personalisation specifics
  textileItemType?: string | null;
  personalisationText?: string | null;
  giftOccasion?: string | null;

  // DIY Kit specifics
  diyKitSpecs?: {
    preferredDesign?: string;
    hoopSize?: string;
    colorPalette?: string;
    skillLevel?: string;
    additionalRequirements?: string;
  } | null;

  // Studio visit specifics
  preferredVisitDate?: Date | string | null;
  preferredVisitTime?: string | null;
  visitNotes?: string | null;
}

function getServiceOpeningMessage(payload: CustomCommissionEmailPayload): string {
  if (payload.serviceType === 'PERSONALISED_GARMENT') {
    return 'Thank you for sharing your idea with us. We will review your garment preferences and embroidery requirements and get back to you with the next steps.';
  }
  if (payload.serviceType === 'DIY_KIT') {
    return 'Thank you for your interest in creating something by hand. We will review your preferred kit specifications and contact you shortly.';
  }
  return 'Thank you for sharing your personalised textile gift idea with us. We will review your item preferences and embroidery details and get back to you with the next steps.';
}

export function customCommissionConfirmationTemplate(commission: CustomCommissionEmailPayload): {
  subject: string;
  html: string;
} {
  const safeName = escapeHtml(commission.fullName);
  const safeRef = escapeHtml(commission.referenceNumber);
  const safeDescription = escapeHtml(commission.description).replace(/\n/g, '<br/>');
  const openingMessage = getServiceOpeningMessage(commission);

  const formattedDesiredDate = commission.desiredCompletionDate
    ? formatDate(commission.desiredCompletionDate)
    : 'Flexible';

  const formattedVisitDate = commission.preferredVisitDate
    ? formatDate(commission.preferredVisitDate)
    : null;

  const serviceSpecificRows =
    commission.serviceType === 'PERSONALISED_GARMENT'
      ? [
          row('Garment Type', commission.garmentType),
          row('Size', commission.garmentSize),
          row('Preferred Garment Colour', commission.garmentColor),
          row('Preferred Fit', commission.fitPreference),
          row('Fabric Preference', commission.fabricPreference),
          row('Embroidery Style', commission.embroideryStyle),
          row('Placement', commission.embroideryPlacement),
          row('Embroidery Size', commission.embroideryDimensions || commission.dimensions),
          row('Thread Colours', commission.threadColors || commission.colorPalette),
          row('Name / Initials / Text', commission.personalisationText),
        ].join('')
      : commission.serviceType === 'DIY_KIT'
        ? [
            row('Preferred Design / Pattern', commission.diyKitSpecs?.preferredDesign),
            row('Hoop Size', commission.diyKitSpecs?.hoopSize || commission.dimensions),
            row('Colour Palette', commission.diyKitSpecs?.colorPalette || commission.colorPalette),
            row('Skill Level', commission.diyKitSpecs?.skillLevel),
            row('Additional Kit Notes', commission.diyKitSpecs?.additionalRequirements),
          ].join('')
        : [
            row('Textile Item Type', commission.textileItemType || commission.categoryLabel),
            row('Personalisation Text', commission.personalisationText),
            row('Embroidery Style', commission.embroideryStyle),
            row('Preferred Colours', commission.colorPalette),
            row('Dimensions', commission.dimensions),
            row('Occasion', commission.giftOccasion),
          ].join('');

  const visitRows =
    commission.fulfilmentMethod === 'STUDIO_VISIT'
      ? [
          row('Preferred Studio Visit Date', formattedVisitDate),
          row('Preferred Visit Time', commission.preferredVisitTime),
          row('Visit Notes', commission.visitNotes),
        ].join('')
      : '';

  const reviewNotice =
    commission.serviceType === 'DIY_KIT'
      ? 'This submission is a DIY kit enquiry for our studio to review — not yet a confirmed order. We will review your kit specifications and share a quotation before you commit.'
      : 'This submission is a commission request for studio review, not yet a confirmed order. Garment availability and design feasibility must be reviewed first, and a personalised quotation will be provided before you commit.';

  const content = `
    <p class="section-label">${escapeHtml(commission.serviceTypeLabel)} Request Received</p>
    <h1 class="title">Thank You, ${safeName}</h1>
    <p class="text">${escapeHtml(openingMessage)}</p>

    <div class="order-box" style="border-left: 3px solid #A34A38;">
      <p class="section-label" style="color:#A34A38;margin-bottom:6px;">Please Note</p>
      <p class="text" style="margin-bottom:0;color:#1C1C1B;">
        ${escapeHtml(reviewNotice)}
      </p>
    </div>

    <div class="order-box">
      ${row('Commission Reference', commission.referenceNumber, true)}
      ${row('Submitted On', formatDate(commission.createdAt))}
      ${row('Service', commission.serviceTypeLabel)}
      ${row('Fulfilment Preference', commission.fulfilmentMethodLabel)}
      ${row('Quantity', commission.quantity)}
      ${serviceSpecificRows}
      ${visitRows}
      ${row('Budget Range', commission.budgetRange || 'Not specified')}
      ${row('Desired Completion Date', formattedDesiredDate)}
      ${row('Reference Images Attached', commission.referenceImageCount)}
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
    subject: `${commission.serviceTypeLabel} Request Received — ${commission.referenceNumber} | Two Threads Studio`,
    html: baseLayout(`Commission Request — ${safeRef}`, content),
  };
}

export function customCommissionAdminNotificationTemplate(commission: CustomCommissionEmailPayload): {
  subject: string;
  html: string;
} {
  const safeRef = escapeHtml(commission.referenceNumber);
  const safeDescription = escapeHtml(commission.description).replace(/\n/g, '<br/>');
  const adminUrl = `${process.env.ADMIN_FRONTEND_URL || process.env.FRONTEND_URL || 'http://localhost:3000'}/admin/custom-commissions`;

  const content = `
    <p class="section-label">New Studio Inquiry</p>
    <h1 class="title">New ${escapeHtml(commission.serviceTypeLabel)} Request</h1>
    <p class="text">A customer has submitted a custom commission request for studio review.</p>

    <div class="order-box">
      ${row('Reference', commission.referenceNumber, true)}
      ${row('Customer', commission.fullName)}
      ${row('Email', commission.email)}
      ${row('Phone', commission.phone)}
      ${commission.interest ? row('Interest', commission.interest) : row('Service Type', commission.serviceTypeLabel)}
      ${commission.interest ? '' : row('Fulfilment Method', commission.fulfilmentMethodLabel)}
      ${row('Garment / Item', commission.garmentType || commission.textileItemType || commission.diyKitSpecs?.preferredDesign)}
      ${row('Quantity', commission.quantity)}
      ${row('Reference Images', commission.referenceImageCount)}
    </div>

    <p class="section-label">Customer Brief</p>
    <p class="text" style="color:#1C1C1B;">${safeDescription}</p>

    <a href="${adminUrl}" class="cta-btn">Review in Admin Dashboard</a>
  `;

  return {
    subject: `[Custom Commission] ${commission.referenceNumber} — ${commission.serviceTypeLabel}`,
    html: baseLayout(`New Commission ${safeRef}`, content),
  };
}
