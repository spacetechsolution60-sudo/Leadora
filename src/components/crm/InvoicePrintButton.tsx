"use client";

import { useState } from "react";
import { Printer, Share2, Mail, Copy, Check } from "lucide-react";
import { Button } from "@/components/ui/button";

export function InvoicePrintButton({ label = "Print / PDF" }: { label?: string }) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={() => window.print()}
      className="flex items-center gap-1.5 text-xs text-slate-700 bg-white/80 hover:bg-slate-100 print:hidden"
    >
      <Printer className="h-3.5 w-3.5 text-slate-500" />
      {label}
    </Button>
  );
}

export function OfficialEmailButton({
  toEmail,
  subject,
  body,
  label = "Send Official Email",
}: {
  toEmail?: string | null;
  subject: string;
  body: string;
  label?: string;
}) {
  const handleEmail = () => {
    const mailto = `mailto:${encodeURIComponent(toEmail || "")}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.location.href = mailto;
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={handleEmail}
      className="flex items-center gap-1.5 text-xs text-blue-700 border-blue-200 bg-blue-50/70 hover:bg-blue-100 print:hidden"
    >
      <Mail className="h-3.5 w-3.5" />
      {label}
    </Button>
  );
}

export function CopyOfficialTextButton({ text, label = "Copy Details" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={handleCopy}
      className="flex items-center gap-1.5 text-xs text-slate-600 bg-white/80 hover:bg-slate-100 print:hidden"
    >
      {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
      {copied ? "Copied!" : label}
    </Button>
  );
}

export function WhatsAppShareButton({
  phone,
  message,
  label = "WhatsApp Share",
  variant = "success",
}: {
  phone?: string | null;
  message: string;
  label?: string;
  variant?: "success" | "outline";
}) {
  const handleShare = () => {
    const cleanPhone = (phone || "").replace(/[^0-9]/g, "");
    const encoded = encodeURIComponent(message);
    const url = cleanPhone ? `https://wa.me/${cleanPhone}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
    window.open(url, "_blank");
  };

  if (variant === "outline") {
    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={handleShare}
        className="flex items-center gap-1.5 text-xs text-green-700 border-green-300 hover:bg-green-50 print:hidden"
      >
        <Share2 className="h-3.5 w-3.5" />
        {label}
      </Button>
    );
  }

  return (
    <Button
      type="button"
      size="sm"
      onClick={handleShare}
      className="flex items-center gap-1.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-medium print:hidden"
    >
      <Share2 className="h-3.5 w-3.5" />
      {label}
    </Button>
  );
}
