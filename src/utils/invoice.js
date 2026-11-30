import { formatWhen } from './money';
import { getInvoice } from '../api/booking';
import { saveBlob } from './download';

// jsPDF's built-in fonts have no rupee sign, so amounts are written "Rs. 1,500.00".
const rs = (n) => `Rs. ${Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Pure: the money lines, in order. Zero lines the customer was never charged are left out. */
export function invoiceLines(inv) {
  const lines = [[`Bike rental (${inv.billedDays} day${inv.billedDays > 1 ? 's' : ''})`, rs(inv.rental)]];
  if (Number(inv.delivery) !== 0) lines.push(['Delivery', rs(inv.delivery)]);
  if (Number(inv.discount) !== 0) lines.push(['Discount', `- ${rs(inv.discount)}`]);
  if (Number(inv.tax) !== 0) lines.push(['Tax', rs(inv.tax)]);
  if (Number(inv.deposit) !== 0) lines.push(['Refundable security deposit', rs(inv.deposit)]);
  return lines;
}

/** Draws the invoice on a jsPDF document. All numbers come from the server's stored booking. */
export function drawInvoice(doc, inv) {
  const L = 18, R = 192;
  let y = 22;
  const text = (s, x, yy, opts) => doc.text(String(s ?? ''), x, yy, opts);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(20); text('INVOICE', L, y);
  doc.setFontSize(11); text(inv.business?.legalName || 'Bike rental', R, y, { align: 'right' });
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9);
  const biz = [inv.business?.address, inv.business?.gstin && `GSTIN: ${inv.business.gstin}`, inv.business?.phone, inv.business?.email].filter(Boolean);
  biz.forEach((l, i) => text(l, R, y + 6 + i * 4.5, { align: 'right' }));
  y += 10;
  doc.setFontSize(10);
  text(`Invoice no: ${inv.invoiceNumber}`, L, y); text(`Date: ${formatWhen(inv.issuedAt)}`, L, y + 5.5);
  y = Math.max(y + 16, 22 + 6 + biz.length * 4.5 + 6);
  doc.setFont('helvetica', 'bold'); text('Billed to', L, y); doc.setFont('helvetica', 'normal');
  text(inv.customerName, L, y + 5.5); text(inv.customerPhone, L, y + 11); text(inv.customerEmail, L, y + 16.5);
  doc.setFont('helvetica', 'bold'); text('Rental', 110, y); doc.setFont('helvetica', 'normal');
  text(inv.bikeName, 110, y + 5.5); text(`Pickup: ${formatWhen(inv.pickup)}`, 110, y + 11); text(`Return: ${formatWhen(inv.return)}`, 110, y + 16.5);
  if (inv.deliveryRequested && inv.deliveryAddress) text(`Delivery: ${inv.deliveryAddress}`.slice(0, 80), 110, y + 22);
  y += 34;
  doc.setDrawColor(200); doc.line(L, y, R, y); y += 7;
  invoiceLines(inv).forEach(([label, amount]) => { text(label, L, y); text(amount, R, y, { align: 'right' }); y += 7; });
  doc.line(L, y - 3, R, y - 3); y += 3;
  doc.setFont('helvetica', 'bold'); text('Total', L, y); text(rs(inv.total), R, y, { align: 'right' }); y += 7;
  doc.setFont('helvetica', 'normal'); text('Paid online', L, y); text(rs(inv.paidOnline), R, y, { align: 'right' }); y += 7;
  doc.setFont('helvetica', 'bold'); text('Balance due', L, y); text(rs(inv.balanceDue), R, y, { align: 'right' });
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(120);
  text('This is a computer-generated invoice for your bike rental booking.', L, 280);
  return doc;
}

/** Fetches the invoice from the server and downloads it as a PDF. jsPDF is loaded only when someone clicks. */
export async function downloadInvoice(reference) {
  const [{ jsPDF }, inv] = await Promise.all([import('jspdf'), getInvoice(reference)]);
  const doc = drawInvoice(new jsPDF({ unit: 'mm', format: 'a4' }), inv);
  saveBlob(doc.output('blob'), `invoice_${inv.invoiceNumber}.pdf`);
}
