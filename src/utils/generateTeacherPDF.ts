// ─── Teacher Report PDF Generator ────────────────────────────────────────────
// Generates a styled dark-themed PDF matching the app's design using jsPDF.
// Supports: GPS Attendance report, Salary/Lecture report, or Combined.

import jsPDF from 'jspdf';

const PRICE_PER_LECTURE = 100;

// ── Color palette matching the app ──────────────────────────────────────────
const C = {
  bg: [17, 24, 39] as [number, number, number],          // gray-900 #111827
  surface: [31, 41, 55] as [number, number, number],     // gray-800 #1F2937
  surface2: [55, 65, 81] as [number, number, number],    // gray-700 #374151
  indigo: [99, 102, 241] as [number, number, number],    // indigo-500
  indigoDim: [67, 56, 202] as [number, number, number],  // indigo-700
  emerald: [52, 211, 153] as [number, number, number],   // emerald-400
  amber: [251, 191, 36] as [number, number, number],     // amber-400
  red: [248, 113, 113] as [number, number, number],      // red-400
  gray100: [243, 244, 246] as [number, number, number],  // gray-100
  gray300: [209, 213, 219] as [number, number, number],  // gray-300
  gray400: [156, 163, 175] as [number, number, number],  // gray-400
  gray500: [107, 114, 128] as [number, number, number],  // gray-500
  white: [255, 255, 255] as [number, number, number],
};

export interface GpsRecord {
  id: string;
  date: string;
  check_in_at: string | null;
  check_out_at: string | null;
  check_in_distance_m: number | null;
  is_verified: boolean;
}

export interface LectureRecord {
  id: string;
  date: string;
  name: string;
  price: number;
  type: 'qr' | 'manual';
  groupName?: string;
  notes?: string;
}

export interface TeacherPDFData {
  teacher: {
    full_name: string;
    phone?: string;
  };
  gpsRecords?: GpsRecord[];
  lectureRecords?: LectureRecord[];
  month?: string; // e.g. "أكتوبر 2026"
  totalSalary?: number;
}

// ── Format helpers ────────────────────────────────────────────────────────────
function fmtTime(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
}

function diffMinutes(start: string | null, end: string | null): string {
  if (!start || !end) return '—';
  const diff = Math.round((new Date(end).getTime() - new Date(start).getTime()) / 60000);
  if (diff < 0) return 'مشبوه';
  const h = Math.floor(diff / 60);
  const m = diff % 60;
  return h > 0 ? `${h}س ${m}د` : `${m} دقيقة`;
}

// ── PDF builder ───────────────────────────────────────────────────────────────
export function generateTeacherPDF(
  data: TeacherPDFData,
  mode: 'gps' | 'salary' | 'combined' = 'combined'
) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  const pageW = 210;
  const pageH = 297;
  const margin = 14;
  const contentW = pageW - margin * 2;

  // RTL note: jsPDF doesn't natively support RTL text direction, so we write
  // Arabic text and rely on the font's bidi. We set x to pageW - margin for
  // right-aligned text and calculate positions accordingly.

  // ── Background ──────────────────────────────────────────────────────────────
  doc.setFillColor(...C.bg);
  doc.rect(0, 0, pageW, pageH, 'F');

  let y = 0; // current Y cursor

  // ── Header banner ────────────────────────────────────────────────────────────
  doc.setFillColor(...C.indigoDim);
  doc.rect(0, 0, pageW, 36, 'F');

  // App name (top left in Arabic)
  doc.setTextColor(...C.white);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text('Educational Center', margin, 10);

  // Teacher name (centered big)
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  const nameText = data.teacher.full_name;
  const nameW = doc.getTextWidth(nameText);
  doc.text(nameText, (pageW - nameW) / 2, 20);

  // Report type label
  const typeLabel =
    mode === 'gps' ? 'تقرير الحضور والانصراف (GPS)' :
    mode === 'salary' ? 'تقرير الرواتب والمحاضرات' :
    'التقرير الشامل — الحضور والمحاضرات';
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  const labelW = doc.getTextWidth(typeLabel);
  doc.text(typeLabel, (pageW - labelW) / 2, 30);

  y = 44;

  // ── Sub-header row ───────────────────────────────────────────────────────────
  doc.setFillColor(...C.surface);
  doc.roundedRect(margin, y, contentW, 14, 3, 3, 'F');

  doc.setFontSize(9);
  doc.setTextColor(...C.gray300);
  // Phone on left
  if (data.teacher.phone) {
    doc.text(`Tel: ${data.teacher.phone}`, margin + 3, y + 9);
  }
  // Date generated on right
  const nowStr = new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });
  const dateGenW = doc.getTextWidth(`تاريخ الإصدار: ${nowStr}`);
  doc.text(`تاريخ الإصدار: ${nowStr}`, pageW - margin - dateGenW - 3, y + 9);
  if (data.month) {
    const mW = doc.getTextWidth(`الشهر: ${data.month}`);
    doc.text(`الشهر: ${data.month}`, (pageW - mW) / 2, y + 9);
  }
  y += 20;

  // ─────────────────────────────────────────────────────────────────────────────
  // ── GPS Section ──────────────────────────────────────────────────────────────
  // ─────────────────────────────────────────────────────────────────────────────
  if ((mode === 'gps' || mode === 'combined') && data.gpsRecords) {
    y = drawSectionHeader(doc, y, pageW, margin, contentW, 'سجل الحضور والانصراف — GPS', C.emerald);
    y += 4;

    const gpsRecords = data.gpsRecords;

    if (gpsRecords.length === 0) {
      doc.setFontSize(10);
      doc.setTextColor(...C.gray400);
      doc.text('لا توجد سجلات GPS', pageW / 2, y + 6, { align: 'center' });
      y += 16;
    } else {
      // Stats row
      const verifiedCount = gpsRecords.filter(r => r.is_verified).length;
      const checkedOutCount = gpsRecords.filter(r => !!r.check_out_at).length;
      y = drawStatsRow(doc, y, pageW, margin, contentW, [
        { label: 'إجمالي السجلات', value: String(gpsRecords.length), color: C.indigo },
        { label: 'موثق GPS', value: String(verifiedCount), color: C.emerald },
        { label: 'أنصرف', value: String(checkedOutCount), color: C.amber },
      ]);
      y += 4;

      // Table header
      y = drawTableHeader(doc, y, margin, contentW, ['التاريخ', 'الحضور', 'الانصراف', 'المدة', 'الحالة'], C.indigoDim);

      // Table rows
      for (const r of gpsRecords) {
        if (y > pageH - 20) {
          doc.addPage();
          doc.setFillColor(...C.bg);
          doc.rect(0, 0, pageW, pageH, 'F');
          y = 14;
        }
        const rowH = 10;
        const cols = [
          r.date,
          fmtTime(r.check_in_at),
          fmtTime(r.check_out_at),
          diffMinutes(r.check_in_at, r.check_out_at),
          r.is_verified ? 'موثق ✓' : 'خارج النطاق',
        ];
        const colWidths = [contentW * 0.22, contentW * 0.18, contentW * 0.18, contentW * 0.18, contentW * 0.24];
        const rowBg: [number, number, number] = gpsRecords.indexOf(r) % 2 === 0 ? C.surface : C.bg;
        doc.setFillColor(...rowBg);
        doc.rect(margin, y, contentW, rowH, 'F');
        let xPos = margin;
        for (let i = 0; i < cols.length; i++) {
          const textColor = i === 4
            ? (r.is_verified ? C.emerald : C.amber)
            : i === 1 ? C.emerald
            : i === 2 ? C.red
            : C.gray300;
          doc.setTextColor(...textColor);
          doc.setFontSize(8);
          doc.text(cols[i], xPos + colWidths[i] / 2, y + 6.5, { align: 'center' });
          xPos += colWidths[i];
        }
        // bottom line
        doc.setDrawColor(...C.surface2);
        doc.line(margin, y + rowH, margin + contentW, y + rowH);
        y += rowH;
      }
    }
    y += 8;
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // ── Salary Section ───────────────────────────────────────────────────────────
  // ─────────────────────────────────────────────────────────────────────────────
  if ((mode === 'salary' || mode === 'combined') && data.lectureRecords) {
    // New page for combined if needed and we already used significant space
    if (mode === 'combined' && y > 160) {
      doc.addPage();
      doc.setFillColor(...C.bg);
      doc.rect(0, 0, pageW, pageH, 'F');
      y = 14;
    }

    y = drawSectionHeader(doc, y, pageW, margin, contentW, 'تقرير المحاضرات والراتب', C.amber);
    y += 4;

    const lectures = data.lectureRecords;
    const totalSalary = data.totalSalary ?? lectures.reduce((s, l) => s + l.price, 0);
    const qrCount = lectures.filter(l => l.type === 'qr').length;
    const manualCount = lectures.filter(l => l.type === 'manual').length;

    // Stats row
    y = drawStatsRow(doc, y, pageW, margin, contentW, [
      { label: 'إجمالي المحاضرات', value: String(lectures.length), color: C.indigo },
      { label: 'محاضرات QR', value: String(qrCount), color: C.indigo },
      { label: 'يدوية', value: String(manualCount), color: C.emerald },
    ]);
    y += 4;

    // Salary total box
    doc.setFillColor(43, 36, 10);
    doc.roundedRect(margin, y, contentW, 16, 3, 3, 'F');
    doc.setDrawColor(...C.amber);
    doc.setLineWidth(0.5);
    doc.roundedRect(margin, y, contentW, 16, 3, 3, 'S');
    doc.setLineWidth(0.1);
    doc.setTextColor(...C.amber);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    const salaryText = `إجمالي الراتب: ${totalSalary.toLocaleString('ar-EG')} جنيه`;
    const stW = doc.getTextWidth(salaryText);
    doc.text(salaryText, (pageW - stW) / 2, y + 10);
    doc.setFont('helvetica', 'normal');
    y += 22;

    if (lectures.length === 0) {
      doc.setFontSize(10);
      doc.setTextColor(...C.gray400);
      doc.text('لا توجد محاضرات مسجلة', pageW / 2, y + 6, { align: 'center' });
      y += 16;
    } else {
      // Table header
      y = drawTableHeader(doc, y, margin, contentW, ['التاريخ', 'اسم المحاضرة / المجموعة', 'النوع', 'السعر (ج)'], C.indigoDim);

      for (const lec of lectures) {
        if (y > pageH - 20) {
          doc.addPage();
          doc.setFillColor(...C.bg);
          doc.rect(0, 0, pageW, pageH, 'F');
          y = 14;
        }
        const rowH = 10;
        const colWidths = [contentW * 0.20, contentW * 0.45, contentW * 0.18, contentW * 0.17];
        const rowBg: [number, number, number] = lectures.indexOf(lec) % 2 === 0 ? C.surface : C.bg;
        doc.setFillColor(...rowBg);
        doc.rect(margin, y, contentW, rowH, 'F');

        const nameOrGroup = lec.name || lec.groupName || '—';
        const cols = [lec.date, nameOrGroup, lec.type === 'qr' ? 'QR' : 'يدوي', String(lec.price)];
        const colColors: [number, number, number][] = [
          C.indigo, C.gray100, lec.type === 'qr' ? C.indigo : C.emerald, C.amber,
        ];
        let xPos = margin;
        for (let i = 0; i < cols.length; i++) {
          doc.setTextColor(...colColors[i]);
          doc.setFontSize(8);
          // truncate long text
          let text = cols[i];
          if (doc.getTextWidth(text) > colWidths[i] - 4) {
            while (doc.getTextWidth(text + '...') > colWidths[i] - 4 && text.length > 3) {
              text = text.slice(0, -1);
            }
            text += '...';
          }
          doc.text(text, xPos + colWidths[i] / 2, y + 6.5, { align: 'center' });
          xPos += colWidths[i];
        }
        doc.setDrawColor(...C.surface2);
        doc.line(margin, y + rowH, margin + contentW, y + rowH);
        y += rowH;
      }
    }
    y += 8;
  }

  // ── Footer on every page ──────────────────────────────────────────────────────
  const totalPages = (doc as any).internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFillColor(...C.surface);
    doc.rect(0, pageH - 10, pageW, 10, 'F');
    doc.setFontSize(7);
    doc.setTextColor(...C.gray500);
    doc.text(`صفحة ${i} / ${totalPages}`, margin, pageH - 3);
    doc.text('Educational Center — تقرير سري', pageW - margin, pageH - 3, { align: 'right' });
  }

  // ── Save ──────────────────────────────────────────────────────────────────────
  const safeName = data.teacher.full_name.replace(/\s+/g, '_');
  const modeLabel = mode === 'gps' ? 'GPS' : mode === 'salary' ? 'Salary' : 'Report';
  doc.save(`${safeName}_${modeLabel}_${new Date().toISOString().split('T')[0]}.pdf`);
}

// ── Shared drawing helpers ─────────────────────────────────────────────────────
function drawSectionHeader(
  doc: jsPDF,
  y: number,
  _pageW: number,
  margin: number,
  contentW: number,
  title: string,
  accentColor: [number, number, number]
): number {
  // Accent bar
  doc.setFillColor(...accentColor);
  doc.rect(margin, y, 3, 14, 'F');
  // Background strip
  doc.setFillColor(31, 41, 55);
  doc.rect(margin + 3, y, contentW - 3, 14, 'F');
  // Text
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...accentColor);
  doc.text(title, margin + 8, y + 9.5);
  doc.setFont('helvetica', 'normal');
  return y + 16;
}

function drawStatsRow(
  doc: jsPDF,
  y: number,
  _pageW: number,
  margin: number,
  contentW: number,
  stats: { label: string; value: string; color: [number, number, number] }[]
): number {
  const boxW = (contentW - (stats.length - 1) * 4) / stats.length;
  for (let i = 0; i < stats.length; i++) {
    const x = margin + i * (boxW + 4);
    doc.setFillColor(31, 41, 55);
    doc.roundedRect(x, y, boxW, 18, 3, 3, 'F');
    doc.setDrawColor(...stats[i].color);
    doc.setLineWidth(0.4);
    doc.roundedRect(x, y, boxW, 18, 3, 3, 'S');
    doc.setLineWidth(0.1);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...stats[i].color);
    const vW = doc.getTextWidth(stats[i].value);
    doc.text(stats[i].value, x + (boxW - vW) / 2, y + 10);
    doc.setFontSize(7);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(156, 163, 175);
    const lW = doc.getTextWidth(stats[i].label);
    doc.text(stats[i].label, x + (boxW - lW) / 2, y + 16);
  }
  return y + 22;
}

function drawTableHeader(
  doc: jsPDF,
  y: number,
  margin: number,
  contentW: number,
  cols: string[],
  bgColor: [number, number, number]
): number {
  const headerH = 10;
  doc.setFillColor(...bgColor);
  doc.rect(margin, y, contentW, headerH, 'F');
  const colW = contentW / cols.length;
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(243, 244, 246);
  for (let i = 0; i < cols.length; i++) {
    doc.text(cols[i], margin + i * colW + colW / 2, y + 7, { align: 'center' });
  }
  doc.setFont('helvetica', 'normal');
  return y + headerH;
}
