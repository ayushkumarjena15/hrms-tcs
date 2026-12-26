/** Makes the payslip and the tax slip as PDF files. Loaded only when somebody presses Download. */
import { jsPDF } from 'jspdf';
import { autoTable } from 'jspdf-autotable';
import { plain } from './money.js';
import { slabBreakdown, REGIME_NAMES } from './payrollTax.js';
import { payslipContent, regimeSteps, slabLabel, slipNotes, taxSlipContent, tdsByMonth } from './slipContent.js';

const MARGIN = 14;
const NAVY = [25, 34, 125];
const INK = [30, 41, 59];
const MUTED = [90, 102, 122];
const HEAD = [232, 237, 250];
const TOTAL = [241, 245, 249];

/** The built-in PDF fonts have no rupee or minus sign. */
const clean = (value) => String(value).replaceAll('₹', 'Rs. ').replaceAll('−', '-');

function startPdf({ title, subtitle, details }, company) {
  const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
  const right = pdf.internal.pageSize.getWidth() - MARGIN;
  pdf.setTextColor(...NAVY).setFont('helvetica', 'bold').setFontSize(14).text(clean(company.legalName || company.name), MARGIN, 19);
  pdf.setFontSize(13).text(clean(title), right, 17, { align: 'right' });
  pdf.setTextColor(...MUTED).setFont('helvetica', 'normal').setFontSize(9).text(clean(subtitle), right, 22, { align: 'right' });
  if (company.officeAddress) pdf.text(pdf.splitTextToSize(clean(company.officeAddress), 110)[0], MARGIN, 24);
  pdf.setDrawColor(...NAVY).setLineWidth(0.6).line(MARGIN, 28, right, 28);

  const pairs = [];
  for (let i = 0; i < details.length; i += 2) pairs.push([...details[i], ...(details[i + 1] || ['', ''])].map(clean));
  autoTable(pdf, {
    startY: 31,
    margin: { left: MARGIN, right: MARGIN },
    body: pairs,
    theme: 'plain',
    styles: { fontSize: 9, cellPadding: 1.1, textColor: INK },
    columnStyles: { 0: { textColor: MUTED, cellWidth: 32 }, 1: { fontStyle: 'bold' }, 2: { textColor: MUTED, cellWidth: 34 }, 3: { fontStyle: 'bold' } },
  });
  return pdf;
}

const below = (pdf, gap = 5) => pdf.lastAutoTable.finalY + gap;

/** A table with the first column to the left and the amounts to the right. `strong` has the numbers of the total rows. */
function addTable(pdf, { title, head, body, strong = [], ...options }) {
  let { startY = below(pdf) } = options;
  if (title) {
    if (startY > pdf.internal.pageSize.getHeight() - 45) {
      pdf.addPage();
      startY = 18;
    }
    pdf.setTextColor(...NAVY).setFont('helvetica', 'bold').setFontSize(10.5).text(clean(title), MARGIN, startY + 3);
    startY += 6;
  }
  autoTable(pdf, {
    margin: { left: MARGIN, right: MARGIN, top: 16, bottom: 18 },
    head: [head.map(clean)],
    body: body.map((row) => row.map((cell) => (typeof cell === 'object' ? { ...cell, content: clean(cell.content) } : clean(cell)))),
    theme: 'plain',
    styles: { fontSize: 8.8, cellPadding: { vertical: 1.5, horizontal: 2 }, textColor: INK, lineColor: [226, 232, 243], lineWidth: { bottom: 0.15 } },
    headStyles: { fillColor: HEAD, textColor: NAVY, fontStyle: 'bold' },
    rowPageBreak: 'avoid',
    ...options,
    startY,
    didParseCell: ({ cell, column, row, section }) => {
      if (column.index > 0) cell.styles.halign = 'right';
      if (section === 'body' && strong.includes(row.index)) Object.assign(cell.styles, { fontStyle: 'bold', fillColor: TOTAL });
    },
  });
}

function addNotes(pdf, notes) {
  let y = below(pdf, 6);
  const height = pdf.internal.pageSize.getHeight();
  pdf.setTextColor(...MUTED).setFont('helvetica', 'normal').setFontSize(8.5);
  for (const note of notes) {
    const lines = pdf.splitTextToSize(clean(note), pdf.internal.pageSize.getWidth() - 2 * MARGIN);
    if (y + lines.length * 4 > height - 18) {
      pdf.addPage();
      y = 18;
    }
    pdf.text(lines, MARGIN, y);
    y += lines.length * 4 + 1;
  }
}

function finish(pdf, employee) {
  const pages = pdf.getNumberOfPages();
  const [width, height] = [pdf.internal.pageSize.getWidth(), pdf.internal.pageSize.getHeight()];
  const made = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  pdf.setTextColor(...MUTED).setFont('helvetica', 'normal').setFontSize(7.5);
  const [owner] = pdf.splitTextToSize(clean(`Confidential · ${employee.name} (${employee.id})`), width - 2 * MARGIN);
  for (let page = 1; page <= pages; page += 1) {
    pdf.setPage(page);
    pdf.text(owner, MARGIN, height - 12.5);
    pdf.text(`Made by the HR portal on ${made}. No signature is needed.`, MARGIN, height - 9);
    pdf.text(`Page ${page} of ${pages}`, width - MARGIN, height - 9, { align: 'right' });
  }
  return pdf;
}

export function makePayslipPdf(slip, company) {
  const content = payslipContent(slip);
  const pdf = startPdf(content, company);
  const half = pdf.internal.pageSize.getWidth() / 2;
  const startY = below(pdf);
  const amounts = ([label, ...values]) => [label, ...values.map(plain)];
  const slipTable = (title, rows, sum, margin) =>
    addTable(pdf, { startY, margin, head: [title, 'Month', 'Since April'], body: [...rows, sum].map(amounts), strong: [rows.length] });
  slipTable('Earnings', content.earnings, content.grossPay, { left: MARGIN, right: half + 2 });
  const earningsEnd = pdf.lastAutoTable.finalY;
  slipTable('Deductions', content.deductions, content.totalDeductions, { left: half + 2, right: MARGIN });

  autoTable(pdf, {
    startY: Math.max(earningsEnd, pdf.lastAutoTable.finalY) + 6,
    margin: { left: MARGIN, right: MARGIN },
    body: [[`Net pay\n${content.netPayInWords}`, clean(`₹${plain(content.netPay)}`)]],
    theme: 'plain',
    styles: { fillColor: [236, 253, 245], textColor: [21, 101, 52], fontSize: 9.5, cellPadding: 3.5, valign: 'middle' },
    columnStyles: { 1: { halign: 'right', fontStyle: 'bold', fontSize: 14, cellWidth: 60 } },
  });
  addNotes(pdf, [content.employerNote, 'All amounts are in rupees.', ...slipNotes(slip)].filter(Boolean));
  return finish(pdf, slip.employee);
}

export function makeTaxSlipPdf(slip, company) {
  const { result, declaration, taxYear } = slip;
  const content = taxSlipContent(slip);
  const pdf = startPdf(content, company);
  const { selected, regime } = result;
  const wide = { colSpan: 4 };

  addTable(pdf, {
    head: content.columns,
    body: content.rows.map((row) => {
      if (row.section) return [{ content: row.section, colSpan: 5, styles: { fontStyle: 'bold', textColor: NAVY, cellPadding: { top: 3.2, bottom: 1.4, horizontal: 2 } } }];
      if (row.cells) return [row.label, ...row.cells.map(plain)];
      return [{ content: row.label, ...wide }, plain(row.value)];
    }),
    strong: content.rows.flatMap((row, index) => (row.strong ? [index] : [])),
  });

  const slabs = slabBreakdown(selected.taxableIncome, regime, declaration.ageGroup);
  addTable(pdf, {
    title: `${REGIME_NAMES[regime]} slabs`,
    head: ['Income', 'Rate', 'Your income in it', 'Tax'],
    body: [
      ...slabs.map((s) => [slabLabel(s), `${Math.round(s.rate * 100)}%`, plain(s.amount), plain(s.tax)]),
      ['Total', '', plain(selected.taxableIncome), plain(slabs.reduce((t, s) => t + s.tax, 0))],
    ],
    strong: [slabs.length],
  });

  const steps = regimeSteps(result, taxYear);
  addTable(pdf, {
    title: 'New and old regime compared',
    head: ['Step', REGIME_NAMES.new, REGIME_NAMES.old],
    body: steps.map((s) => [s.label, s.show('new'), s.show('old')]),
    strong: steps.flatMap((s, index) => (s.strong ? [index] : [])),
  });

  addTable(pdf, {
    title: 'Tax taken month by month',
    head: ['Month', 'Gross', 'TDS', 'Total TDS'],
    body: tdsByMonth(result.months).map((m) => [`${m.label}${m.projected ? ' (projected)' : ''}`, plain(m.gross), plain(m.tds), plain(m.total)]),
  });

  if (regime === 'old' && result.hraRows.length > 0) {
    addTable(pdf, {
      title: 'HRA exemption',
      head: ['Month', 'Rent paid', 'HRA received', 'Basic', `${result.hraRows[0].metro ? '50%' : '40%'} of Basic`, 'Rent less 10% of Basic', 'Exempt (lowest)'],
      body: result.hraRows.map((h) => [h.label, ...[h.rent, h.hra, h.basic, h.cityLimit, h.rentLimit, h.exempt].map(plain)]),
    });
  }
  if (selected.viaRows.length > 0) {
    addTable(pdf, {
      title: 'Claims and their limits',
      head: ['Claim', 'Declared', 'Counted'],
      body: selected.viaRows.map((v) => [v.label, plain(v.amount), plain(v.allowed)]),
    });
  }
  addNotes(pdf, ['All amounts are in rupees.', ...slipNotes(slip)]);
  return finish(pdf, slip.employee);
}

/** kind: 'payslip' or 'tax-slip' */
export function downloadSlip(kind, slip, company) {
  const pdf = (kind === 'payslip' ? makePayslipPdf : makeTaxSlipPdf)(slip, company);
  pdf.setProperties({ title: `${kind === 'payslip' ? 'Payslip' : 'Tax slip'} ${slip.periodLabel}`, author: company.legalName || company.name });
  pdf.save(`${kind}-${slip.employee.id}-${slip.periodLabel.replace(' ', '-')}.pdf`);
}
