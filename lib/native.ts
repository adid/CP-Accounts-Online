import { Capacitor } from "@capacitor/core";

export const isNative = (): boolean => typeof window !== "undefined" && Capacitor.isNativePlatform();

function blobToBase64(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(reader.error);
        reader.onload = () => {
            const result = String(reader.result);
            resolve(result.slice(result.indexOf(",") + 1));
        };
        reader.readAsDataURL(blob);
    });
}

/**
 * Gives the user a file.
 *  - Android app: writes it to the app cache and opens the system share sheet
 *    (Save to Drive / Files, WhatsApp, Gmail, Print …).
 *  - Browser (dev): normal download.
 * `<a download>` and `window.open` do not work inside the Android WebView, hence this helper.
 */
export async function saveAndShare(filename: string, blob: Blob, dialogTitle = "Share file"): Promise<void> {
    if (!isNative()) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 10_000);
        return;
    }
    const [{ Filesystem, Directory }, { Share }] = await Promise.all([
        import("@capacitor/filesystem"),
        import("@capacitor/share"),
    ]);
    const data = await blobToBase64(blob);
    const written = await Filesystem.writeFile({ path: filename, data, directory: Directory.Cache, recursive: true });
    try {
        await Share.share({ title: filename, files: [written.uri], dialogTitle });
    } catch (e: any) {
        // The user closing the share sheet is not an error.
        if (!/cancel/i.test(String(e?.message ?? e))) throw e;
    }
}

export const jsPdfToBlob = (doc: { output: (type: "blob") => Blob }): Blob => doc.output("blob");

/** Hard navigation that also works from the packaged app (explicit index.html has a file extension). */
export function goTo(path: string): void {
    const clean = path.replace(/\/+$/, "");
    window.location.assign(`${clean}/index.html`);
}
