import { useState } from "react";
import {
  useListOrders, getListOrdersQueryKey,
  useCreateOrder, useUpdateOrder,
  useGetKitchenOrders, getGetKitchenOrdersQueryKey,
  useListMenuItems, getListMenuItemsQueryKey,
  useListBookings, getListBookingsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Loader2, ShoppingBag, ChefHat, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  preparing: "bg-blue-50 text-blue-700 border-blue-200",
  served: "bg-green-50 text-green-700 border-green-200",
  cancelled: "bg-gray-100 text-gray-600 border-gray-200",
};

function OrderModal({ open, onClose, bookings, menuItems, onSave }: {
  open: boolean; onClose: () => void; bookings: any[]; menuItems: any[];
  onSave: (data: any) => Promise<void>;
}) {
  const [bookingId, setBookingId] = useState(bookings[0]?.id ?? 1);
  const [items, setItems] = useState<{ menuItemId: number; quantity: number }[]>([{ menuItemId: menuItems[0]?.id ?? 1, quantity: 1 }]);
  const [remarks, setRemarks] = useState("");
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const addItem = () => setItems([...items, { menuItemId: menuItems[0]?.id ?? 1, quantity: 1 }]);
  const removeItem = (i: number) => setItems(items.filter((_, idx) => idx !== i));

  const total = items.reduce((sum, it) => {
    const mi = menuItems.find(m => m.id === it.menuItemId);
    return sum + (mi ? Number(mi.price) * it.quantity : 0);
  }, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await onSave({ bookingId, items, remarks: remarks || undefined });
    setSaving(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-card rounded-xl border border-border w-full max-w-lg shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-border sticky top-0 bg-card z-10">
          <h3 className="font-semibold text-foreground">New Food Order</h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">✕</button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="text-xs font-semibold text-muted-foreground mb-1 block">Booking</label>
            <select className="input-field" value={bookingId} onChange={e => setBookingId(Number(e.target.value))}>
              {bookings.filter(b => b.status === "checked_in").map(b => (
                <option key={b.id} value={b.id}>Room {b.room?.roomNumber} — {b.guest?.name}</option>
              ))}
            </select>
          </div>
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-muted-foreground">Items</label>
              <button type="button" onClick={addItem} className="text-xs text-primary hover:underline">+ Add item</button>
            </div>
            <div className="space-y-2">
              {items.map((item, i) => (
                <div key={i} className="flex gap-2 items-center">
                  <select className="input-field flex-1" value={item.menuItemId} onChange={e => {
                    const newItems = [...items];
                    newItems[i] = { ...item, menuItemId: Number(e.target.value) };
                    setItems(newItems);
                  }}>
                    {menuItems.map(m => <option key={m.id} value={m.id}>{m.name} — ₹{m.price}</option>)}
                  </select>
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => { const n = [...items]; n[i] = { ...item, quantity: Math.max(1, item.quantity - 1) }; setItems(n); }} className="w-7 h-7 rounded border border-border text-foreground hover:bg-muted flex items-center justify-center">
                      <Minus size={12} />
                    </button>
                    <span className="w-8 text-center text-sm">{item.quantity}</span>
                    <button type="button" onClick={() => { const n = [...items]; n[i] = { ...item, quantity: item.quantity + 1 }; setItems(n); }} className="w-7 h-7 rounded border border-border text-foreground hover:bg-muted flex items-center justify-center">
                      <Plus size={12} />
                    </button>
                  </div>
                  {items.length > 1 && (
                    <button type="button" onClick={() => removeItem(i)} className="text-destructive hover:text-destructive/80 text-xs">✕</button>
                  )}
                </div>
              ))}
            </div>
            <div className="text-right text-sm font-semibold text-primary mt-2">Total: ₹{total.toFixed(0)}</div>
          </div>
          <div>
            <label className="text-xs font-semibold text-muted-foreground mb-1 block">Remarks</label>
            <input className="input-field" value={remarks} onChange={e => setRemarks(e.target.value)} placeholder="Special instructions..." />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? <Loader2 size={14} className="animate-spin mr-1" /> : null}
              Place Order
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function OrdersPage() {
  const qc = useQueryClient();
  const { data: orders = [], isLoading } = useListOrders({ query: { queryKey: getListOrdersQueryKey() } });
  const { data: kitchen } = useGetKitchenOrders({ query: { queryKey: getGetKitchenOrdersQueryKey() } });
  const { data: menuItems = [] } = useListMenuItems({ query: { queryKey: getListMenuItemsQueryKey({}) } });
  const { data: bookings = [] } = useListBookings({ query: { queryKey: getListBookingsQueryKey() } });
  const createOrder = useCreateOrder();
  const updateOrder = useUpdateOrder();

  const [tab, setTab] = useState<"orders" | "kitchen">("orders");
  const [filter, setFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: getListOrdersQueryKey() });
    qc.invalidateQueries({ queryKey: getGetKitchenOrdersQueryKey() });
  };

  const handleStatus = async (id: number, status: string) => {
    await updateOrder.mutateAsync({ id, data: { status: status as any } });
    invalidate();
  };

  const filtered = orders.filter(o => filter === "all" || o.status === filter);

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Food Orders</h1>
          <p className="text-muted-foreground">{orders.length} total orders</p>
        </div>
        <button onClick={() => setModalOpen(true)} className="btn-primary flex items-center gap-2">
          <Plus size={16} /> New Order
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-5">
        {[{ key: "orders", label: "All Orders", icon: ShoppingBag }, { key: "kitchen", label: "Kitchen View", icon: ChefHat }].map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key as any)}
            className={cn("flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors border",
              tab === t.key ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border text-muted-foreground hover:border-primary/30"
            )}
          >
            <t.icon size={15} /> {t.label}
          </button>
        ))}
      </div>

      {tab === "orders" ? (
        <>
          <div className="flex gap-2 mb-5 flex-wrap">
            {["all", "pending", "preparing", "served"].map(s => (
              <button key={s} onClick={() => setFilter(s)}
                className={cn("px-3 py-1.5 rounded-lg text-sm font-medium capitalize border transition-colors",
                  filter === s ? "bg-primary text-white border-primary" : "bg-card border-border text-muted-foreground"
                )}>
                {s === "all" ? "All" : s} ({s === "all" ? orders.length : orders.filter(o => o.status === s).length})
              </button>
            ))}
          </div>

          {isLoading ? <div className="flex justify-center py-20"><Loader2 className="animate-spin text-primary" size={32} /></div> : (
            <div className="space-y-3">
              {filtered.map(o => (
                <div key={o.id} className="bg-card border border-border rounded-xl p-5">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div>
                      <div className="flex items-center gap-3">
                        <h3 className="font-bold text-foreground">Order #{o.id}</h3>
                        <span className={cn("text-xs font-semibold px-2.5 py-1 rounded-full border capitalize", STATUS_STYLES[o.status])}>
                          {o.status}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground mt-0.5">
                        Booking #{o.bookingId} • Room {(o as any).booking?.room?.roomNumber ?? "?"}
                        {o.remarks && ` • "${o.remarks}"`}
                      </p>
                    </div>
                    <p className="font-bold text-primary text-lg shrink-0">₹{Number(o.totalAmount).toFixed(0)}</p>
                  </div>
                  <div className="space-y-1 mb-4">
                    {(o.items ?? []).map((oi: any) => (
                      <div key={oi.id} className="flex justify-between text-sm">
                        <span className="text-foreground">{oi.menuItem?.name ?? `Item #${oi.menuItemId}`} × {oi.quantity}</span>
                        <span className="text-muted-foreground">₹{(oi.unitPrice * oi.quantity).toFixed(0)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    {o.status === "pending" && (
                      <button onClick={() => handleStatus(o.id, "preparing")} className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700">Start Preparing</button>
                    )}
                    {o.status === "preparing" && (
                      <button onClick={() => handleStatus(o.id, "served")} className="px-3 py-1.5 rounded-lg bg-green-600 text-white text-sm font-medium hover:bg-green-700">Mark Served</button>
                    )}
                  </div>
                </div>
              ))}
              {filtered.length === 0 && (
                <div className="flex flex-col items-center py-16 text-muted-foreground gap-3">
                  <ShoppingBag size={40} /> <p>No orders found</p>
                </div>
              )}
            </div>
          )}
        </>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[{ label: "Pending", orders: kitchen?.pending ?? [], color: "bg-amber-500" }, { label: "Preparing", orders: kitchen?.preparing ?? [], color: "bg-blue-500" }].map(section => (
            <div key={section.label} className="bg-card border border-border rounded-xl overflow-hidden">
              <div className={cn("px-5 py-3 text-white font-semibold", section.color)}>
                {section.label} ({section.orders.length})
              </div>
              {section.orders.length === 0 ? (
                <div className="py-10 text-center text-muted-foreground text-sm">No orders</div>
              ) : (
                <div className="divide-y divide-border">
                  {section.orders.map((o: any) => (
                    <div key={o.id} className="p-4">
                      <div className="flex justify-between mb-2">
                        <span className="font-bold text-foreground">#{o.id}</span>
                        <span className="text-sm text-muted-foreground">Room {o.booking?.room?.roomNumber ?? "?"}</span>
                      </div>
                      {(o.items ?? []).map((oi: any) => (
                        <p key={oi.id} className="text-sm text-foreground">{oi.menuItem?.name ?? `Item #${oi.menuItemId}`} × {oi.quantity}</p>
                      ))}
                      {o.remarks && <p className="text-xs text-amber-600 italic mt-1">{o.remarks}</p>}
                      <button
                        onClick={() => handleStatus(o.id, section.label === "Pending" ? "preparing" : "served")}
                        className={cn("mt-3 px-3 py-1.5 rounded-lg text-white text-sm font-medium w-full", section.label === "Pending" ? "bg-blue-600 hover:bg-blue-700" : "bg-green-600 hover:bg-green-700")}
                      >
                        {section.label === "Pending" ? "Start Preparing" : "Mark Served"}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <OrderModal open={modalOpen} onClose={() => setModalOpen(false)} bookings={bookings as any} menuItems={menuItems} onSave={async data => { await createOrder.mutateAsync({ data: data as any }); invalidate(); }} />
    </div>
  );
}
