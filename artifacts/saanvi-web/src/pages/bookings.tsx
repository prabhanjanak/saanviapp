import { useState } from "react";
import {
  useListBookings, getListBookingsQueryKey,
  useCreateBooking, useUpdateBooking, useCheckInBooking, useCheckOutBooking,
  useListRooms, getListRoomsQueryKey,
  useListGuests, getListGuestsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Loader2, Search, LogIn, LogOut, Calendar } from "lucide-react";
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  confirmed: "bg-blue-50 text-blue-700 border-blue-200",
  checked_in: "bg-green-50 text-green-700 border-green-200",
  checked_out: "bg-gray-100 text-gray-600 border-gray-200",
  cancelled: "bg-red-50 text-red-700 border-red-200",
};

const PAY_STYLES: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700",
  partial: "bg-blue-50 text-blue-700",
  paid: "bg-green-50 text-green-700",
};

function BookingModal({ open, onClose, rooms, guests, onSave }: {
  open: boolean; onClose: () => void; rooms: any[]; guests: any[];
  onSave: (data: any) => Promise<void>;
}) {
  const today = new Date().toISOString().split("T")[0];
  const tomorrow = new Date(Date.now() + 86400000).toISOString().split("T")[0];
  const [form, setForm] = useState({
    guestId: guests[0]?.id ?? 1,
    roomId: rooms[0]?.id ?? 1,
    checkIn: today,
    checkOut: tomorrow,
    numberOfGuests: 2,
    paymentStatus: "pending",
    specialRequests: "",
  });
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await onSave(form);
    setSaving(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-card rounded-xl border border-border w-full max-w-md shadow-xl">
        <div className="flex items-center justify-between p-5 border-b border-border">
          <h3 className="font-semibold text-foreground">New Booking</h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">✕</button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="text-xs font-semibold text-muted-foreground mb-1 block">Guest</label>
            <select className="input-field" value={form.guestId} onChange={e => setForm({...form, guestId: Number(e.target.value)})}>
              {guests.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-muted-foreground mb-1 block">Room</label>
            <select className="input-field" value={form.roomId} onChange={e => setForm({...form, roomId: Number(e.target.value)})}>
              {rooms.filter(r => r.status === "available" || r.id === form.roomId).map(r => (
                <option key={r.id} value={r.id}>Room {r.roomNumber} ({r.type}) — ₹{r.pricePerNight}/night</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-muted-foreground mb-1 block">Check-in</label>
              <input type="date" className="input-field" value={form.checkIn} onChange={e => setForm({...form, checkIn: e.target.value})} required />
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground mb-1 block">Check-out</label>
              <input type="date" className="input-field" value={form.checkOut} onChange={e => setForm({...form, checkOut: e.target.value})} required />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-muted-foreground mb-1 block">Guests</label>
              <input type="number" className="input-field" value={form.numberOfGuests} onChange={e => setForm({...form, numberOfGuests: Number(e.target.value)})} min={1} />
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground mb-1 block">Payment</label>
              <select className="input-field" value={form.paymentStatus} onChange={e => setForm({...form, paymentStatus: e.target.value})}>
                <option value="pending">Pending</option>
                <option value="partial">Partial</option>
                <option value="paid">Paid</option>
              </select>
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-muted-foreground mb-1 block">Special Requests</label>
            <textarea className="input-field resize-none" rows={2} value={form.specialRequests} onChange={e => setForm({...form, specialRequests: e.target.value})} />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? <Loader2 size={14} className="animate-spin mr-1" /> : null}
              Create Booking
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function BookingsPage() {
  const qc = useQueryClient();
  const { data: bookings = [], isLoading } = useListBookings({ query: { queryKey: getListBookingsQueryKey() } });
  const { data: rooms = [] } = useListRooms({ query: { queryKey: getListRoomsQueryKey() } });
  const { data: guests = [] } = useListGuests({ query: { queryKey: getListGuestsQueryKey() } });
  const createBooking = useCreateBooking();
  const checkIn = useCheckInBooking();
  const checkOut = useCheckOutBooking();

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);

  const invalidate = () => qc.invalidateQueries({ queryKey: getListBookingsQueryKey() });

  const filtered = bookings.filter(b => {
    const matchStatus = filter === "all" || b.status === filter;
    const matchSearch = !search ||
      (b.guest?.name?.toLowerCase().includes(search.toLowerCase())) ||
      (b.room?.roomNumber?.includes(search));
    return matchStatus && matchSearch;
  });

  const handleCheckIn = async (id: number) => {
    await checkIn.mutateAsync({ id });
    invalidate();
  };
  const handleCheckOut = async (id: number) => {
    await checkOut.mutateAsync({ id });
    invalidate();
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Bookings</h1>
          <p className="text-muted-foreground">{bookings.length} total bookings</p>
        </div>
        <button onClick={() => setModalOpen(true)} className="btn-primary flex items-center gap-2">
          <Plus size={16} /> New Booking
        </button>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 mb-5 flex-wrap">
        {["all", "confirmed", "checked_in", "checked_out", "pending"].map(s => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={cn("px-4 py-2 rounded-lg text-sm font-medium transition-colors capitalize border",
              filter === s ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border text-muted-foreground hover:border-primary/30"
            )}
          >
            {s === "all" ? "All" : s.replace("_", " ")} ({s === "all" ? bookings.length : bookings.filter(b => b.status === s).length})
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="relative mb-5">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search guest or room..." className="input-field pl-9" />
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20"><Loader2 className="animate-spin text-primary" size={32} /></div>
      ) : (
        <div className="space-y-3">
          {filtered.map(b => (
            <div key={b.id} className="bg-card border border-border rounded-xl p-5 hover:shadow-sm transition-shadow">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="font-bold text-foreground">{b.guest?.name ?? `Guest #${b.guestId}`}</h3>
                    <span className={cn("text-xs font-semibold px-2.5 py-1 rounded-full border capitalize", STATUS_STYLES[b.status])}>
                      {b.status.replace("_", " ")}
                    </span>
                    <span className={cn("text-xs font-semibold px-2.5 py-1 rounded-full capitalize", PAY_STYLES[b.paymentStatus])}>
                      {b.paymentStatus}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
                    <span>Room {b.room?.roomNumber} • {b.room?.type?.replace("_"," ")}</span>
                    <span>{b.checkIn} → {b.checkOut}</span>
                    <span>{b.numberOfGuests} guests</span>
                    {b.guest?.phone && <span>{b.guest.phone}</span>}
                  </div>
                  {b.specialRequests && (
                    <p className="text-xs text-muted-foreground mt-2 italic">"{b.specialRequests}"</p>
                  )}
                </div>
                <div className="flex gap-2">
                  {b.status === "confirmed" && (
                    <button onClick={() => handleCheckIn(b.id)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-green-600 text-white text-sm font-medium hover:bg-green-700 transition-colors">
                      <LogIn size={14} /> Check In
                    </button>
                  )}
                  {b.status === "checked_in" && (
                    <button onClick={() => handleCheckOut(b.id)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 text-white text-sm font-medium hover:bg-amber-700 transition-colors">
                      <LogOut size={14} /> Check Out
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground gap-3">
              <Calendar size={40} />
              <p>No bookings found</p>
            </div>
          )}
        </div>
      )}

      <BookingModal
        open={modalOpen} onClose={() => setModalOpen(false)}
        rooms={rooms} guests={guests}
        onSave={async (data) => { await createBooking.mutateAsync({ data: data as any }); invalidate(); }}
      />
    </div>
  );
}
