export class ImageLoadError extends Error {
  friendlyMessage: string;
  constructor(friendlyMessage: string, cause?: unknown) {
    super(friendlyMessage);
    this.friendlyMessage = friendlyMessage;
    this.cause = cause;
  }
}

const MAX_DIMENSION = 4000; // downscale anything larger before it ever hits canvas
const HEIC_TYPES = new Set(["image/heic", "image/heif"]);
const ACCEPTED_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
]);

function isHeicByName(file: File) {
  return /\.(heic|heif)$/i.test(file.name);
}

function isAcceptedFile(file: File) {
  if (ACCEPTED_TYPES.has(file.type)) return true;
  // Safari/iOS often reports empty type for HEIC; fall back to extension.
  if (file.type === "" && isHeicByName(file)) return true;
  if (file.type === "" && /\.(jpe?g|png|webp)$/i.test(file.name)) return true;
  return false;
}

async function decodeHeicIfNeeded(file: File): Promise<Blob> {
  if (!HEIC_TYPES.has(file.type) && !isHeicByName(file)) return file;
  try {
    const heic2any = (await import("heic2any")).default;
    const result = await heic2any({ blob: file, toType: "image/jpeg", quality: 0.92 });
    return Array.isArray(result) ? result[0] : result;
  } catch (err) {
    throw new ImageLoadError(
      "Couldn't process this HEIC file. Try exporting it as JPG or PNG.",
      err
    );
  }
}

function readBlobAsImage(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

function downscaleIfHuge(img: HTMLImageElement): HTMLCanvasElement | HTMLImageElement {
  const { width, height } = img;
  if (width <= MAX_DIMENSION && height <= MAX_DIMENSION) return img;
  const scale = MAX_DIMENSION / Math.max(width, height);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return img;
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas;
}

export interface LoadedPhoto {
  element: HTMLCanvasElement | HTMLImageElement;
  width: number;
  height: number;
  objectUrl: string;
}

export async function loadPhotoFile(file: File): Promise<LoadedPhoto> {
  if (!isAcceptedFile(file)) {
    throw new ImageLoadError("That file type isn't supported. Try a JPG, PNG, WebP, or HEIC photo.");
  }
  if (file.size > 60 * 1024 * 1024) {
    throw new ImageLoadError("That image is too large. Try a photo under 60MB.");
  }

  let blob: Blob;
  try {
    blob = await decodeHeicIfNeeded(file);
  } catch (err) {
    if (err instanceof ImageLoadError) throw err;
    throw new ImageLoadError("Couldn't process this HEIC file. Try exporting it as JPG or PNG.", err);
  }

  const objectUrl = URL.createObjectURL(blob);
  let img: HTMLImageElement;
  try {
    img = await readBlobAsImage(blob);
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw new ImageLoadError("That image couldn't be loaded. Try another photo.", err);
  }

  if (!img.naturalWidth || !img.naturalHeight) {
    URL.revokeObjectURL(objectUrl);
    throw new ImageLoadError("That image couldn't be loaded. Try another photo.");
  }

  const element = downscaleIfHuge(img);
  const width = "naturalWidth" in element ? element.naturalWidth : element.width;
  const height = "naturalHeight" in element ? element.naturalHeight : element.height;

  return { element, width, height, objectUrl };
}
