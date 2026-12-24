// src/core/client/image-compress.ts
/**
 * ابزار فشرده‌سازی و تبدیل تصاویر به WebP در مرورگر.
 * - قبل از ارسال به سرور اجرا می‌شود (کاهش بار سرور)
 * - اگر مرورگر WebP را پشتیبانی نکند، خودکار به JPEG برمی‌گردد
 * - اگر نتیجه بزرگ‌تر از فایل اصلی بود، فایل اصلی نگه داشته می‌شود
 * - برای فایل‌های غیرتصویری/GIF/SVG دست نمی‌زند
 *
 * فقط در Client Components قابل استفاده است ('use client').
 */

export interface CompressImageOptions {
  /** حداکثر عرض (پیش‌فرض ۱۶۰۰) */
  maxWidth?: number;
  /** حداکثر ارتفاع (پیش‌فرض ۱۶۰۰) */
  maxHeight?: number;
  /** کیفیت ۰ تا ۱ (پیش‌فرض ۰.۸۲) */
  quality?: number;
  /** فرمت خروجی (پیش‌فرض webp) */
  format?: 'webp' | 'jpeg';
}

export interface CompressResult {
  file: File;
  originalSize: number;
  compressedSize: number;
  wasCompressed: boolean;
  originalName: string;
}

const DEFAULTS: Required<CompressImageOptions> = {
  maxWidth: 1600,
  maxHeight: 1600,
  quality: 0.82,
  format: 'webp',
};

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function decodeImage(file: File): Promise<ImageBitmap | HTMLImageElement | null> {
  // اولویت با createImageBitmap (سریع‌تر و بدون نیاز به DOM)
  if (typeof createImageBitmap === 'function') {
    try {
      return await createImageBitmap(file);
    } catch {
      // fallthrough
    }
  }

  // Fallback: <img>
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}

export async function compressImage(
  file: File,
  options?: CompressImageOptions
): Promise<CompressResult> {
  const opts = { ...DEFAULTS, ...options };
  const originalSize = file.size;

  const untouched: CompressResult = {
    file,
    originalSize,
    compressedSize: originalSize,
    wasCompressed: false,
    originalName: file.name,
  };

  // فایل‌های غیرقابل پردازش رو دست نمی‌زنیم
  if (
    !file.type.startsWith('image/') ||
    file.type === 'image/gif' ||
    file.type === 'image/svg+xml'
  ) {
    return untouched;
  }

  try {
    const source = await decodeImage(file);
    if (!source) return untouched;

    const srcWidth = 'width' in source ? source.width : 0;
    const srcHeight = 'height' in source ? source.height : 0;
    if (!srcWidth || !srcHeight) {
      if ('close' in source && typeof source.close === 'function') source.close();
      return untouched;
    }

    const ratio = Math.min(
      opts.maxWidth / srcWidth,
      opts.maxHeight / srcHeight,
      1
    );
    const targetW = Math.max(1, Math.round(srcWidth * ratio));
    const targetH = Math.max(1, Math.round(srcHeight * ratio));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      if ('close' in source && typeof source.close === 'function') source.close();
      return untouched;
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source as any, 0, 0, targetW, targetH);

    if ('close' in source && typeof source.close === 'function') source.close();

    const desiredMime = opts.format === 'webp' ? 'image/webp' : 'image/jpeg';

    const blob = await new Promise<Blob | null>((resolve) => {
      try {
        canvas.toBlob((b) => resolve(b), desiredMime, opts.quality);
      } catch {
        resolve(null);
      }
    });

    if (!blob) return untouched;

    // مرورگر ممکن است webp را پشتیبانی نکند و PNG برگرداند؛ از نوع واقعی استفاده می‌کنیم
    const actualMime = blob.type || desiredMime;
    let ext = '.jpg';
    if (actualMime === 'image/webp') ext = '.webp';
    else if (actualMime === 'image/png') ext = '.png';
    else if (actualMime === 'image/jpeg' || actualMime === 'image/jpg') ext = '.jpg';

    // اگر خروجی بزرگ‌تر یا تقریباً برابر بود، اصلی را نگه می‌داریم
    if (blob.size >= originalSize) {
      return untouched;
    }

    const baseName = file.name.replace(/\.[^.]+$/, '');
    const newFile = new File([blob], `${baseName}${ext}`, {
      type: actualMime,
      lastModified: Date.now(),
    });

    return {
      file: newFile,
      originalSize,
      compressedSize: blob.size,
      wasCompressed: true,
      originalName: file.name,
    };
  } catch (err) {
    console.warn('[image-compress] fallback to original:', err);
    return untouched;
  }
}

export async function compressImages(
  files: File[],
  options?: CompressImageOptions,
  onProgress?: (index: number, total: number, result: CompressResult) => void
): Promise<CompressResult[]> {
  const results: CompressResult[] = [];
  for (let i = 0; i < files.length; i++) {
    const result = await compressImage(files[i], options);
    results.push(result);
    if (onProgress) onProgress(i + 1, files.length, result);
  }
  return results;
}

/**
 * فشرده‌سازی + آپلود در یک مرحله.
 * خروجی: آرایه‌ای از URLهای آپلودشده.
 */
export async function compressAndUploadImages(
  files: File[],
  uploadUrl: string,
  options?: CompressImageOptions,
  onProgress?: (
    index: number,
    total: number,
    result: CompressResult,
    url?: string
  ) => void
): Promise<{ urls: string[]; results: CompressResult[] }> {
  const results: CompressResult[] = [];
  const urls: string[] = [];

  for (let i = 0; i < files.length; i++) {
    const result = await compressImage(files[i], options);
    results.push(result);

    const fd = new FormData();
    fd.append('file', result.file);

    let url: string | undefined;
    try {
      const res = await fetch(uploadUrl, {
        method: 'POST',
        body: fd,
        credentials: 'include',
      });
      const json = await res.json().catch(() => ({}));
      const foundUrl = json?.url || json?.data?.url;
      if (res.ok && json?.ok !== false && foundUrl) {
        url = foundUrl;
        urls.push(foundUrl);
      } else {
        console.warn('[image-compress] upload failed:', json);
      }
    } catch (err) {
      console.warn('[image-compress] upload error:', err);
    }

    if (onProgress) onProgress(i + 1, files.length, result, url);
  }

  return { urls, results };
}