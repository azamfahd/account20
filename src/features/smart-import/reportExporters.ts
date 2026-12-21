import * as XLSX from 'xlsx';
import { downloadWorkbook, exportHtmlToPdfFile } from '../../utils/fileSaver';
import { escapeHtml, getLocalDateString } from '../../utils/sanitize';
import type { ReportDataset, ReportCellValue } from './reportsEngine';

function formatCellForDisplay(val: ReportCellValue | undefined, isNumeric?: boolean): string {
  if (val === undefined || val === null || val === '') return '';
  if (typeof val === 'number' && isNumeric) {
    return Number.isInteger(val)
      ? val.toLocaleString('en-US')
      : val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  return String(val);
}

export async function exportReportToExcel(dataset: ReportDataset): Promise<string> {
  const wb = XLSX.utils.book_new();
  const headerRows: Array<Array<string | number>> = [
    [`${dataset.storeName} — ${dataset.title}`],
    [`الفترة: ${dataset.periodLabel} | ${dataset.subtitle} | تاريخ الإصدار: ${dataset.generatedAt}`],
    [],
    dataset.columns.map((c) => c.label),
  ];

  const bodyRows = dataset.rows.map((row) =>
    dataset.columns.map((col) => {
      const val = row[col.key];
      if (val === undefined || val === null) return '';
      return val;
    })
  );

  const footerRow = dataset.footerTotals
    ? [
        dataset.columns.map((col) => {
          const val = dataset.footerTotals?.[col.key];
          return val !== undefined && val !== null ? val : '';
        }),
      ]
    : [];

  const allRows = [...headerRows, ...bodyRows, ...footerRow];
  const ws = XLSX.utils.aoa_to_sheet(allRows);

  // Merge title and subtitle banners across all columns
  if (dataset.columns.length > 1) {
    ws['!merges'] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: dataset.columns.length - 1 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: dataset.columns.length - 1 } },
    ];
  }

  // Right-to-left sheet view
  ws['!views'] = [{ rightToLeft: true }] as any;

  // Auto column widths
  ws['!cols'] = dataset.columns.map((col) => {
    let maxLen = col.label.length + 4;
    for (const r of dataset.rows.slice(0, 200)) {
      const len = String(r[col.key] ?? '').length + 2;
      if (len > maxLen) maxLen = len;
    }
    return { wch: Math.min(Math.max(maxLen, 12), 40) };
  });

  XLSX.utils.book_append_sheet(wb, ws, dataset.sheetName.slice(0, 31));
  const fileName = `${dataset.filePrefix}_${getLocalDateString()}.xlsx`;
  await downloadWorkbook(wb, fileName);
  return fileName;
}

export async function exportReportToPdf(dataset: ReportDataset): Promise<string> {
  const kpiCardsHtml = dataset.kpis
    .map(
      (k) => `
        <div style="flex:1;min-width:120px;border:1px solid #e2e8f0;border-radius:10px;padding:8px 10px;background:#f8fafc;">
          <div style="font-size:10px;color:#64748b;font-weight:700;margin-bottom:3px;">${escapeHtml(k.label)}</div>
          <div style="font-size:13px;color:#0f172a;font-weight:900;direction:ltr;text-align:right;">${escapeHtml(k.value)}</div>
        </div>`
    )
    .join('');

  const thHtml = dataset.columns
    .map(
      (c) =>
        `<th style="padding:7px 6px;border:1px solid #cbd5e1;background:#0f766e;color:#ffffff;font-size:10px;font-weight:800;text-align:${c.align || 'right'};white-space:nowrap;">${escapeHtml(c.label)}</th>`
    )
    .join('');

  const bodyHtml = dataset.rows.length
    ? dataset.rows
        .map(
          (row, idx) => `
            <tr style="background:${idx % 2 === 0 ? '#ffffff' : '#f8fafc'};">
              ${dataset.columns
                .map((c) => {
                  const formatted = formatCellForDisplay(row[c.key], c.isNumeric);
                  const dir = c.isNumeric ? 'direction:ltr;' : '';
                  return `<td style="padding:6px 6px;border:1px solid #e2e8f0;font-size:10px;color:#1e293b;text-align:${c.align || 'right'};${dir}">${escapeHtml(formatted)}</td>`;
                })
                .join('')}
            </tr>`
        )
        .join('')
    : `<tr><td colspan="${dataset.columns.length}" style="padding:18px;text-align:center;color:#64748b;font-size:11px;border:1px solid #e2e8f0;">لا توجد بيانات مطابقة للفترة أو الفلتر المحدد</td></tr>`;

  const footerHtml = dataset.footerTotals
    ? `<tfoot>
        <tr style="background:#ecfdf5;font-weight:900;">
          ${dataset.columns
            .map((c) => {
              const formatted = formatCellForDisplay(dataset.footerTotals?.[c.key], c.isNumeric);
              const dir = c.isNumeric ? 'direction:ltr;' : '';
              return `<td style="padding:7px 6px;border:1px solid #99f6e4;font-size:10px;color:#065f46;font-weight:900;text-align:${c.align || 'right'};${dir}">${escapeHtml(formatted)}</td>`;
            })
            .join('')}
        </tr>
      </tfoot>`
    : '';

  const useLandscape = dataset.columns.length >= 8;
  const htmlWidthPx = useLandscape ? 1050 : 760;

  const html = `
    <div dir="rtl" style="font-family:'Cairo','Tajawal','Segoe UI',Tahoma,Arial,sans-serif;background:#ffffff;color:#0f172a;padding:14px 16px;width:${htmlWidthPx}px;box-sizing:border-box;">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #0f766e;padding-bottom:10px;margin-bottom:12px;">
        <div>
          <div style="font-size:11px;color:#0f766e;font-weight:800;">${escapeHtml(dataset.storeName)}</div>
          <h1 style="margin:3px 0 2px;font-size:17px;font-weight:900;color:#0f172a;">${escapeHtml(dataset.title)}</h1>
          <div style="font-size:10px;color:#475569;font-weight:600;">${escapeHtml(dataset.subtitle)}</div>
        </div>
        <div style="text-align:left;font-size:10px;color:#475569;line-height:1.6;">
          <div><strong>الفترة:</strong> ${escapeHtml(dataset.periodLabel)}</div>
          <div><strong>تاريخ الإصدار:</strong> ${escapeHtml(dataset.generatedAt)}</div>
          ${dataset.currency ? `<div><strong>العملة:</strong> ${escapeHtml(dataset.currency)}</div>` : ''}
        </div>
      </div>

      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
        ${kpiCardsHtml}
      </div>

      <table style="width:100%;border-collapse:collapse;table-layout:auto;">
        <thead>
          <tr>${thHtml}</tr>
        </thead>
        <tbody>
          ${bodyHtml}
        </tbody>
        ${footerHtml}
      </table>

      <div style="margin-top:14px;padding-top:8px;border-top:1px dashed #cbd5e1;display:flex;justify-content:space-between;font-size:9px;color:#64748b;">
        <span>تقرير محاسبي صادر آلياً من النظام — محلي ودقيق</span>
        <span>عدد السجلات: ${dataset.rows.length}</span>
      </div>
    </div>
  `;

  const fileName = `${dataset.filePrefix}_${getLocalDateString()}.pdf`;
  await exportHtmlToPdfFile(html, fileName, {
    orientation: useLandscape ? 'landscape' : 'portrait',
    format: 'a4',
    unit: 'mm',
    margin: 6,
  });
  return fileName;
}
