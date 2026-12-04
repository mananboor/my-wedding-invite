const MAX_FIRESTORE_DATA_URL_LEN = 940000;
const MAX_VIDEO_BINARY_BYTES = 690 * 1024;

export interface PreparedMediaAsset {
  dataUrl: string;
  mimeType: string;
  sizeKb: number;
}

export async function compressImageToDataUrl(
  file: File
): Promise<PreparedMediaAsset> {
  if (!file.type.startsWith('image/')) {
    throw new Error('يرجى اختيار ملف صورة صالح (JPG / PNG / WebP).');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('تعذر قراءة الصورة المختارة.'));
      el.src = objectUrl;
    });

    const maxDim = 1440;
    let width = img.naturalWidth || img.width;
    let height = img.naturalHeight || img.height;
    if (width > maxDim || height > maxDim) {
      if (width >= height) {
        height = Math.round((height * maxDim) / width);
        width = maxDim;
      } else {
        width = Math.round((width * maxDim) / height);
        height = maxDim;
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('تعذر معالجة الصورة على المتصفح.');
    }
    ctx.drawImage(img, 0, 0, width, height);

    let dataUrl = canvas.toDataURL('image/jpeg', 0.8);
    if (dataUrl.length > MAX_FIRESTORE_DATA_URL_LEN) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.6);
    }
    if (dataUrl.length > MAX_FIRESTORE_DATA_URL_LEN) {
      throw new Error('حجم الصورة كبير جداً حتى بعد الضغط. يرجى اختيار صورة أصغر.');
    }

    return {
      dataUrl,
      mimeType: 'image/jpeg',
      sizeKb: Math.round((dataUrl.length * 0.75) / 1024),
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function readVideoToDataUrl(
  file: File
): Promise<PreparedMediaAsset> {
  if (!file.type.startsWith('video/')) {
    throw new Error('يرجى اختيار ملف فيديو صالح (MP4 / WebM).');
  }

  if (file.size > MAX_VIDEO_BINARY_BYTES) {
    const mb = (file.size / (1024 * 1024)).toFixed(1);
    throw new Error(
      `حجم الفيديو (${mb} MB) أكبر من الحد المسموح للرفع المباشر (690 KB). اضغط الفيديو إلى أقل من 690 KB أو الصق رابط الفيديو المباشر (https://...).`
    );
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('تعذر قراءة ملف الفيديو.'));
    reader.readAsDataURL(file);
  });

  if (dataUrl.length > MAX_FIRESTORE_DATA_URL_LEN) {
    throw new Error(
      'حجم الفيديو بعد التحويل يتجاوز حد السحابة. يرجى ضغط الفيديو أو استخدام رابط مباشر.'
    );
  }

  return {
    dataUrl,
    mimeType: file.type || 'video/mp4',
    sizeKb: Math.round(file.size / 1024),
  };
}
