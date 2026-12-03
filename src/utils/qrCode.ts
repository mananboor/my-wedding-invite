import QRCode from 'qrcode';

export async function generateQrDataUrl(
  payload: string,
  size = 280
): Promise<string> {
  return QRCode.toDataURL(payload, {
    width: size,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#142B4D',
      light: '#FFFFFF',
    },
  });
}
