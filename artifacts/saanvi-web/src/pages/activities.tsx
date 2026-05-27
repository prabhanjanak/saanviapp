import { useState } from "react";
import {
  useListActivities, getListActivitiesQueryKey,
  useCreateActivity, useUpdateActivity,
  useListActivityBookings, getListActivityBookingsQueryKey,
  useCreateActivityBooking,
  useListBookings, getListBookingsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Loader2, Dumbbell, Edit2, Users } from "lucide-react";
import { cn } from "@/lib/utils";

function ActivityModal({ open, onClose, initial, onSave }: {
  open: boolean; onClose: () => void; initial?: any;
  onSave: (data: any, id?: number) => Promise<void>;
}) {
  const [form, setForm] = useState({
    name: initial?.name ?? "",
    description: initial?.description ?? "",
    pricePerPerson: initial?.pricePerPerson ?? "",
    isActive: initial?.isActive ?? true,
  });
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await onSave({ ...form, pricePerPerson: Number(form.pricePerPerson) }, initial?.id);
    setSaving(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-card rounded-xl border border-border w-full max-w-md shadow-xl">
        <div className="flex items-center justify-between p-5 border-b border-border">
          <h3 className="font-semibold">{initial?.id ? "Edit Activity" : "Add Activity"}</h3>
          <button onClick={onClose} className="text-muted-foreground">✕</button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="text-xs font-semibold text-muted-foreground mb-1 block">Name</label>
            <input className="input-field" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required />
          </div>
          <div>
            <label className="text-xs font-semibold text-muted-foreground mb-1 block">Description</label>
            <textarea className="input-field resize-none" rows={2} value={form.description} onChange={e => setForm({...form, description: e.target.value})} />
          </div>
          <div>
            <label className="text-xs font-semibold text-muted-foreground mb-1 block">Price per Person (₹)</label>
            <input type="number" className="input-field" value={form.pricePerPerson} onChange={e => setForm({...form, pricePerPerson: e.target.value})} min={0} required />
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.isActive} onChange={e => setForm({...form, isActive: e.target.checked})} className="w-4 h-4" />
            <span className="text-sm">Active (visible to guests)</span>
          </label>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? <Loader2 size={14} className="animate-spin mr-1" /> : null}
              {initial?.id ? "Save" : "Add"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function BookActivityModal({ open, onClose, activities, bookings, onSave }: {
  open: boolean; onClose: () => void; activities: any[]; bookings: any[];
  onSave: (data: any) => Promise<void>;
}) {
  const today = new Date().toISOString().split("T")[0];
  const [form, setForm] = useState({
    activityId: activities[0]?.id ?? 1,
    bookingId: bookings[0]?.id ?? 1,
    scheduledDate: today,
    participants: 1,
    notes: "",
  });
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await onSave({ ...form, activityId: Number(form.activityId), bookingId: Number(form.bookingId), participants: Number(form.participants) });
    setSaving(false);
    onClose();
  };

  const selectedActivity = activities.find(a => a.id === Number(form.activityId));
  const total = selectedActivity ? Number(selectedActivity.pricePerPerson) * Number(form.participants) : 0;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-card rounded-xl border border-border w-full max-w-md shadow-xl">
        <div className="flex items-center justify-between p-5 border-b border-border">
          <h3 className="font-semibold">Book Activity</h3>
          <button onClick={onClose} className="text-muted-foreground">✕</button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="text-xs font-semibold text-muted-foreground mb-1 block">Activity</label>
            <select className="input-field" value={form.activityId} onChange={e => setForm({...form, activityId: e.target.value})}>
              {activities.filter(a => a.isActive).map(a => <option key={a.id} value={a.id}>{a.name} — ₹{a.pricePerPerson}/person</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-muted-foreground mb-1 block">Guest Booking</label>
            <select className="input-field" value={form.bookingId} onChange={e => setForm({...form, bookingId: e.target.value})}>
              {bookings.filter(b => b.status === "checked_in").map(b => (
                <option key={b.id} value={b.id}>Room {b.room?.roomNumber} — {b.guest?.name}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-muted-foreground mb-1 block">Date</label>
              <input type="date" className="input-field" value={form.scheduledDate} onChange={e => setForm({...form, scheduledDate: e.target.value})} required />
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground mb-1 block">Participants</label>
              <input type="number" className="input-field" value={form.participants} onChange={e => setForm({...form, participants: Number(e.target.value)})} min={1} />
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-muted-foreground mb-1 block">Notes</label>
            <input className="input-field" value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} />
          </div>
          <div className="bg-accent/30 rounded-lg p-3 text-sm font-semibold text-accent-foreground">
            Total: ₹{total.toFixed(0)} ({form.participants} × ₹{selectedActivity?.pricePerPerson ?? 0})
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? <Loader2 size={14} className="animate-spin mr-1" /> : null}
              Book Activity
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function ActivitiesPage() {
  const qc = useQueryClient();
  const { data: activities = [], isLoading } = useListActivities({ query: { queryKey: getListActivitiesQueryKey() } });
  const { data: activityBookings = [] } = useListActivityBookings({ query: { queryKey: getListActivityBookingsQueryKey({}) } });
  const { data: bookings = [] } = useListBookings({ query: { queryKey: getListBookingsQueryKey() } });
  const createActivity = useCreateActivity();
  const updateActivity = useUpdateActivity();
  const createActivityBooking = useCreateActivityBooking();

  const [tab, setTab] = useState<"activities" | "bookings">("activities");
  const [modalOpen, setModalOpen] = useState(false);
  const [bookModalOpen, setBookModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: getListActivitiesQueryKey() });
    qc.invalidateQueries({ queryKey: getListActivityBookingsQueryKey({}) });
  };

  const handleSave = async (data: any, id?: number) => {
    if (id) await updateActivity.mutateAsync({ id, data });
    else await createActivity.mutateAsync({ data });
    invalidate();
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Activities</h1>
          <p className="text-muted-foreground">{activities.length} activities</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setBookModalOpen(true)} className="btn-secondary flex items-center gap-2">
            <Users size={16} /> Book Activity
          </button>
          <button onClick={() => { setEditing(null); setModalOpen(true); }} className="btn-primary flex items-center gap-2">
            <Plus size={16} /> Add Activity
          </button>
        </div>
      </div>

      <div className="flex gap-2 mb-5">
        {[{ key: "activities", label: "Activities" }, { key: "bookings", label: "Bookings" }].map(t => (
          <button key={t.key} onClick={() => setTab(t.key as any)}
            className={cn("px-4 py-2 rounded-lg text-sm font-medium border transition-colors",
              tab === t.key ? "bg-primary text-white border-primary" : "bg-card border-border text-muted-foreground"
            )}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === "activities" ? (
        isLoading ? <div className="flex justify-center py-20"><Loader2 className="animate-spin text-primary" size={32} /></div> : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {activities.map(a => (
              <div key={a.id} className="bg-card border border-border rounded-xl p-5 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between mb-3">
                  <div className="p-2.5 rounded-lg bg-primary/10">
                    <Dumbbell size={20} className="text-primary" />
                  </div>
                  <span className={cn("text-xs font-semibold px-2.5 py-1 rounded-full", a.isActive ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-500")}>
                    {a.isActive ? "Active" : "Inactive"}
                  </span>
                </div>
                <h3 className="font-bold text-foreground mb-1">{a.name}</h3>
                {a.description && <p className="text-sm text-muted-foreground mb-3">{a.description}</p>}
                <p className="text-xl font-bold text-primary mb-4">₹{Number(a.pricePerPerson).toFixed(0)}<span className="text-sm text-muted-foreground font-normal">/person</span></p>
                <button onClick={() => { setEditing(a); setModalOpen(true); }} className="btn-secondary w-full flex items-center justify-center gap-2 text-sm">
                  <Edit2 size={13} /> Edit
                </button>
              </div>
            ))}
            {activities.length === 0 && (
              <div className="col-span-3 flex flex-col items-center py-16 text-muted-foreground gap-3">
                <Dumbbell size={40} /> <p>No activities yet</p>
              </div>
            )}
          </div>
        )
      ) : (
        <div className="space-y-3">
          {activityBookings.map(ab => (
            <div key={ab.id} className="bg-card border border-border rounded-xl p-5">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-foreground">{ab.activity?.name ?? `Activity #${ab.activityId}`}</h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    Booking #{ab.bookingId} • {ab.participants} participants • {ab.scheduledDate}
                  </p>
                  {ab.notes && <p className="text-xs text-muted-foreground italic mt-1">"{ab.notes}"</p>}
                </div>
                <p className="font-bold text-primary">₹{Number(ab.totalAmount).toFixed(0)}</p>
              </div>
            </div>
          ))}
          {activityBookings.length === 0 && (
            <div className="flex flex-col items-center py-16 text-muted-foreground gap-3">
              <Dumbbell size={40} /> <p>No activity bookings yet</p>
            </div>
          )}
        </div>
      )}

      <ActivityModal open={modalOpen} onClose={() => setModalOpen(false)} initial={editing} onSave={handleSave} />
      <BookActivityModal open={bookModalOpen} onClose={() => setBookModalOpen(false)} activities={activities} bookings={bookings as any}
        onSave={async data => { await createActivityBooking.mutateAsync({ data: data as any }); invalidate(); }} />
    </div>
  );
}
