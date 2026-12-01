"use client";

import { useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function CompanyLogoField({ initialLogoUrl }: { initialLogoUrl?: string | null }) {
  const [logoUrl, setLogoUrl] = useState(initialLogoUrl || "");
  const [error, setError] = useState("");

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    setError("");
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 1024 * 1024) {
      setError("Please choose a logo image smaller than 1 MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setLogoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  return (
    <div className="space-y-2 sm:col-span-2 rounded-xl border border-slate-200/80 bg-slate-50/60 p-4">
      <input type="hidden" name="logo_url" value={logoUrl} />
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
            {logoUrl ? (
              <img src={logoUrl} alt="Company Logo" className="h-full w-full object-contain p-1" />
            ) : (
              <ImagePlus className="h-6 w-6 text-slate-300" />
            )}
          </div>
          <div>
            <Label className="text-xs font-semibold text-slate-700 block">
              Official Company Logo (Shown on Invoices & Quotations)
            </Label>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Upload PNG, JPG, or SVG (max 1 MB) or paste an image URL below.
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <label className="cursor-pointer rounded-lg border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100 transition">
                Upload Logo Image
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
              {logoUrl && (
                <button
                  type="button"
                  onClick={() => setLogoUrl("")}
                  className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-100 transition"
                >
                  <Trash2 className="h-3 w-3" />
                  Remove
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="pt-2">
        <Label htmlFor="logo_url_input" className="text-[11px] text-slate-500">Or paste Logo URL</Label>
        <Input
          id="logo_url_input"
          value={logoUrl.startsWith("data:") ? "" : logoUrl}
          onChange={(e) => setLogoUrl(e.target.value)}
          placeholder="https://yourcompany.com/logo.png"
          className="mt-1 h-8 text-xs bg-white"
        />
      </div>

      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
