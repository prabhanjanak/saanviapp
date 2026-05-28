import { useState } from "react";
import {
  useListRooms, getListRoomsQueryKey,
  useCreateRoom, useUpdateRoom, useUpdateRoomStatus, useDeleteRoom,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Loader2, Search, Edit2, Trash2, BedDouble } from "lucide-react";
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<string, string> = {
  available: "bg-green-50 text-green-700 border-green-200",
  occupied: "bg-red-50 text-red-700 border-red-200",
  cleaning: "bg-amber-50 text-amber-700 border-amber-200",
  maintenance: "bg-gray-100 text-gray-600 border-gray-200",
};

const ROOM_TYPES = ["deluxe", "cottage", "family_suite", "dormitory", "custom"];
const STATUS_OPTIONS = ["available", "occupied", "cleaning", "maintenance"];

interface RoomForm {
  roomNumber: string; type: string; capacity: number; pricePerNight: number; description: string;
}

function RoomModal({ open, onClose, initial, onSave }: {
  open: boolean; onClose: () => void;
  initial?: RoomForm & { id?: number };
  onSave: (data: RoomForm, id?: number) => Promise<void>;
}) {
  const [form, setForm] = useState<RoomForm>(initial ?? { roomNumber: "", type: "deluxe", capacity: 2, pricePerNight: 2000, description: "" });
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await onSave(form, initial?.id);
    setSaving(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-card rounded-xl border border-border w-full max-w-md shadow-xl">
        <div className="flex items-center justify-between p-5 border-b border-border">
          <h3 className="font-semibold text-foreground">{initial?.id ? "Edit Room" : "Add Room"}</h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">✕</button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-muted-foreground mb-1 block">Room Number</label>
              <input className="input-field" value={form.roomNumber} onChange={e => setForm({...form, roomNumber: e.target.value})} required />
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground mb-1 block">Type</label>
              <select className="input-field" value={form.type} onChange={e => setForm({...form, type: e.target.value})}>
                {ROOM_TYPES.map(t => <option key={t} value={t}>{t.replace("_", " ")}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-muted-foreground mb-1 block">Capacity</label>
              <input type="number" className="input-field" value={form.capacity} onChange={e => setForm({...form, capacity: Number(e.target.value)})} min={1} required />
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground mb-1 block">Price / Night (₹)</label>
              <input type="number" className="input-field" value={form.pricePerNight} onChange={e => setForm({...form, pricePerNight: Number(e.target.value)})} min={0} required />
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-muted-foreground mb-1 block">Description</label>
            <textarea className="input-field resize-none" rows={2} value={form.description} onChange={e => setForm({...form, description: e.target.value})} />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? <Loader2 size={14} className="animate-spin mr-1" /> : null}
              {initial?.id ? "Save Changes" : "Add Room"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function RoomsPage() {
  const qc = useQueryClient();
  const { data: rooms = [], isLoading } = useListRooms({ query: { queryKey: getListRoomsQueryKey() } });
  const createRoom = useCreateRoom();
  const updateRoom = useUpdateRoom();
  const updateStatus = useUpdateRoomStatus();
  const deleteRoom = useDeleteRoom();

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);

  const filtered = rooms.filter(r => {
    const matchStatus = filter === "all" || r.status === filter;
    const matchSearch = !search || r.roomNumber.toLowerCase().includes(search.toLowerCase()) || r.type.includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: getListRoomsQueryKey() });

  const handleSave = async (data: any, id?: number) => {
    if (id) {
      await updateRoom.mutateAsync({ id, data });
    } else {
      await createRoom.mutateAsync({ data });
    }
    invalidate();
  };

  const handleStatusChange = async (id: number, status: string) => {
    await updateStatus.mutateAsync({ id, data: { status: status as any } });
    invalidate();
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this room? This cannot be undone.")) return;
    try {
      await deleteRoom.mutateAsync({ id });
      invalidate();
    } catch (err: any) {
      const msg = err?.response?.data?.error ?? err?.message ?? "Failed to delete room.";
      alert(msg);
    }
  };

  const counts = STATUS_OPTIONS.reduce((acc, s) => ({ ...acc, [s]: rooms.filter(r => r.status === s).length }), {} as Record<string,number>);

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Rooms</h1>
          <p className="text-muted-foreground">{rooms.length} rooms total</p>
        </div>
        <button onClick={() => { setEditing(null); setModalOpen(true); }} className="btn-primary flex items-center gap-2">
          <Plus size={16} /> Add Room
        </button>
      </div>

      {/* Status counters */}
      <div className="grid grid-cols-4 gap-3 mb-5">
        {STATUS_OPTIONS.map(s => (
          <button
            key={s}
            onClick={() => setFilter(filter === s ? "all" : s)}
            className={cn("rounded-xl border p-3 text-center cursor-pointer transition-all", filter === s ? STATUS_STYLES[s] : "bg-card border-border hover:border-primary/30")}
          >
            <p className="text-xl font-bold">{counts[s] ?? 0}</p>
            <p className="text-xs mt-0.5 capitalize">{s}</p>
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="relative mb-5">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search by room number or type..."
          className="input-field pl-9"
        />
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20"><Loader2 className="animate-spin text-primary" size={32} /></div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map(room => (
            <div key={room.id} className="bg-card border border-border rounded-xl overflow-hidden hover:shadow-md transition-shadow">
              <div className={cn("h-1.5", {
                "bg-green-500": room.status === "available",
                "bg-red-500": room.status === "occupied",
                "bg-amber-500": room.status === "cleaning",
                "bg-gray-400": room.status === "maintenance",
              })} />
              <div className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-bold text-foreground text-lg">Room {room.roomNumber}</h3>
                    <p className="text-muted-foreground text-sm capitalize">{room.type.replace("_", " ")}</p>
                  </div>
                  <span className={cn("text-xs font-semibold px-2.5 py-1 rounded-full border capitalize", STATUS_STYLES[room.status])}>
                    {room.status}
                  </span>
                </div>

                <div className="space-y-1 mb-4">
                  <p className="text-primary font-bold text-lg">₹{Number(room.pricePerNight).toLocaleString()}<span className="text-xs text-muted-foreground font-normal">/night</span></p>
                  <p className="text-sm text-muted-foreground">{room.capacity} guests max</p>
                </div>

                {room.status !== "occupied" && (
                  <div className="mb-3">
                    <label className="text-xs text-muted-foreground mb-1 block">Change Status</label>
                    <select
                      value={room.status}
                      onChange={e => handleStatusChange(room.id, e.target.value)}
                      className="input-field text-sm"
                    >
                      {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                )}

                <div className="flex gap-2">
                  <button onClick={() => { setEditing(room); setModalOpen(true); }} className="btn-secondary flex-1 flex items-center justify-center gap-1 text-sm py-1.5">
                    <Edit2 size={13} /> Edit
                  </button>
                  <button onClick={() => handleDelete(room.id)} className="p-1.5 rounded-lg border border-destructive/30 text-destructive hover:bg-destructive/5 transition-colors">
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            </div>
          ))}

          {filtered.length === 0 && (
            <div className="col-span-full flex flex-col items-center justify-center py-16 text-muted-foreground gap-3">
              <BedDouble size={40} />
              <p>No rooms found</p>
            </div>
          )}
        </div>
      )}

      <RoomModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        initial={editing}
        onSave={handleSave}
      />
    </div>
  );
}
