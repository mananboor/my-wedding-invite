import { jsPDF } from 'jspdf';
import { RsvpEntry, WeddingConfig } from '../types/wedding';

export async function downloadTicketPdf(
  config: WeddingConfig,
  entry: RsvpEntry
): Promise<void> {
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback fonts if font loading fails
    }
  }

  const width = 1200;
  const height = 800;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  // 1. Royal Sapphire Outer Background
  ctx.fillStyle = '#254F8C';
  ctx.fillRect(0, 0, width, height);

  // Subtle decorative corner accents on Royal Blue
  ctx.strokeStyle = 'rgba(242, 178, 4, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, width - 48, height - 48);

  // 2. Inner Warm Alabaster Ivory Card
  const cardX = 54;
  const cardY = 54;
  const cardW = width - 108;
  const cardH = height - 108;
  ctx.fillStyle = '#F7F5EF';
  ctx.fillRect(cardX, cardY, cardW, cardH);

  // Gold double hairline border inside card
  ctx.strokeStyle = '#D49B1A';
  ctx.lineWidth = 3;
  ctx.strokeRect(cardX + 16, cardY + 16, cardW - 32, cardH - 32);
  ctx.strokeStyle = 'rgba(212, 155, 26, 0.45)';
  ctx.lineWidth = 1;
  ctx.strokeRect(cardX + 26, cardY + 26, cardW - 52, cardH - 52);

  // 3. Top Header Row
  ctx.direction = 'rtl';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#9E7200';
  ctx.font = '600 24px "IBM Plex Sans Arabic", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('بطاقة دخول رقمية · حفل زفاف', width - 110, 130);

  ctx.fillStyle = '#254F8C';
  ctx.font = '700 28px "Amiri", Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(config.monogram, 110, 130);

  // Couple Names Headline
  ctx.textAlign = 'center';
  ctx.fillStyle = '#142B4D';
  ctx.font = '700 62px "Amiri", Georgia, serif';
  ctx.fillText(`${config.groomName}  و  ${config.brideName}`, width / 2, 225);

  // Divider line
  ctx.strokeStyle = 'rgba(20, 43, 77, 0.14)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(140, 290);
  ctx.lineTo(width - 140, 290);
  ctx.stroke();

  // 4. Guest Details Box
  ctx.fillStyle = '#EEECE4';
  ctx.fillRect(140, 325, width - 280, 220);
  ctx.strokeStyle = 'rgba(20, 43, 77, 0.12)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(140, 325, width - 280, 220);

  // Guest Name (Right side)
  ctx.textAlign = 'right';
  ctx.fillStyle = '#5A6F8E';
  ctx.font = '500 22px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText('اسم الضيف الكريم', width - 180, 375);

  ctx.fillStyle = '#142B4D';
  ctx.font = '700 44px "Amiri", Georgia, serif';
  ctx.fillText(entry.guestName, width - 180, 435);

  // Pass Code (Left side)
  ctx.textAlign = 'left';
  ctx.fillStyle = '#5A6F8E';
  ctx.font = '500 22px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText('رمز البطاقة', 180, 375);

  ctx.fillStyle = '#9E7200';
  ctx.font = '700 38px "IBM Plex Mono", monospace';
  ctx.fillText(entry.passCode, 180, 435);

  // Attendance & Seat Count line
  ctx.textAlign = 'center';
  ctx.fillStyle = '#324C70';
  ctx.font = '600 24px "IBM Plex Sans Arabic", sans-serif';
  const statusLine =
    entry.attending === 'yes'
      ? `الحالة: مؤكد الحضور   ·   عدد المقاعد: ${entry.guestsCount}`
      : 'الحالة: اعتذار عن الحضور مع خالص التهاني';
  ctx.fillText(statusLine, width / 2, 508);

  // 5. Footer Date & Venue
  ctx.fillStyle = '#142B4D';
  ctx.font = '600 26px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(
    `${config.displayDateAr}   ·   ${config.displayTimeAr}`,
    width / 2,
    610
  );

  ctx.fillStyle = '#9E7200';
  ctx.font = '600 24px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(`${config.venueName} — ${config.city}`, width / 2, 660);

  // 6. Export Canvas to Real PDF via jsPDF
  const fileName = `wedding-pass-${entry.passCode}.pdf`;
  const imgData = canvas.toDataURL('image/png', 1.0);
  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'px',
    format: [600, 400],
    hotfixes: ['px_scaling'],
  });
  pdf.addImage(imgData, 'PNG', 0, 0, 600, 400);

  const isInAppWebView =
    /Telegram|FBAN|FBAV|Instagram|WhatsApp|Line\/|; wv\)/i.test(
      navigator.userAgent
    );

  if (isInAppWebView && typeof navigator.share === 'function') {
    const pdfBlob = pdf.output('blob');
    const pdfFile = new File([pdfBlob], fileName, { type: 'application/pdf' });
    if (
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [pdfFile] })
    ) {
      try {
        await navigator.share({
          files: [pdfFile],
          title: `بطاقة دعوة ${entry.guestName}`,
        });
        return;
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') {
          return;
        }
      }
    }
  }

  pdf.save(fileName);
}
