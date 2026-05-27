import { useState } from "react";
import {
  useListGuests, getListGuestsQueryKey, useCreateGuest, useUpdateGuest,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Loader2, Search, Users, Edit2 } from "lucide-react";

function GuestModal({ open, onClose, initial, onSave }: {
  open: boolean; onClose: () => void; initial?: any;
  onSave: (data: any, id?: number) => Promise<void>;
}) {
  const [form, setForm] = useState({
    name: initial?.name ?? "",
    email: initial?.email ?? "",
    phone: initial?.phone ?? "",
    address: initial?.address ?? "",
    idType: initial?.idType ?? "aadhaar",
    idNumber: initial?.idNumber ?? "",
  });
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
          <h3 className="font-semibold text-foreground">{initial?.id ? "Edit Guest" : "Add Guest"}</h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">✕</button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="text-xs font-semibold text-muted-foreground mb-1 block">Full Name</label>
            <input className="input-field" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-muted-foreground mb-1 block">Phone</label>
              <input className="input-field" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} required />
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground mb-1 block">Email</label>
              <input type="email" className="input-field" value={form.email} onChange={e => setForm({...form, email: e.target.value})} />
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-muted-foreground mb-1 block">Address</label>
            <textarea className="input-field resize-none" rows={2} value={form.address} onChange={e => setForm({...form, address: e.target.value})} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-muted-foreground mb-1 block">ID Type</label>
              <select className="input-field" value={form.idType} onChange={e => setForm({...form, idType: e.target.value})}>
                <option value="aadhaar">Aadhaar</option>
                <option value="passport">Passport</option>
                <option value="pan">PAN</option>
                <option value="voter_id">Voter ID</option>
                <option value="driving_license">Driving License</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground mb-1 block">ID Number</label>
              <input className="input-field" value={form.idNumber} onChange={e => setForm({...form, idNumber: e.target.value})} />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? <Loader2 size={14} className="animate-spin mr-1" /> : null}
              {initial?.id ? "Save" : "Add Guest"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function GuestsPage() {
  const qc = useQueryClient();
  const { data: guests = [], isLoading } = useListGuests({ query: { queryKey: getListGuestsQueryKey() } });
  const createGuest = useCreateGuest();
  const updateGuest = useUpdateGuest();

  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);

  const invalidate = () => qc.invalidateQueries({ queryKey: getListGuestsQueryKey() });

  const handleSave = async (data: any, id?: number) => {
    if (id) await updateGuest.mutateAsync({ id, data });
    else await createGuest.mutateAsync({ data });
    invalidate();
  };

  const filtered = guests.filter(g =>
    !search || g.name.toLowerCase().includes(search.toLowerCase()) || g.phone?.includes(search) || g.email?.includes(search)
  );

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Guests</h1>
          <p className="text-muted-foreground">{guests.length} registered guests</p>
        </div>
        <button onClick={() => { setEditing(null); setModalOpen(true); }} className="btn-primary flex items-center gap-2">
          <Plus size={16} /> Add Guest
        </button>
      </div>

      <div className="relative mb-5">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name, phone or email..." className="input-field pl-9" />
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20"><Loader2 className="animate-spin text-primary" size={32} /></div>
      ) : (
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <table className="w-full">
            <thead className="bg-muted/50 border-b border-border">
              <tr>
                {["Name", "Phone", "Email", "ID", "Address", ""].map(h => (
                  <th key={h} className="text-xs font-semibold text-muted-foreground text-left px-4 py-3">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map(g => (
                <tr key={g.id} className="hover:bg-muted/20 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm font-bold">
                        {g.name.charAt(0)}
                      </div>
                      <span className="font-medium text-foreground">{g.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-foreground">{g.phone}</td>
                  <td className="px-4 py-3 text-sm text-muted-foreground">{g.email ?? "—"}</td>
                  <td className="px-4 py-3 text-sm">
                    {g.idType && (
                      <span className="text-xs bg-accent text-accent-foreground px-2 py-1 rounded-md capitalize">
                        {g.idType?.replace("_", " ")}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-sm text-muted-foreground max-w-48 truncate">{g.address ?? "—"}</td>
                  <td className="px-4 py-3">
                    <button onClick={() => { setEditing(g); setModalOpen(true); }} className="p-1.5 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground">
                      <Edit2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center py-16 text-muted-foreground">
                    <div className="flex flex-col items-center gap-3">
                      <Users size={36} />
                      <p>No guests found</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <GuestModal open={modalOpen} onClose={() => setModalOpen(false)} initial={editing} onSave={handleSave} />
    </div>
  );
}
