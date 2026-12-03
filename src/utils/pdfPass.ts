import { jsPDF } from 'jspdf';
import { RsvpEntry, WeddingConfig } from '../types/wedding';
import { generateQrDataUrl } from './qrCode';
import { buildQrVerifyUrl } from './weddingDb';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

export async function downloadTicketPdf(
  config: WeddingConfig,
  entry: RsvpEntry,
  eventId?: string | null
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
  ctx.font = '600 22px "IBM Plex Sans Arabic", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(
    entry.source === 'host'
      ? 'بطاقة دخول معتمدة · دعوة رسمية'
      : 'بطاقة دخول رقمية · موثّقة برمز QR',
    width - 110,
    122
  );

  ctx.fillStyle = '#254F8C';
  ctx.font = '700 28px "Amiri", Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(config.monogram, 110, 122);

  // Couple Names Headline
  ctx.textAlign = 'center';
  ctx.fillStyle = '#142B4D';
  ctx.font = '700 58px "Amiri", Georgia, serif';
  ctx.fillText(`${config.groomName}  و  ${config.brideName}`, width / 2, 205);

  // Divider line
  ctx.strokeStyle = 'rgba(20, 43, 77, 0.14)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(120, 265);
  ctx.lineTo(width - 120, 265);
  ctx.stroke();

  // 4. Guest Details Box + Embedded QR Verification Block
  const boxX = 120;
  const boxY = 295;
  const boxW = width - 240;
  const boxH = 270;

  ctx.fillStyle = '#EEECE4';
  ctx.fillRect(boxX, boxY, boxW, boxH);
  ctx.strokeStyle = 'rgba(20, 43, 77, 0.12)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(boxX, boxY, boxW, boxH);

  // Left side QR Card
  const qrPayload = buildQrVerifyUrl(entry.passId, eventId);
  const qrDataUrl = await generateQrDataUrl(qrPayload, 240);
  const qrImg = await loadImage(qrDataUrl);

  const qrBoxSize = 186;
  const qrX = boxX + 32;
  const qrY = boxY + 26;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(qrX - 8, qrY - 8, qrBoxSize + 16, qrBoxSize + 16);
  ctx.strokeStyle = 'rgba(20, 43, 77, 0.15)';
  ctx.lineWidth = 1;
  ctx.strokeRect(qrX - 8, qrY - 8, qrBoxSize + 16, qrBoxSize + 16);
  ctx.drawImage(qrImg, qrX, qrY, qrBoxSize, qrBoxSize);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#5A6F8E';
  ctx.font = '600 16px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText('امسح للتحقق عند البوابة', qrX + qrBoxSize / 2, qrY + qrBoxSize + 28);

  // Right side Guest Info
  const rightAnchor = boxX + boxW - 38;
  ctx.textAlign = 'right';
  ctx.fillStyle = '#5A6F8E';
  ctx.font = '500 20px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText('اسم الضيف الكريم', rightAnchor, boxY + 48);

  ctx.fillStyle = '#142B4D';
  ctx.font = '700 42px "Amiri", Georgia, serif';
  ctx.fillText(entry.guestName, rightAnchor, boxY + 104);

  ctx.fillStyle = '#5A6F8E';
  ctx.font = '500 18px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText('رمز التحقق', rightAnchor, boxY + 162);

  ctx.fillStyle = '#9E7200';
  ctx.font = '700 30px "IBM Plex Mono", monospace';
  ctx.fillText(entry.passCode, rightAnchor, boxY + 200);

  ctx.fillStyle = '#324C70';
  ctx.font = '600 21px "IBM Plex Sans Arabic", sans-serif';
  const statusLine =
    entry.attending === 'yes'
      ? `الحالة: مؤكد الحضور   ·   عدد المقاعد: ${entry.guestsCount}`
      : 'الحالة: اعتذار عن الحضور مع خالص التهاني';
  ctx.fillText(statusLine, rightAnchor, boxY + 242);

  // 5. Footer Date & Venue
  ctx.textAlign = 'center';
  ctx.fillStyle = '#142B4D';
  ctx.font = '600 25px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(
    `${config.displayDateAr}   ·   ${config.displayTimeAr}`,
    width / 2,
    622
  );

  ctx.fillStyle = '#9E7200';
  ctx.font = '600 23px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(`${config.venueName} — ${config.city}`, width / 2, 668);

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
