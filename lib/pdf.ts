'use client';

import type {jsPDF as JsPdfClass} from 'jspdf';

let cachedJsPdfCtor: typeof JsPdfClass | null = null;
async function getJsPdfConstructor(): Promise<typeof JsPdfClass> {
  if (!cachedJsPdfCtor) {
    const mod = await import('jspdf');
    cachedJsPdfCtor = mod.jsPDF;
  }
  return cachedJsPdfCtor;
}

const SAFE_MARGIN_X = 46;
const SAFE_TOP_Y = 166; // Strictly below letterhead header (ends ~155pt)
const SAFE_BOTTOM_Y = 748; // Strictly above letterhead bronze footer bar (starts ~774pt)

let cachedLetterheadPromise: Promise<string | null> | null = null;
let cachedCompanySignatureUrl: string | null = null;

async function getLetterheadDataUrl(): Promise<string | null> {
  if (typeof window === 'undefined') return null;
  if (!cachedLetterheadPromise) {
    cachedLetterheadPromise = fetch('/images/adgo-letterhead.png')
      .then(async (res) => {
        if (!res.ok) return null;
        const blob = await res.blob();
        return await new Promise<string | null>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () =>
            resolve(typeof reader.result === 'string' ? reader.result : null);
          reader.onerror = () => resolve(null);
          reader.readAsDataURL(blob);
        });
      })
      .catch(() => null);
  }
  return cachedLetterheadPromise;
}

export function getCompanyAuthorizedSignatureDataUrl(): string {
  if (typeof document === 'undefined') return '';
  if (cachedCompanySignatureUrl) return cachedCompanySignatureUrl;

  try {
    const canvas = document.createElement('canvas');
    canvas.width = 420;
    canvas.height = 130;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Subtle circular official seal on the right
    ctx.save();
    ctx.strokeStyle = 'rgba(180, 132, 83, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(340, 64, 42, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(340, 64, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(154, 111, 66, 0.78)';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ADGO (PVT.) LTD.', 340, 58);
    ctx.font = 'bold 9px sans-serif';
    ctx.fillText('AUTHORIZED', 340, 72);
    ctx.restore();

    // Stylized executive wet-ink signature strokes in deep charcoal
    ctx.save();
    ctx.strokeStyle = '#1E1A16';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // "A" sweep
    ctx.beginPath();
    ctx.moveTo(24, 96);
    ctx.bezierCurveTo(38, 40, 66, 18, 76, 86);
    ctx.moveTo(32, 70);
    ctx.bezierCurveTo(54, 62, 78, 56, 102, 58);
    ctx.stroke();

    // Flowing "DGO" flourish
    ctx.beginPath();
    ctx.moveTo(96, 82);
    ctx.bezierCurveTo(108, 32, 146, 36, 134, 78);
    ctx.bezierCurveTo(126, 98, 152, 88, 174, 62);
    ctx.bezierCurveTo(188, 46, 206, 56, 198, 76);
    ctx.bezierCurveTo(192, 92, 222, 84, 248, 66);
    ctx.bezierCurveTo(266, 54, 286, 68, 304, 64);
    ctx.stroke();

    // Underline flourish in bronze-gold ink
    ctx.strokeStyle = '#B48453';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(28, 104);
    ctx.bezierCurveTo(118, 92, 208, 96, 288, 86);
    ctx.stroke();
    ctx.restore();

    cachedCompanySignatureUrl = canvas.toDataURL('image/png');
    return cachedCompanySignatureUrl;
  } catch {
    return '';
  }
}

function drawLetterheadBackground(doc: JsPdfClass, bgDataUrl: string | null) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  if (bgDataUrl) {
    doc.addImage(bgDataUrl, 'PNG', 0, 0, pageWidth, pageHeight, undefined, 'FAST');
    return;
  }

  // Fallback header/footer if asset cannot be fetched
  doc.setFillColor(180, 132, 83);
  doc.rect(SAFE_MARGIN_X, 98, (pageWidth - SAFE_MARGIN_X * 2) / 2, 3, 'F');
  doc.setFillColor(44, 41, 37);
  doc.rect(pageWidth / 2, 98, (pageWidth - SAFE_MARGIN_X * 2) / 2, 3, 'F');
  doc.setTextColor(22, 20, 18);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('ADGO (Pvt.) Ltd.', pageWidth / 2, 72, {align: 'center'});
  doc.setFontSize(9.5);
  doc.text('www.adgodigital.co', pageWidth / 2, 118, {align: 'center'});

  doc.setFillColor(180, 132, 83);
  doc.rect(0, pageHeight - 62, pageWidth, 28, 'F');
  doc.setTextColor(22, 20, 18);
  doc.setFontSize(9);
  doc.text('support@adgodigital.co', SAFE_MARGIN_X, pageHeight - 44);
  doc.text('+92 311 5256180', pageWidth - SAFE_MARGIN_X, pageHeight - 44, {align: 'right'});
}

function ensureSpace(
  doc: JsPdfClass,
  currentY: number,
  neededHeight: number,
  bgDataUrl: string | null
): number {
  if (currentY + neededHeight <= SAFE_BOTTOM_Y) {
    return currentY;
  }
  doc.addPage();
  drawLetterheadBackground(doc, bgDataUrl);
  return SAFE_TOP_Y;
}

function addPageNumbersAboveFooter(doc: JsPdfClass) {
  const totalPages = doc.getNumberOfPages();
  if (totalPages <= 1) return;
  const pageWidth = doc.internal.pageSize.getWidth();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(122, 113, 103);
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - SAFE_MARGIN_X, SAFE_BOTTOM_Y + 14, {
      align: 'right',
    });
  }
}

function drawSectionHeading(doc: JsPdfClass, title: string, y: number): number {
  doc.setFillColor(180, 132, 83);
  doc.rect(SAFE_MARGIN_X, y - 9, 3.5, 11, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(22, 20, 18);
  doc.text(title.toUpperCase(), SAFE_MARGIN_X + 10, y);
  return y + 14;
}

export interface ContractPdfData {
  contract_number: string;
  version: number;
  package_name: string;
  monthly_price: number;
  currency: string;
  payment_terms: string;
  deliverables: string[];
  start_date: string;
  body_text: string;
  signer_name: string;
  signature_data_url: string;
  signed_at: string;
  signer_ip: string;
  client_name: string;
  business_name: string;
  client_email?: string;
  client_whatsapp?: string;
  client_address?: string;
  special_requirements?: string;
  billing_frequency?: string;
  duration_months?: number;
  next_renewal_date?: string;
}

function extractBodyField(bodyText: string, label: string): string {
  const regex = new RegExp(`^${label}:\\s*(.+)$`, 'mi');
  const m = bodyText.match(regex);
  return m ? m[1].trim() : '';
}

function extractClientAdditions(bodyText: string, explicit?: string): string {
  if (explicit && explicit.trim()) return explicit.trim();
  const match = bodyText.match(
    /Client Addition \/ Special Requirements:\s*\n([\s\S]*?)(?:\n\nTerms & Conditions:|\n\nAuthorized Execution:|$)/i
  );
  if (match && match[1]) {
    const cleaned = match[1].trim();
    if (cleaned.toLowerCase().startsWith('standard package deliverables apply')) {
      return '';
    }
    return cleaned;
  }
  return '';
}

export async function downloadContractPdf(c: ContractPdfData): Promise<void> {
  const [JsPdf, bgDataUrl] = await Promise.all([getJsPdfConstructor(), getLetterheadDataUrl()]);
  const companySigUrl = getCompanyAuthorizedSignatureDataUrl();

  const doc = new JsPdf({unit: 'pt', format: 'a4'});
  const pageWidth = doc.internal.pageSize.getWidth();
  const maxWidth = pageWidth - SAFE_MARGIN_X * 2;

  drawLetterheadBackground(doc, bgDataUrl);

  let y = SAFE_TOP_Y;

  // Document Title Row (strictly inside middle safe area)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(22, 20, 18);
  doc.text('SERVICE AGREEMENT', SAFE_MARGIN_X, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(110, 103, 95);
  doc.text(
    `Agreement No: ${c.contract_number}  |  v${c.version}  |  Effective: ${c.start_date}`,
    pageWidth - SAFE_MARGIN_X,
    y - 1,
    {align: 'right'}
  );

  y += 7;
  doc.setDrawColor(180, 132, 83);
  doc.setLineWidth(1.5);
  doc.line(SAFE_MARGIN_X, y, SAFE_MARGIN_X + 120, y);
  doc.setDrawColor(230, 221, 208);
  doc.setLineWidth(0.75);
  doc.line(SAFE_MARGIN_X + 120, y, pageWidth - SAFE_MARGIN_X, y);
  y += 16;

  // Resolve complete client contact fields cleanly
  const resolvedEmail = c.client_email || extractBodyField(c.body_text, 'Email') || 'On file';
  const resolvedWhatsapp =
    c.client_whatsapp || extractBodyField(c.body_text, 'WhatsApp') || 'On file';
  const resolvedAddress =
    c.client_address || extractBodyField(c.body_text, 'Address') || 'On file';
  const resolvedAdditions = extractClientAdditions(c.body_text, c.special_requirements);

  // Client & Package Details Card (2 columns)
  const colGap = 14;
  const halfW = (maxWidth - colGap) / 2;
  const addrLines = doc.splitTextToSize(resolvedAddress, halfW - 64);
  const pkgLines = doc.splitTextToSize(
    `${c.package_name} (${c.currency} ${Number(c.monthly_price).toLocaleString()}${
      c.billing_frequency ? ` / ${c.billing_frequency}` : ''
    })`,
    halfW - 72
  );
  const infoBoxHeight = Math.max(82, 54 + Math.max(addrLines.length, pkgLines.length) * 11);

  y = ensureSpace(doc, y, infoBoxHeight + 10, bgDataUrl);
  doc.setFillColor(250, 247, 242);
  doc.setDrawColor(220, 209, 193);
  doc.setLineWidth(0.75);
  doc.roundedRect(SAFE_MARGIN_X, y, maxWidth, infoBoxHeight, 5, 5, 'FD');

  const cardInnerTop = y + 16;
  const leftColX = SAFE_MARGIN_X + 12;
  const rightColX = SAFE_MARGIN_X + halfW + colGap + 4;

  const drawKvRow = (x: number, rowY: number, label: string, value: string, valueMaxW: number) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(122, 113, 103);
    doc.text(label, x, rowY);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(22, 20, 18);
    const wrapped = doc.splitTextToSize(value, valueMaxW);
    doc.text(wrapped, x + 64, rowY);
    return rowY + Math.max(1, wrapped.length) * 11.5 + 3;
  };

  let ly = cardInnerTop;
  ly = drawKvRow(leftColX, ly, 'Client Name:', c.client_name || c.signer_name, halfW - 74);
  ly = drawKvRow(leftColX, ly, 'Business:', c.business_name || '-', halfW - 74);
  drawKvRow(leftColX, ly, 'Address:', resolvedAddress, halfW - 74);

  let ry = cardInnerTop;
  ry = drawKvRow(
    rightColX,
    ry,
    'Package:',
    `${c.package_name} (${c.currency} ${Number(c.monthly_price).toLocaleString()})`,
    halfW - 70
  );
  ry = drawKvRow(rightColX, ry, 'WhatsApp:', resolvedWhatsapp, halfW - 70);
  drawKvRow(rightColX, ry, 'Email:', resolvedEmail, halfW - 70);

  y += infoBoxHeight + 16;

  // Section 1: Complete Package Details & Investment Schedule
  y = ensureSpace(doc, y, 54, bgDataUrl);
  y = drawSectionHeading(doc, 'Complete Package Details & Investment Schedule', y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(59, 54, 48);
  const termsSummary = `Package: ${c.package_name}  |  Investment: ${c.currency} ${Number(
    c.monthly_price
  ).toLocaleString()}${c.billing_frequency ? ` (${c.billing_frequency})` : ''}${
    c.duration_months ? `  |  Duration: ${c.duration_months} Month(s)` : ''
  }`;
  const summaryLines = doc.splitTextToSize(termsSummary, maxWidth);
  for (const line of summaryLines) {
    y = ensureSpace(doc, y, 13, bgDataUrl);
    doc.setFont('helvetica', 'bold');
    doc.text(line, SAFE_MARGIN_X, y);
    y += 12.5;
  }

  const payTermsLines = doc.splitTextToSize(`Payment Schedule: ${c.payment_terms}`, maxWidth);
  doc.setFont('helvetica', 'normal');
  for (const line of payTermsLines) {
    y = ensureSpace(doc, y, 13, bgDataUrl);
    doc.text(line, SAFE_MARGIN_X, y);
    y += 12;
  }
  y += 5;

  if (c.deliverables && c.deliverables.length > 0) {
    y = ensureSpace(doc, y, 18, bgDataUrl);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.8);
    doc.setTextColor(22, 20, 18);
    doc.text('Included Package Deliverables:', SAFE_MARGIN_X, y);
    y += 13;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.6);
    doc.setTextColor(59, 54, 48);
    for (let i = 0; i < c.deliverables.length; i++) {
      const itemText = `${i + 1}. ${c.deliverables[i]}`;
      const wrapped = doc.splitTextToSize(itemText, maxWidth - 10);
      y = ensureSpace(doc, y, wrapped.length * 11.5 + 3, bgDataUrl);
      doc.text(wrapped, SAFE_MARGIN_X + 8, y);
      y += wrapped.length * 11.5 + 2;
    }
    y += 8;
  }

  // Section 2: Client Addition / Special Requirements
  if (resolvedAdditions) {
    const addLines = doc.splitTextToSize(resolvedAdditions, maxWidth - 20);
    const addBoxH = 22 + addLines.length * 11.5;
    y = ensureSpace(doc, y, addBoxH + 18, bgDataUrl);
    y = drawSectionHeading(doc, 'Client Addition & Special Requirements', y);
    doc.setFillColor(253, 249, 243);
    doc.setDrawColor(180, 132, 83);
    doc.setLineWidth(0.75);
    doc.roundedRect(SAFE_MARGIN_X, y - 4, maxWidth, addBoxH, 4, 4, 'FD');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(38, 33, 28);
    doc.text(addLines, SAFE_MARGIN_X + 10, y + 11);
    y += addBoxH + 12;
  } else {
    y = ensureSpace(doc, y, 22, bgDataUrl);
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8.4);
    doc.setTextColor(110, 103, 95);
    doc.text(
      'Client Addition: Standard package scope selected without additional custom requests.',
      SAFE_MARGIN_X,
      y
    );
    y += 16;
  }

  // Section 3: ADGO Terms & Conditions
  y = ensureSpace(doc, y, 70, bgDataUrl);
  y = drawSectionHeading(doc, 'Terms & Conditions', y);

  const clauses = [
    '1. Agency & Client Responsibilities: ADGO Digital (Pvt.) Ltd. agrees to execute the deliverables listed above according to the agreed sprint roadmap and publish transparent progress reports inside the Client Portal. The Client agrees to provide brand guidelines, access credentials, and timely approvals.',
    '2. Revision Policy: Up to two (2) structured revision rounds are included per deliverable batch unless otherwise specified under Client Additions.',
    '3. Cancellation & Renewal: Either party may request cancellation with 14 days written notice prior to the next monthly billing renewal date.',
    '4. Confidentiality & Data Security: All business data, marketing assets, analytics, and account credentials shared during engagement remain strictly confidential and are protected inside ADGO’s encrypted portal.',
  ];

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.3);
  doc.setTextColor(64, 58, 52);
  for (const clause of clauses) {
    const lines = doc.splitTextToSize(clause, maxWidth);
    y = ensureSpace(doc, y, lines.length * 11 + 4, bgDataUrl);
    doc.text(lines, SAFE_MARGIN_X, y);
    y += lines.length * 11 + 4;
  }

  y += 10;

  // Section 4: Dual Authorized Signatures (kept strictly together & above footer)
  const sigBlockHeight = 112;
  y = ensureSpace(doc, y, sigBlockHeight, bgDataUrl);

  const sigBoxW = (maxWidth - 20) / 2;
  const leftSigX = SAFE_MARGIN_X;
  const rightSigX = SAFE_MARGIN_X + sigBoxW + 20;

  // Left: Company Authorized Signature
  doc.setFillColor(250, 247, 242);
  doc.setDrawColor(218, 206, 190);
  doc.setLineWidth(0.75);
  doc.roundedRect(leftSigX, y, sigBoxW, 102, 5, 5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(154, 111, 66);
  doc.text('COMPANY AUTHORIZED SIGNATURE', leftSigX + 12, y + 14);

  if (companySigUrl) {
    try {
      doc.addImage(companySigUrl, 'PNG', leftSigX + 12, y + 18, 155, 48);
    } catch {
      // ignore fallback
    }
  }

  doc.setDrawColor(180, 132, 83);
  doc.line(leftSigX + 12, y + 68, leftSigX + sigBoxW - 12, y + 68);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(22, 20, 18);
  doc.text('ADGO Digital (Pvt.) Ltd.', leftSigX + 12, y + 81);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.6);
  doc.setTextColor(110, 103, 95);
  doc.text('Authorized Company Signatory · www.adgodigital.co', leftSigX + 12, y + 92);

  // Right: Client Authorized Signature
  doc.setFillColor(250, 247, 242);
  doc.setDrawColor(218, 206, 190);
  doc.roundedRect(rightSigX, y, sigBoxW, 102, 5, 5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(154, 111, 66);
  doc.text('CLIENT AUTHORIZED SIGNATURE', rightSigX + 12, y + 14);

  if (c.signature_data_url && c.signature_data_url.startsWith('data:image/')) {
    try {
      doc.addImage(c.signature_data_url, 'PNG', rightSigX + 12, y + 18, 145, 48);
    } catch {
      // ignore malformed signature
    }
  }

  doc.setDrawColor(180, 132, 83);
  doc.line(rightSigX + 12, y + 68, rightSigX + sigBoxW - 12, y + 68);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(22, 20, 18);
  doc.text(c.signer_name || c.client_name || 'Authorized Signatory', rightSigX + 12, y + 81);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.6);
  doc.setTextColor(110, 103, 95);
  const signedDateShort = (c.signed_at || '').slice(0, 10) || c.start_date;
  doc.text(`Date: ${signedDateShort} · IP: ${c.signer_ip || 'Verified'}`, rightSigX + 12, y + 92);

  addPageNumbersAboveFooter(doc);
  doc.save(`${c.contract_number}.pdf`);
}

export interface InvoicePdfData {
  invoice_number: string;
  package_name: string;
  billing_period: string;
  installment_label: string;
  total_amount: number;
  paid_amount: number;
  currency: string;
  due_date: string;
  status: string;
  client_name: string;
  business_name: string;
  client_email: string;
  client_whatsapp?: string;
  client_address?: string;
  notes?: string;
}

export async function downloadInvoicePdf(inv: InvoicePdfData): Promise<void> {
  const [JsPdf, bgDataUrl] = await Promise.all([getJsPdfConstructor(), getLetterheadDataUrl()]);
  const companySigUrl = getCompanyAuthorizedSignatureDataUrl();

  const doc = new JsPdf({unit: 'pt', format: 'a4'});
  const pageWidth = doc.internal.pageSize.getWidth();
  const maxWidth = pageWidth - SAFE_MARGIN_X * 2;

  drawLetterheadBackground(doc, bgDataUrl);

  let y = SAFE_TOP_Y;

  // Title + Invoice # Header strictly inside safe middle area
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(22, 20, 18);
  doc.text('PAYMENT INVOICE', SAFE_MARGIN_X, y);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(154, 111, 66);
  doc.text(`INVOICE # ${inv.invoice_number}`, pageWidth - SAFE_MARGIN_X, y - 2, {align: 'right'});

  y += 14;
  const statusLabel = (inv.status || 'due_today').replace(/_/g, ' ').toUpperCase();
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(110, 103, 95);
  doc.text('ADGO Digital (Pvt.) Ltd. — Official Billing Statement', SAFE_MARGIN_X, y);

  if (inv.status === 'paid') {
    doc.setTextColor(22, 163, 74);
  } else if (inv.status === 'overdue') {
    doc.setTextColor(220, 38, 38);
  } else {
    doc.setTextColor(154, 111, 66);
  }
  doc.setFont('helvetica', 'bold');
  doc.text(`STATUS: ${statusLabel}`, pageWidth - SAFE_MARGIN_X, y, {align: 'right'});

  y += 8;
  doc.setDrawColor(180, 132, 83);
  doc.setLineWidth(1.5);
  doc.line(SAFE_MARGIN_X, y, SAFE_MARGIN_X + 120, y);
  doc.setDrawColor(230, 221, 208);
  doc.setLineWidth(0.75);
  doc.line(SAFE_MARGIN_X + 120, y, pageWidth - SAFE_MARGIN_X, y);
  y += 18;

  // Billed To & Invoice Details Box (2 columns)
  const colW = (maxWidth - 16) / 2;
  const addrText = inv.client_address || 'Address on file';
  const addrLines = doc.splitTextToSize(addrText, colW - 24);
  const billBoxH = Math.max(92, 66 + addrLines.length * 11);

  doc.setFillColor(250, 247, 242);
  doc.setDrawColor(220, 209, 193);
  doc.setLineWidth(0.75);
  doc.roundedRect(SAFE_MARGIN_X, y, maxWidth, billBoxH, 5, 5, 'FD');

  const bx1 = SAFE_MARGIN_X + 14;
  const bx2 = SAFE_MARGIN_X + colW + 24;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(154, 111, 66);
  doc.text('BILLED TO', bx1, y + 16);
  doc.text('INVOICE DETAILS', bx2, y + 16);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(22, 20, 18);
  doc.text(inv.business_name || inv.client_name, bx1, y + 32);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(59, 54, 48);
  doc.text(`Attn: ${inv.client_name}`, bx1, y + 46);
  doc.text(
    `${inv.client_email}${inv.client_whatsapp ? `  ·  ${inv.client_whatsapp}` : ''}`,
    bx1,
    y + 59
  );
  doc.text(addrLines, bx1, y + 72);

  const metaRows: [string, string][] = [
    ['Package:', inv.package_name],
    ['Billing Period:', inv.billing_period],
    ['Due Date:', inv.due_date],
    ['Currency:', inv.currency],
  ];
  let my = y + 32;
  for (const [k, v] of metaRows) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(122, 113, 103);
    doc.text(k, bx2, my);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(22, 20, 18);
    doc.text(String(v), bx2 + 72, my);
    my += 15;
  }

  y += billBoxH + 22;

  // Line Item Table
  doc.setFillColor(22, 20, 18);
  doc.roundedRect(SAFE_MARGIN_X, y, maxWidth, 26, 3, 3, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.8);
  doc.setTextColor(255, 255, 255);
  doc.text('SERVICE DESCRIPTION & MILESTONE', SAFE_MARGIN_X + 12, y + 17);
  doc.text('PERIOD', pageWidth - SAFE_MARGIN_X - 150, y + 17);
  doc.text('AMOUNT', pageWidth - SAFE_MARGIN_X - 12, y + 17, {align: 'right'});

  y += 26;
  const itemDesc = `${inv.package_name} — ${inv.installment_label}`;
  const itemDescLines = doc.splitTextToSize(itemDesc, maxWidth - 220);
  const rowH = Math.max(42, itemDescLines.length * 13 + 22);

  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(230, 221, 208);
  doc.rect(SAFE_MARGIN_X, y, maxWidth, rowH, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(22, 20, 18);
  doc.text(itemDescLines, SAFE_MARGIN_X + 12, y + 18);
  if (inv.notes) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(110, 103, 95);
    doc.text(doc.splitTextToSize(inv.notes, maxWidth - 220), SAFE_MARGIN_X + 12, y + 32);
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.6);
  doc.setTextColor(74, 69, 63);
  doc.text(inv.billing_period, pageWidth - SAFE_MARGIN_X - 150, y + 20);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(22, 20, 18);
  doc.text(
    `${inv.currency} ${Number(inv.total_amount).toLocaleString()}`,
    pageWidth - SAFE_MARGIN_X - 12,
    y + 20,
    {align: 'right'}
  );

  y += rowH + 22;

  // Totals Summary Block (Right aligned)
  const outstanding = Math.max(0, Number(inv.total_amount) - Number(inv.paid_amount));
  const summaryW = 240;
  const summaryX = pageWidth - SAFE_MARGIN_X - summaryW;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(74, 69, 63);
  doc.text('Total Billed:', summaryX, y);
  doc.setTextColor(22, 20, 18);
  doc.text(`${inv.currency} ${Number(inv.total_amount).toLocaleString()}`, pageWidth - SAFE_MARGIN_X - 8, y, {
    align: 'right',
  });

  y += 18;
  doc.setTextColor(74, 69, 63);
  doc.text('Paid Amount:', summaryX, y);
  doc.setTextColor(22, 163, 74);
  doc.text(`${inv.currency} ${Number(inv.paid_amount).toLocaleString()}`, pageWidth - SAFE_MARGIN_X - 8, y, {
    align: 'right',
  });

  y += 14;
  doc.setFillColor(250, 247, 242);
  doc.setDrawColor(180, 132, 83);
  doc.roundedRect(summaryX - 8, y, summaryW + 8, 28, 4, 4, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(22, 20, 18);
  doc.text('Outstanding Balance:', summaryX, y + 18);
  doc.setTextColor(154, 111, 66);
  doc.text(`${inv.currency} ${outstanding.toLocaleString()}`, pageWidth - SAFE_MARGIN_X - 8, y + 18, {
    align: 'right',
  });

  y += 52;

  // Payment Channels & Company Authorized Billing Signatory (strictly above footer)
  y = ensureSpace(doc, y, 108, bgDataUrl);
  const footBoxH = 92;
  doc.setFillColor(250, 247, 242);
  doc.setDrawColor(220, 209, 193);
  doc.roundedRect(SAFE_MARGIN_X, y, maxWidth, footBoxH, 5, 5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(154, 111, 66);
  doc.text('PAYMENT INSTRUCTIONS & VERIFICATION', SAFE_MARGIN_X + 14, y + 18);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(59, 54, 48);
  const payNotes = doc.splitTextToSize(
    'Please settle via Official ADGO Bank Transfer, JazzCash, or Easypaisa shown in your Client Portal Payments tab and upload your transaction reference for finance verification.',
    maxWidth - 190
  );
  doc.text(payNotes, SAFE_MARGIN_X + 14, y + 34);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(22, 20, 18);
  doc.text('Billing Support: support@adgodigital.co  |  +92 311 5256180', SAFE_MARGIN_X + 14, y + 76);

  if (companySigUrl) {
    try {
      doc.addImage(companySigUrl, 'PNG', pageWidth - SAFE_MARGIN_X - 155, y + 12, 140, 44);
    } catch {
      // ignore
    }
  }
  doc.setDrawColor(180, 132, 83);
  doc.line(pageWidth - SAFE_MARGIN_X - 155, y + 60, pageWidth - SAFE_MARGIN_X - 14, y + 60);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.setTextColor(22, 20, 18);
  doc.text('ADGO Finance Authorized', pageWidth - SAFE_MARGIN_X - 84, y + 74, {align: 'center'});

  addPageNumbersAboveFooter(doc);
  doc.save(`${inv.invoice_number}.pdf`);
}

export interface ReceiptPdfData {
  receipt_number: string;
  amount: number;
  currency: string;
  method: string;
  transaction_ref: string;
  verified_at: string;
  business_name: string;
  client_name: string;
  invoice_number: string;
}

export async function downloadReceiptPdf(rec: ReceiptPdfData): Promise<void> {
  const [JsPdf, bgDataUrl] = await Promise.all([getJsPdfConstructor(), getLetterheadDataUrl()]);
  const companySigUrl = getCompanyAuthorizedSignatureDataUrl();

  const doc = new JsPdf({unit: 'pt', format: 'a4'});
  const pageWidth = doc.internal.pageSize.getWidth();
  const maxWidth = pageWidth - SAFE_MARGIN_X * 2;

  drawLetterheadBackground(doc, bgDataUrl);

  let y = SAFE_TOP_Y;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(22, 20, 18);
  doc.text('OFFICIAL PAYMENT RECEIPT', SAFE_MARGIN_X, y);

  doc.setFontSize(10);
  doc.setTextColor(22, 163, 74);
  doc.text('VERIFIED & SETTLED', pageWidth - SAFE_MARGIN_X, y - 1, {align: 'right'});

  y += 8;
  doc.setDrawColor(180, 132, 83);
  doc.setLineWidth(1.5);
  doc.line(SAFE_MARGIN_X, y, SAFE_MARGIN_X + 140, y);
  doc.setDrawColor(230, 221, 208);
  doc.setLineWidth(0.75);
  doc.line(SAFE_MARGIN_X + 140, y, pageWidth - SAFE_MARGIN_X, y);
  y += 22;

  const rows: [string, string][] = [
    ['Receipt Number', rec.receipt_number],
    ['Received From', `${rec.business_name} (${rec.client_name})`],
    ['Invoice Reference', rec.invoice_number],
    ['Amount Paid', `${rec.currency} ${Number(rec.amount).toLocaleString()}`],
    ['Payment Method', rec.method.replace(/_/g, ' ').toUpperCase()],
    ['Transaction Reference', rec.transaction_ref],
    ['Verified Date', rec.verified_at],
    ['Settlement Status', 'VERIFIED & CONFIRMED'],
  ];

  doc.setFillColor(250, 247, 242);
  doc.setDrawColor(220, 209, 193);
  doc.roundedRect(SAFE_MARGIN_X, y, maxWidth, rows.length * 26 + 20, 5, 5, 'FD');

  let ry = y + 24;
  for (const [k, v] of rows) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.2);
    doc.setTextColor(122, 113, 103);
    doc.text(k, SAFE_MARGIN_X + 16, ry);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(22, 20, 18);
    doc.text(String(v), SAFE_MARGIN_X + 176, ry);
    ry += 26;
  }

  y += rows.length * 26 + 44;

  if (companySigUrl && y + 90 <= SAFE_BOTTOM_Y) {
    try {
      doc.addImage(companySigUrl, 'PNG', SAFE_MARGIN_X, y, 155, 48);
    } catch {
      // ignore
    }
    doc.setDrawColor(180, 132, 83);
    doc.line(SAFE_MARGIN_X, y + 52, SAFE_MARGIN_X + 170, y + 52);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(22, 20, 18);
    doc.text('ADGO Digital (Pvt.) Ltd. — Accounts & Finance', SAFE_MARGIN_X, y + 66);
  }

  doc.save(`${rec.receipt_number}.pdf`);
}

export interface ReportPdfData {
  title: string;
  report_type: string;
  report_date: string;
  service_category: string;
  summary: string;
  work_completed: string;
  client_notes?: string;
  business_name: string;
}

export async function downloadReportPdf(rep: ReportPdfData): Promise<void> {
  const [JsPdf, bgDataUrl] = await Promise.all([getJsPdfConstructor(), getLetterheadDataUrl()]);

  const doc = new JsPdf({unit: 'pt', format: 'a4'});
  const pageWidth = doc.internal.pageSize.getWidth();
  const maxWidth = pageWidth - SAFE_MARGIN_X * 2;

  drawLetterheadBackground(doc, bgDataUrl);

  let y = SAFE_TOP_Y;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(22, 20, 18);
  doc.text(`${rep.report_type.toUpperCase()} EXECUTION REPORT`, SAFE_MARGIN_X, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(110, 103, 95);
  doc.text(`${rep.business_name}  |  ${rep.service_category}  |  ${rep.report_date}`, pageWidth - SAFE_MARGIN_X, y - 1, {
    align: 'right',
  });

  y += 8;
  doc.setDrawColor(180, 132, 83);
  doc.setLineWidth(1.5);
  doc.line(SAFE_MARGIN_X, y, SAFE_MARGIN_X + 130, y);
  doc.setDrawColor(230, 221, 208);
  doc.setLineWidth(0.75);
  doc.line(SAFE_MARGIN_X + 130, y, pageWidth - SAFE_MARGIN_X, y);
  y += 22;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(22, 20, 18);
  const titleLines = doc.splitTextToSize(rep.title, maxWidth);
  doc.text(titleLines, SAFE_MARGIN_X, y);
  y += titleLines.length * 15 + 12;

  const sections: [string, string][] = [
    ['Executive Summary', rep.summary],
    ['Work Completed', rep.work_completed],
    ['Next Steps & Client Notes', rep.client_notes || 'No additional notes.'],
  ];

  for (const [heading, body] of sections) {
    y = ensureSpace(doc, y, 36, bgDataUrl);
    y = drawSectionHeading(doc, heading, y);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(59, 54, 48);
    const lines = doc.splitTextToSize(body, maxWidth);
    for (const line of lines) {
      y = ensureSpace(doc, y, 14, bgDataUrl);
      doc.text(line, SAFE_MARGIN_X, y);
      y += 13.5;
    }
    y += 12;
  }

  addPageNumbersAboveFooter(doc);
  doc.save(`ADGO-${rep.report_type}-report-${rep.report_date}.pdf`);
}
