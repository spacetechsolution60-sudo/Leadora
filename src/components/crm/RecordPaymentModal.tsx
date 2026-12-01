"use client";

import { useState } from "react";
import { CreditCard, X, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { recordInvoicePayment } from "@/lib/crm/invoice-actions";

interface RecordPaymentModalProps {
  invoiceId: string;
  invoiceNumber: string;
  customerName: string;
  balanceAmount: number;
  currencySymbol: string;
}

export function RecordPaymentModal({
  invoiceId,
  invoiceNumber,
  customerName,
  balanceAmount,
  currencySymbol,
}: RecordPaymentModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [amount, setAmount] = useState(balanceAmount);

  if (!isOpen) {
    return (
      <Button
        type="button"
        onClick={() => {
          setAmount(balanceAmount);
          setIsOpen(true);
        }}
        className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold flex items-center gap-1.5 text-xs"
      >
        <CreditCard className="h-3.5 w-3.5" />
        Record Payment
      </Button>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 animate-in fade-in duration-150">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-800">Record Payment</h3>
            <p className="text-xs text-slate-500">
              {invoiceNumber} · {customerName}
            </p>
          </div>
          <button
            onClick={() => setIsOpen(false)}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          action={async (formData) => {
            await recordInvoicePayment(formData);
            setIsOpen(false);
          }}
          className="mt-4 space-y-4"
        >
          <input type="hidden" name="invoice_id" value={invoiceId} />

          <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-3 text-xs flex justify-between items-center text-emerald-900">
            <span>Outstanding Balance:</span>
            <span className="font-mono font-bold text-sm">
              {currencySymbol}{balanceAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
          </div>

          <div className="space-y-1">
            <Label htmlFor="amount" className="text-xs font-semibold">Payment Amount ({currencySymbol}) *</Label>
            <Input
              id="amount"
              name="amount"
              type="number"
              step="any"
              max={balanceAmount}
              value={amount}
              onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
              required
              className="text-sm font-mono"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="payment_method" className="text-xs font-semibold">Payment Method *</Label>
            <select
              id="payment_method"
              name="payment_method"
              defaultValue="bank_transfer"
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm shadow-xs focus:outline-none focus:ring-1 focus:ring-blue-600"
            >
              <option value="upi">UPI (GPay / PhonePe / QR)</option>
              <option value="bank_transfer">Direct Bank Transfer / NEFT / RTGS</option>
              <option value="credit_card">Credit / Debit Card</option>
              <option value="cash">Cash in Hand</option>
              <option value="cheque">Bank Cheque / Draft</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div className="space-y-1">
            <Label htmlFor="payment_date" className="text-xs font-semibold">Payment Received Date</Label>
            <Input
              id="payment_date"
              name="payment_date"
              type="date"
              defaultValue={new Date().toISOString().split("T")[0]}
              className="text-sm"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="reference_number" className="text-xs font-semibold">Transaction / UTR / Reference ID</Label>
            <Input
              id="reference_number"
              name="reference_number"
              placeholder="e.g. HDFC129384751 or UPI Ref ID"
              className="text-sm font-mono"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="notes" className="text-xs font-semibold">Payment Notes</Label>
            <Input
              id="notes"
              name="notes"
              placeholder="e.g. Cleared via corporate account"
              className="text-sm"
            />
          </div>

          <div className="mt-5 flex justify-end gap-2 pt-2 border-t border-slate-100">
            <Button type="button" variant="outline" size="sm" onClick={() => setIsOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold">
              <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
              Save Payment
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

