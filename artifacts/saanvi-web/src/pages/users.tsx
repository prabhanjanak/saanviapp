import { useState } from "react";
import {
  useListUsers, getListUsersQueryKey, useCreateUser, useUpdateUser, useDeleteUser,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Loader2, UserCog, Edit2, Trash2, Shield } from "lucide-react";
import { cn } from "@/lib/utils";

const ROLE_STYLES: Record<string, string> = {
  admin: "bg-red-50 text-red-700 border-red-200",
  management: "bg-amber-50 text-amber-700 border-amber-200",
  employee: "bg-blue-50 text-blue-700 border-blue-200",
};

function UserModal({ open, onClose, initial, onSave }: {
  open: boolean; onClose: () => void; initial?: any;
  onSave: (data: any, id?: number) => Promise<void>;
}) {
  const [form, setForm] = useState({
    name: initial?.name ?? "",
    email: initial?.email ?? "",
    phone: initial?.phone ?? "",
    role: initial?.role ?? "employee",
    password: "",
  });
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const data: any = { name: form.name, email: form.email, phone: form.phone, role: form.role };
    if (form.password) data.password = form.password;
    await onSave(data, initial?.id);
    setSaving(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-card rounded-xl border border-border w-full max-w-md shadow-xl">
        <div className="flex items-center justify-between p-5 border-b border-border">
          <h3 className="font-semibold">{initial?.id ? "Edit User" : "Add Staff User"}</h3>
          <button onClick={onClose} className="text-muted-foreground">✕</button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="text-xs font-semibold text-muted-foreground mb-1 block">Full Name</label>
            <input className="input-field" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-muted-foreground mb-1 block">Email</label>
              <input type="email" className="input-field" value={form.email} onChange={e => setForm({...form, email: e.target.value})} required />
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground mb-1 block">Phone</label>
              <input className="input-field" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} />
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-muted-foreground mb-1 block">Role</label>
            <select className="input-field" value={form.role} onChange={e => setForm({...form, role: e.target.value})}>
              <option value="employee">Employee</option>
              <option value="management">Management</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-muted-foreground mb-1 block">{initial?.id ? "New Password (leave blank to keep)" : "Password"}</label>
            <input type="password" className="input-field" value={form.password} onChange={e => setForm({...form, password: e.target.value})} {...(!initial?.id && { required: true })} placeholder={initial?.id ? "Leave blank to keep current" : ""} />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? <Loader2 size={14} className="animate-spin mr-1" /> : null}
              {initial?.id ? "Save" : "Add User"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function UsersPage() {
  const qc = useQueryClient();
  const { data: users = [], isLoading } = useListUsers({ query: { queryKey: getListUsersQueryKey() } });
  const createUser = useCreateUser();
  const updateUser = useUpdateUser();
  const deleteUser = useDeleteUser();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);

  const invalidate = () => qc.invalidateQueries({ queryKey: getListUsersQueryKey() });

  const handleSave = async (data: any, id?: number) => {
    if (id) await updateUser.mutateAsync({ id, data });
    else await createUser.mutateAsync({ data });
    invalidate();
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this user? This cannot be undone.")) return;
    await deleteUser.mutateAsync({ id });
    invalidate();
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Staff Users</h1>
          <p className="text-muted-foreground">{users.length} staff members</p>
        </div>
        <button onClick={() => { setEditing(null); setModalOpen(true); }} className="btn-primary flex items-center gap-2">
          <Plus size={16} /> Add User
        </button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20"><Loader2 className="animate-spin text-primary" size={32} /></div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {users.map(u => (
            <div key={u.id} className="bg-card border border-border rounded-xl p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start gap-4 mb-4">
                <div className={cn("w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold text-white", {
                  "bg-red-500": u.role === "admin",
                  "bg-amber-500": u.role === "management",
                  "bg-primary": u.role === "employee",
                })}>
                  {u.name.split(" ").map(n => n[0]).slice(0, 2).join("")}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-foreground">{u.name}</h3>
                  <p className="text-sm text-muted-foreground truncate">{u.email}</p>
                  {u.phone && <p className="text-xs text-muted-foreground">{u.phone}</p>}
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className={cn("flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border capitalize", ROLE_STYLES[u.role])}>
                  <Shield size={10} /> {u.role}
                </span>
                <span className={cn("text-xs px-2 py-1 rounded-full", u.isActive ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-500")}>
                  {u.isActive ? "Active" : "Inactive"}
                </span>
              </div>
              <div className="flex gap-2 mt-4 pt-4 border-t border-border">
                <button onClick={() => { setEditing(u); setModalOpen(true); }} className="btn-secondary flex-1 flex items-center justify-center gap-1.5 text-sm">
                  <Edit2 size={13} /> Edit
                </button>
                <button onClick={() => handleDelete(u.id)} className="p-2 rounded-lg border border-destructive/30 text-destructive hover:bg-destructive/5 transition-colors">
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
          {users.length === 0 && (
            <div className="col-span-3 flex flex-col items-center py-16 text-muted-foreground gap-3">
              <UserCog size={40} /><p>No users found</p>
            </div>
          )}
        </div>
      )}

      <UserModal open={modalOpen} onClose={() => setModalOpen(false)} initial={editing} onSave={handleSave} />
    </div>
  );
}
