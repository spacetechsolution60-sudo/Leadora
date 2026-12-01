"use client";

import { useState, useTransition } from "react";
import { MessageSquare, Send, Check, X, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { logWhatsAppActivity } from "@/lib/crm/postgres-actions";

interface WhatsAppModalProps {
  phone: string;
  recipientName: string;
  service?: string | null;
  companyName?: string | null;
  entityType?: "lead" | "contact";
  entityId?: string;
  className?: string;
}

const TEMPLATES = [
  {
    id: "intro",
    title: "👋 Quick Introduction",
    template:
      "Hi {name}, thank you for reaching out to us regarding {service}! I would love to understand your requirements and share how we can help. When is a good time to connect?",
  },
  {
    id: "followup",
    title: "📅 Follow-Up",
    template:
      "Hi {name}, following up on our previous conversation about {service}. Do you have 5 minutes today for a quick discussion?",
  },
  {
    id: "proposal",
    title: "💼 Share Proposal & Pricing",
    template:
      "Hi {name}, I have prepared the proposal and details for {service}. Please let me know if you would like me to share it over here or on email.",
  },
  {
    id: "meeting",
    title: "🤝 Meeting Confirmation",
    template:
      "Hi {name}, looking forward to our scheduled discussion regarding {service}. Please let me know if you need to reschedule or if anyone else from your team will be joining.",
  },
  {
    id: "closing",
    title: "🙏 Thank You / Next Steps",
    template:
      "Hi {name}, thank you for your time today! It was great speaking with you. I will send over the next steps shortly. Feel free to message me here anytime if you have any questions.",
  },
];

export function WhatsAppModal({
  phone,
  recipientName,
  service,
  companyName,
  entityType = "lead",
  entityId,
  className,
}: WhatsAppModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState("intro");
  const [message, setMessage] = useState(() => {
    return TEMPLATES[0].template
      .replace(/{name}/g, recipientName.split(" ")[0] || recipientName)
      .replace(/{service}/g, service || "our services")
      .replace(/{company}/g, companyName || "your company");
  });
  const [autoLog, setAutoLog] = useState(true);
  const [isPending, startTransition] = useTransition();

  const handleTemplateChange = (templateId: string) => {
    setSelectedTemplateId(templateId);
    const tmpl = TEMPLATES.find((t) => t.id === templateId);
    if (tmpl) {
      const formatted = tmpl.template
        .replace(/{name}/g, recipientName.split(" ")[0] || recipientName)
        .replace(/{service}/g, service || "our services")
        .replace(/{company}/g, companyName || "your company");
      setMessage(formatted);
    }
  };

  const cleanPhone = phone.replace(/\D/g, "");
  const internationalPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;

  const handleSend = () => {
    if (autoLog && entityId) {
      startTransition(async () => {
        try {
          await logWhatsAppActivity(entityType, entityId, message);
        } catch {
          // ignore log failure
        }
      });
    }

    const encoded = encodeURIComponent(message);
    const waUrl = `https://wa.me/${internationalPhone}?text=${encoded}`;
    window.open(waUrl, "_blank", "noopener,noreferrer");
    setIsOpen(false);
  };

  if (!phone) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label={`WhatsApp ${recipientName}`}
        title="Send personalized WhatsApp message"
        className={
          className ||
          "inline-flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 transition hover:bg-emerald-100 hover:text-emerald-800"
        }
      >
        <MessageSquare className="h-4 w-4" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="relative w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                    <MessageSquare className="h-4 w-4" />
                  </span>
                  <h3 className="font-bold text-slate-800">
                    WhatsApp Message to {recipientName}
                  </h3>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Select a Privyr quick-response template or personalize your message.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Template Selection Pills */}
            <div className="mt-4">
              <label className="text-xs font-semibold text-slate-600 flex items-center gap-1.5 mb-2">
                <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                Quick Templates
              </label>
              <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto pb-1">
                {TEMPLATES.map((tmpl) => (
                  <button
                    key={tmpl.id}
                    type="button"
                    onClick={() => handleTemplateChange(tmpl.id)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                      selectedTemplateId === tmpl.id
                        ? "bg-emerald-600 text-white shadow-xs"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {tmpl.title}
                  </button>
                ))}
              </div>
            </div>

            {/* Message Textarea */}
            <div className="mt-4">
              <label className="text-xs font-semibold text-slate-600 mb-1.5 block">
                Message Preview
              </label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={4}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-sm text-slate-800 focus:bg-white focus:outline-emerald-500 transition resize-none"
                placeholder="Type your WhatsApp message..."
              />
              <p className="mt-1 text-[11px] text-slate-400">
                Variables like recipient name and service are auto-filled.
              </p>
            </div>

            {/* Options & Action */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-600 select-none">
                <input
                  type="checkbox"
                  checked={autoLog}
                  onChange={(e) => setAutoLog(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 h-4 w-4"
                />
                Log this message to activity timeline
              </label>

              <div className="flex items-center gap-2 ml-auto">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={isPending || !message.trim()}
                  onClick={handleSend}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2 font-medium"
                >
                  <Send className="h-3.5 w-3.5" />
                  Send on WhatsApp
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

