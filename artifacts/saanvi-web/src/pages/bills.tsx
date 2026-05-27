import { useState } from "react";
import {
  useListBills, getListBillsQueryKey,
  useGetBill, useUpdateBill,
  useGenerateBill,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, Receipt, Eye, CheckCircle, X } from "lucide-react";
import { cn } from "@/lib/utils";

const PAY_STYLES: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  partial: "bg-blue-50 text-blue-700 border-blue-200",
  paid: "bg-green-50 text-green-700 border-green-200",
};

function BillDetailModal({ billId, open, onClose, onMarkPaid }: {
  billId: number | null; open: boolean; onClose: () => void; onMarkPaid: (id: number) => Promise<void>;
}) {
  const { data: bill } = useGetBill(billId ?? 0, { query: { enabled: !!billId && open } });
  const [paying, setPaying] = useState(false);

  if (!open || !bill) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-card rounded-xl border border-border w-full max-w-lg shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-border sticky top-0 bg-card">
          <h3 className="font-semibold">Bill #{bill.id}</h3>
          <button onClick={onClose}><X size={18} className="text-muted-foreground" /></button>
        </div>
        <div className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-sm text-muted-foreground">Booking #{bill.bookingId}</p>
              <p className="text-xs text-muted-foreground mt-1">Generated: {bill.generatedAt ? new Date(bill.generatedAt).toLocaleDateString() : "—"}</p>
            </div>
            <span className={cn("text-sm font-semibold px-3 py-1.5 rounded-full border capitalize", PAY_STYLES[bill.paymentStatus])}>
              {bill.paymentStatus}
            </span>
          </div>

          <div className="space-y-2 border border-border rounded-lg overflow-hidden mb-4">
            <div className="bg-muted/30 px-4 py-2 flex justify-between text-xs font-semibold text-muted-foreground">
              <span>Description</span><span>Amount</span>
            </div>
            {(bill.breakdown as any[])?.map((item, i) => (
              <div key={i} className="px-4 py-2 flex justify-between text-sm">
                <span className="text-foreground">{item.label}</span>
                <span className="text-foreground font-medium">₹{Number(item.amount).toFixed(0)}</span>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between p-4 bg-primary/5 rounded-lg border border-primary/20 mb-5">
            <span className="font-bold text-foreground">Total Amount</span>
            <span className="text-xl font-bold text-primary">₹{Number(bill.totalAmount).toFixed(0)}</span>
          </div>

          {bill.paymentStatus !== "paid" && (
            <button
              onClick={async () => { setPaying(true); await onMarkPaid(bill.id); setPaying(false); onClose(); }}
              disabled={paying}
              className="btn-primary w-full flex items-center justify-center gap-2"
            >
              {paying ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle size={16} />}
              Mark as Paid
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function BillsPage() {
  const qc = useQueryClient();
  const { data: bills = [], isLoading } = useListBills({ query: { queryKey: getListBillsQueryKey() } });
  const updateBill = useUpdateBill();
  const generateBill = useGenerateBill();

  const [selectedBillId, setSelectedBillId] = useState<number | null>(null);
  const [filter, setFilter] = useState("all");
  const [generatingFor, setGeneratingFor] = useState<number | null>(null);

  const invalidate = () => qc.invalidateQueries({ queryKey: getListBillsQueryKey() });

  const handleMarkPaid = async (id: number) => {
    await updateBill.mutateAsync({ id, data: { paymentStatus: "paid" } });
    invalidate();
  };

  const filtered = bills.filter(b => filter === "all" || b.paymentStatus === filter);

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Bills</h1>
          <p className="text-muted-foreground">{bills.length} total bills</p>
        </div>
      </div>

      <div className="flex gap-2 mb-5 flex-wrap">
        {["all", "pending", "partial", "paid"].map(s => (
          <button key={s} onClick={() => setFilter(s)}
            className={cn("px-4 py-2 rounded-lg text-sm font-medium capitalize border transition-colors",
              filter === s ? "bg-primary text-white border-primary" : "bg-card border-border text-muted-foreground"
            )}>
            {s === "all" ? "All" : s} ({s === "all" ? bills.length : bills.filter(b => b.paymentStatus === s).length})
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20"><Loader2 className="animate-spin text-primary" size={32} /></div>
      ) : (
        <div className="space-y-3">
          {filtered.map(b => (
            <div key={b.id} className="bg-card border border-border rounded-xl p-5 hover:shadow-sm transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-3">
                    <h3 className="font-bold text-foreground">Bill #{b.id}</h3>
                    <span className={cn("text-xs font-semibold px-2.5 py-1 rounded-full border capitalize", PAY_STYLES[b.paymentStatus])}>
                      {b.paymentStatus}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">
                    Booking #{b.bookingId} •
                    Generated: {b.generatedAt ? new Date(b.generatedAt).toLocaleDateString() : "—"}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <p className="text-xl font-bold text-primary">₹{Number(b.totalAmount).toFixed(0)}</p>
                  <button
                    onClick={() => setSelectedBillId(b.id)}
                    className="p-2 rounded-lg border border-border hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
                  >
                    <Eye size={16} />
                  </button>
                </div>
              </div>
            </div>
          ))}

          {filtered.length === 0 && (
            <div className="flex flex-col items-center py-16 text-muted-foreground gap-3">
              <Receipt size={40} />
              <p>No bills found</p>
            </div>
          )}
        </div>
      )}

      <BillDetailModal
        billId={selectedBillId}
        open={!!selectedBillId}
        onClose={() => setSelectedBillId(null)}
        onMarkPaid={handleMarkPaid}
      />
    </div>
  );
}
