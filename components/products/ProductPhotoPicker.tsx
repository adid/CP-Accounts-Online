"use client";

import React, { useRef, useState } from "react";
import { Camera, ImagePlus, Trash2, Loader2 } from "lucide-react";
import { photoToDataUrl } from "@/lib/imageResize";

interface Props {
    value: string;
    onChange: (dataUrl: string) => void;
}

/** Choose from the gallery / take a photo. The picture is shrunk and stored inside the database. */
export default function ProductPhotoPicker({ value, onChange }: Props) {
    const inputRef = useRef<HTMLInputElement>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = ""; // allow choosing the same file again
        if (!file) return;
        try {
            setBusy(true);
            setError(null);
            onChange(await photoToDataUrl(file));
        } catch (err: any) {
            setError(err?.message || "Could not use this photo.");
        } finally {
            setBusy(false);
        }
    };

    return (
        <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Product photo</label>
            <div className="flex items-center gap-4">
                <div className="w-24 h-24 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden flex-shrink-0">
                    {value ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={value} alt="Product preview" className="w-full h-full object-contain" />
                    ) : (
                        <Camera className="h-8 w-8 text-slate-300" aria-hidden="true" />
                    )}
                </div>
                <div className="flex flex-col gap-2">
                    <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
                    <button
                        type="button"
                        onClick={() => inputRef.current?.click()}
                        disabled={busy}
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                    >
                        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
                        {value ? "Change photo" : "Choose or take photo"}
                    </button>
                    {value && (
                        <button
                            type="button"
                            onClick={() => onChange("")}
                            className="inline-flex items-center gap-2 text-sm text-red-600 hover:text-red-700"
                        >
                            <Trash2 className="h-4 w-4" /> Remove photo
                        </button>
                    )}
                </div>
            </div>
            {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
            <p className="text-xs text-slate-400 mt-1">Photos are shrunk automatically and saved with your data and backups.</p>
        </div>
    );
}
