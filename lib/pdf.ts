'use client';

import {jsPDF} from 'jspdf';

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
}

export function downloadContractPdf(c: ContractPdfData) {
  const doc = new jsPDF({unit: 'pt', format: 'a4'});
  const margin = 48;
  const pageWidth = doc.internal.pageSize.getWidth();
  const maxWidth = pageWidth - margin * 2;

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 82, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.text('ADGO DIGITAL — SERVICE AGREEMENT', margin, 38);
  doc.setFontSize(10);
  doc.setTextColor(148, 163, 184);
  doc.text(`Contract ID: ${c.contract_number}  |  Version ${c.version}  |  Effective: ${c.start_date}`, margin, 60);

  let y = 112;
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(11);
  doc.text(`Client: ${c.client_name} (${c.business_name})`, margin, y);
  y += 18;
  doc.text(`Package: ${c.package_name} — ${c.currency} ${Number(c.monthly_price).toLocaleString()}`, margin, y);
  y += 24;

  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  const lines = doc.splitTextToSize(c.body_text, maxWidth);
  for (const line of lines) {
    if (y > 720) {
      doc.addPage();
      y = 50;
    }
    doc.text(line, margin, y);
    y += 14;
  }

  if (y > 640) {
    doc.addPage();
    y = 50;
  }

  y += 16;
  doc.setDrawColor(203, 213, 225);
  doc.line(margin, y, pageWidth - margin, y);
  y += 20;

  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('Electronic Signature & Audit Trail', margin, y);
  y += 12;

  if (c.signature_data_url && c.signature_data_url.startsWith('data:image/')) {
    try {
      doc.addImage(c.signature_data_url, 'PNG', margin, y, 180, 64);
      y += 74;
    } catch {
      y += 16;
    }
  }

  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(`Signed by: ${c.signer_name}`, margin, y);
  doc.text(`Timestamp: ${c.signed_at}  |  IP: ${c.signer_ip}`, margin, y + 14);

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
}

export function downloadInvoicePdf(inv: InvoicePdfData) {
  const doc = new jsPDF({unit: 'pt', format: 'a4'});
  const margin = 48;
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 88, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20);
  doc.text('ADGO DIGITAL', margin, 40);
  doc.setFontSize(10);
  doc.setTextColor(148, 163, 184);
  doc.text('Trade Center, Gulberg Greens, Islamabad · support@adgodigital.co', margin, 62);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.text(`INVOICE ${inv.invoice_number}`, pageWidth - margin, 42, {align: 'right'});
  doc.setFontSize(10);
  doc.text(`Status: ${inv.status.toUpperCase()}`, pageWidth - margin, 62, {align: 'right'});

  let y = 126;
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(11);
  doc.text('Billed To:', margin, y);
  doc.setFontSize(10);
  doc.text(`${inv.business_name}`, margin, y + 18);
  doc.text(`${inv.client_name} · ${inv.client_email}`, margin, y + 34);

  doc.text(`Due Date: ${inv.due_date}`, pageWidth - margin, y + 18, {align: 'right'});
  doc.text(`Period: ${inv.billing_period}`, pageWidth - margin, y + 34, {align: 'right'});

  y += 72;
  doc.setFillColor(241, 245, 249);
  doc.rect(margin, y, pageWidth - margin * 2, 28, 'F');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('Description', margin + 12, y + 18);
  doc.text('Amount', pageWidth - margin - 12, y + 18, {align: 'right'});

  y += 46;
  doc.text(`${inv.package_name} — ${inv.installment_label}`, margin + 12, y);
  doc.text(`${inv.currency} ${Number(inv.total_amount).toLocaleString()}`, pageWidth - margin - 12, y, {
    align: 'right',
  });

  const outstanding = Math.max(0, Number(inv.total_amount) - Number(inv.paid_amount));
  y += 40;
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, y, pageWidth - margin, y);
  y += 22;
  doc.text('Total Billed:', pageWidth - 220, y);
  doc.text(`${inv.currency} ${Number(inv.total_amount).toLocaleString()}`, pageWidth - margin - 12, y, {align: 'right'});
  y += 18;
  doc.text('Paid Amount:', pageWidth - 220, y);
  doc.text(`${inv.currency} ${Number(inv.paid_amount).toLocaleString()}`, pageWidth - margin - 12, y, {align: 'right'});
  y += 22;
  doc.setFontSize(12);
  doc.text('Outstanding Balance:', pageWidth - 220, y);
  doc.text(`${inv.currency} ${outstanding.toLocaleString()}`, pageWidth - margin - 12, y, {align: 'right'});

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

export function downloadReceiptPdf(rec: ReceiptPdfData) {
  const doc = new jsPDF({unit: 'pt', format: 'a4'});
  const margin = 48;
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFillColor(22, 163, 74);
  doc.rect(0, 0, pageWidth, 84, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.text('ADGO DIGITAL — PAYMENT RECEIPT', margin, 40);
  doc.setFontSize(10);
  doc.text(`Receipt No: ${rec.receipt_number}  |  Verified Payment Confirmation`, margin, 60);

  let y = 128;
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(11);
  const rows: [string, string][] = [
    ['Received From', `${rec.business_name} (${rec.client_name})`],
    ['Invoice Reference', rec.invoice_number],
    ['Amount Paid', `${rec.currency} ${Number(rec.amount).toLocaleString()}`],
    ['Payment Method', rec.method.replace(/_/g, ' ').toUpperCase()],
    ['Transaction Reference', rec.transaction_ref],
    ['Verified At', rec.verified_at],
    ['Status', 'VERIFIED & SETTLED'],
  ];

  for (const [k, v] of rows) {
    doc.setTextColor(100, 116, 139);
    doc.text(k, margin, y);
    doc.setTextColor(15, 23, 42);
    doc.text(v, margin + 170, y);
    y += 24;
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

export function downloadReportPdf(rep: ReportPdfData) {
  const doc = new jsPDF({unit: 'pt', format: 'a4'});
  const margin = 48;
  const pageWidth = doc.internal.pageSize.getWidth();
  const maxWidth = pageWidth - margin * 2;

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 82, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.text(`ADGO DIGITAL — ${rep.report_type.toUpperCase()} REPORT`, margin, 38);
  doc.setFontSize(10);
  doc.setTextColor(148, 163, 184);
  doc.text(`${rep.business_name}  |  ${rep.service_category}  |  ${rep.report_date}`, margin, 58);

  let y = 114;
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(13);
  doc.text(rep.title, margin, y);
  y += 24;

  const sections: [string, string][] = [
    ['Executive Summary', rep.summary],
    ['Work Completed', rep.work_completed],
    ['Next Steps & Client Notes', rep.client_notes || 'No additional notes.'],
  ];

  for (const [heading, body] of sections) {
    doc.setFontSize(11);
    doc.setTextColor(30, 64, 175);
    doc.text(heading, margin, y);
    y += 16;
    doc.setFontSize(10);
    doc.setTextColor(51, 65, 85);
    const lines = doc.splitTextToSize(body, maxWidth);
    for (const line of lines) {
      if (y > 740) {
        doc.addPage();
        y = 50;
      }
      doc.text(line, margin, y);
      y += 14;
    }
    y += 14;
  }

  doc.save(`ADGO-${rep.report_type}-report-${rep.report_date}.pdf`);
}
