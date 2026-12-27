/**
 * Shrinks a photo picked on the tablet to a small JPEG data URL (max 480px, ~20-60 KB),
 * so it can live inside the database and be included in every backup.
 */
const MAX_SIDE = 480;
const MAX_BYTES = 90_000; // stop lowering quality once the JPEG is below this

async function loadBitmap(file: File): Promise<{ source: CanvasImageSource; width: number; height: number }> {
    if (typeof createImageBitmap === "function") {
        try {
            const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
            return { source: bmp, width: bmp.width, height: bmp.height };
        } catch {
            /* fall through to <img> */
        }
    }
    const url = URL.createObjectURL(file);
    try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
            const i = new Image();
            i.onload = () => resolve(i);
            i.onerror = () => reject(new Error("This file is not a readable image."));
            i.src = url;
        });
        return { source: img, width: img.naturalWidth, height: img.naturalHeight };
    } finally {
        URL.revokeObjectURL(url);
    }
}

export async function photoToDataUrl(file: File): Promise<string> {
    if (!file.type.startsWith("image/")) throw new Error("Please choose an image file.");
    const { source, width, height } = await loadBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
    const w = Math.max(1, Math.round(width * scale));
    const h = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not process the image.");
    ctx.fillStyle = "#ffffff"; // JPEG has no transparency: PNGs with transparent background become white
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(source, 0, 0, w, h);

    let quality = 0.85;
    let dataUrl = canvas.toDataURL("image/jpeg", quality);
    while (dataUrl.length * 0.75 > MAX_BYTES && quality > 0.4) {
        quality -= 0.1;
        dataUrl = canvas.toDataURL("image/jpeg", quality);
    }
    return dataUrl;
}
