"use client";

import { useState, useTransition } from "react";
import { Download, Upload, FileText, Check, AlertCircle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createLead } from "@/lib/crm/postgres-actions";

type LeadExportProps = {
  leads: Array<{
    name: string;
    email?: string | null;
    phone?: string | null;
    source?: string | null;
    service?: string | null;
    status: string;
    value?: number | null;
    created_at: string;
  }>;
};

export function LeadExportImport({ leads }: LeadExportProps) {
  const [showImportModal, setShowImportModal] = useState(false);
  const [csvText, setCsvText] = useState("");
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleExport = () => {
    if (!leads.length) return;
    const headers = ["Name", "Email", "Phone", "Source", "Service", "Status", "Value (INR)", "Created Date"];
    const rows = leads.map((lead) => [
      `"${(lead.name || "").replace(/"/g, '""')}"`,
      `"${(lead.email || "").replace(/"/g, '""')}"`,
      `"${(lead.phone || "").replace(/"/g, '""')}"`,
      `"${(lead.source || "").replace(/"/g, '""')}"`,
      `"${(lead.service || "").replace(/"/g, '""')}"`,
      `"${lead.status}"`,
      lead.value ?? 0,
      `"${new Date(lead.created_at).toISOString().split("T")[0]}"`,
    ]);

    const csvContent = [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `leadora-leads-${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleImportSubmit = () => {
    if (!csvText.trim()) return;

    startTransition(async () => {
      try {
        const lines = csvText.trim().split("\n");
        if (lines.length < 2) {
          setImportStatus("CSV must contain at least a header row and 1 data row.");
          return;
        }

        const headers = lines[0].split(",").map((h) => h.trim().toLowerCase().replace(/^"|"$/g, ""));
        const nameIdx = headers.findIndex((h) => h.includes("name"));
        const emailIdx = headers.findIndex((h) => h.includes("email"));
        const phoneIdx = headers.findIndex((h) => h.includes("phone") || h.includes("mobile"));
        const sourceIdx = headers.findIndex((h) => h.includes("source"));
        const serviceIdx = headers.findIndex((h) => h.includes("service") || h.includes("product"));
        const valueIdx = headers.findIndex((h) => h.includes("value") || h.includes("amount") || h.includes("price"));

        if (nameIdx === -1) {
          setImportStatus("Error: CSV must include a 'Name' column.");
          return;
        }

        let importedCount = 0;
        for (let i = 1; i < lines.length; i++) {
          const row = lines[i].split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
          const name = row[nameIdx];
          if (!name) continue;

          const formData = new FormData();
          formData.set("name", name);
          if (emailIdx !== -1 && row[emailIdx]) formData.set("email", row[emailIdx]);
          if (phoneIdx !== -1 && row[phoneIdx]) formData.set("phone", row[phoneIdx]);
          if (sourceIdx !== -1 && row[sourceIdx]) formData.set("source", row[sourceIdx]);
          if (serviceIdx !== -1 && row[serviceIdx]) formData.set("service", row[serviceIdx]);
          if (valueIdx !== -1 && row[valueIdx]) {
            const num = parseFloat(row[valueIdx].replace(/[^0-9.]/g, ""));
            if (!isNaN(num)) formData.set("value", num.toString());
          }

          await createLead(formData);
          importedCount++;
        }

        setImportStatus(`Success! Imported ${importedCount} leads.`);
        setTimeout(() => {
          setShowImportModal(false);
          setImportStatus(null);
          setCsvText("");
        }, 1500);
      } catch (err) {
        setImportStatus(err instanceof Error ? err.message : "Failed to import leads.");
      }
    });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target?.result;
      if (typeof text === "string") {
        setCsvText(text);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="flex items-center gap-2">
      <Button
        variant="outline"
        size="sm"
        onClick={handleExport}
        disabled={!leads.length}
        className="text-xs font-semibold gap-1.5"
      >
        <Download className="h-3.5 w-3.5 text-slate-500" />
        Export CSV
      </Button>

      <Button
        variant="outline"
        size="sm"
        onClick={() => setShowImportModal(true)}
        className="text-xs font-semibold gap-1.5"
      >
        <Upload className="h-3.5 w-3.5 text-slate-500" />
        Import CSV
      </Button>

      {/* Import Modal */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-slate-800">Import Leads from CSV</h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  Upload or paste your CSV file (Name, Email, Phone, Source, Service, Value).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <label className="block rounded-xl border border-dashed border-slate-300 p-4 text-center hover:bg-slate-50 cursor-pointer transition">
                <FileText className="mx-auto h-7 w-7 text-blue-500 mb-1" />
                <span className="text-xs font-medium text-slate-700 block">Choose a .CSV file from your computer</span>
                <span className="text-[11px] text-slate-400">or paste the CSV contents below</span>
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleFileUpload}
                  className="sr-only"
                />
              </label>

              <textarea
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                rows={6}
                placeholder="Name,Email,Phone,Source,Service,Value&#10;Amit Sharma,amit@example.com,+91 9876543210,Facebook,ERP Solution,75000"
                className="w-full rounded-xl border border-slate-200 p-3 text-xs font-mono bg-slate-50 focus:bg-white resize-none"
              />

              {importStatus && (
                <div
                  className={`rounded-lg p-2.5 text-xs font-medium flex items-center gap-2 ${
                    importStatus.startsWith("Success")
                      ? "bg-green-50 text-green-700"
                      : "bg-red-50 text-red-700"
                  }`}
                >
                  {importStatus.startsWith("Success") ? (
                    <Check className="h-4 w-4 shrink-0" />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0" />
                  )}
                  {importStatus}
                </div>
              )}
            </div>

            <div className="mt-5 flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowImportModal(false)}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                disabled={isPending || !csvText.trim()}
                onClick={handleImportSubmit}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                {isPending ? "Importing..." : "Start Import"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

