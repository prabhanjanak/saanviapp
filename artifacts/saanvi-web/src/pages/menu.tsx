import { useState } from "react";
import {
  useListCategories, getListCategoriesQueryKey, useCreateCategory,
  useListMenuItems, getListMenuItemsQueryKey, useCreateMenuItem, useUpdateMenuItem, useDeleteMenuItem,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Loader2, UtensilsCrossed, Edit2, Trash2, Leaf } from "lucide-react";
import { cn } from "@/lib/utils";

function MenuItemModal({ open, onClose, categories, initial, onSave }: {
  open: boolean; onClose: () => void; categories: any[]; initial?: any;
  onSave: (data: any, id?: number) => Promise<void>;
}) {
  const [form, setForm] = useState({
    categoryId: initial?.categoryId ?? categories[0]?.id ?? 1,
    name: initial?.name ?? "",
    description: initial?.description ?? "",
    price: initial?.price ?? "",
    isVeg: initial?.isVeg ?? true,
    isAvailable: initial?.isAvailable ?? true,
  });
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await onSave({ ...form, price: Number(form.price), categoryId: Number(form.categoryId) }, initial?.id);
    setSaving(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-card rounded-xl border border-border w-full max-w-md shadow-xl">
        <div className="flex items-center justify-between p-5 border-b border-border">
          <h3 className="font-semibold">{initial?.id ? "Edit Item" : "Add Menu Item"}</h3>
          <button onClick={onClose} className="text-muted-foreground">✕</button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="text-xs font-semibold text-muted-foreground mb-1 block">Category</label>
            <select className="input-field" value={form.categoryId} onChange={e => setForm({...form, categoryId: e.target.value})}>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-muted-foreground mb-1 block">Name</label>
            <input className="input-field" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required />
          </div>
          <div>
            <label className="text-xs font-semibold text-muted-foreground mb-1 block">Description</label>
            <input className="input-field" value={form.description} onChange={e => setForm({...form, description: e.target.value})} />
          </div>
          <div>
            <label className="text-xs font-semibold text-muted-foreground mb-1 block">Price (₹)</label>
            <input type="number" className="input-field" value={form.price} onChange={e => setForm({...form, price: e.target.value})} min={0} required />
          </div>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.isVeg} onChange={e => setForm({...form, isVeg: e.target.checked})} className="w-4 h-4" />
              <span className="text-sm">Vegetarian</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.isAvailable} onChange={e => setForm({...form, isAvailable: e.target.checked})} className="w-4 h-4" />
              <span className="text-sm">Available</span>
            </label>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? <Loader2 size={14} className="animate-spin mr-1" /> : null}
              {initial?.id ? "Save" : "Add Item"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function MenuPage() {
  const qc = useQueryClient();
  const { data: categories = [], isLoading: loadingCats } = useListCategories({ query: { queryKey: getListCategoriesQueryKey() } });
  const { data: items = [], isLoading: loadingItems } = useListMenuItems({ query: { queryKey: getListMenuItemsQueryKey({}) } });
  const createMenuItem = useCreateMenuItem();
  const updateMenuItem = useUpdateMenuItem();
  const deleteMenuItem = useDeleteMenuItem();
  const createCategory = useCreateCategory();

  const [selectedCat, setSelectedCat] = useState<number | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [newCatName, setNewCatName] = useState("");

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: getListMenuItemsQueryKey({}) });
    qc.invalidateQueries({ queryKey: getListCategoriesQueryKey() });
  };

  const handleSave = async (data: any, id?: number) => {
    if (id) await updateMenuItem.mutateAsync({ id, data });
    else await createMenuItem.mutateAsync({ data });
    invalidate();
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this item?")) return;
    await deleteMenuItem.mutateAsync({ id });
    invalidate();
  };

  const handleAddCategory = async () => {
    if (!newCatName.trim()) return;
    await createCategory.mutateAsync({ data: { name: newCatName.trim() } });
    setNewCatName("");
    qc.invalidateQueries({ queryKey: getListCategoriesQueryKey() });
  };

  const filteredItems = selectedCat ? items.filter(i => i.categoryId === selectedCat) : items;

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Menu</h1>
          <p className="text-muted-foreground">{items.length} items across {categories.length} categories</p>
        </div>
        <button onClick={() => { setEditing(null); setModalOpen(true); }} className="btn-primary flex items-center gap-2">
          <Plus size={16} /> Add Item
        </button>
      </div>

      {/* Category filter */}
      <div className="flex gap-2 mb-5 flex-wrap items-center">
        <button
          onClick={() => setSelectedCat(null)}
          className={cn("px-4 py-2 rounded-lg text-sm font-medium border transition-colors",
            !selectedCat ? "bg-primary text-white border-primary" : "bg-card border-border text-muted-foreground"
          )}>
          All ({items.length})
        </button>
        {categories.map(c => (
          <button key={c.id}
            onClick={() => setSelectedCat(selectedCat === c.id ? null : c.id)}
            className={cn("px-4 py-2 rounded-lg text-sm font-medium border transition-colors",
              selectedCat === c.id ? "bg-primary text-white border-primary" : "bg-card border-border text-muted-foreground"
            )}>
            {c.name} ({items.filter(i => i.categoryId === c.id).length})
          </button>
        ))}
        {/* Quick add category */}
        <div className="flex gap-1 ml-2">
          <input
            value={newCatName}
            onChange={e => setNewCatName(e.target.value)}
            placeholder="New category..."
            className="input-field text-sm py-1.5 w-36"
            onKeyDown={e => e.key === "Enter" && handleAddCategory()}
          />
          <button onClick={handleAddCategory} className="btn-secondary text-sm py-1.5 px-3">Add</button>
        </div>
      </div>

      {loadingItems ? (
        <div className="flex justify-center py-20"><Loader2 className="animate-spin text-primary" size={32} /></div>
      ) : (
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <table className="w-full">
            <thead className="bg-muted/50 border-b border-border">
              <tr>
                {["Item", "Category", "Price", "Type", "Status", ""].map(h => (
                  <th key={h} className="text-xs font-semibold text-muted-foreground text-left px-4 py-3">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredItems.map(item => (
                <tr key={item.id} className="hover:bg-muted/20 transition-colors">
                  <td className="px-4 py-3">
                    <p className="font-medium text-foreground">{item.name}</p>
                    {item.description && <p className="text-xs text-muted-foreground mt-0.5">{item.description}</p>}
                  </td>
                  <td className="px-4 py-3 text-sm text-muted-foreground">
                    {categories.find(c => c.id === item.categoryId)?.name ?? "—"}
                  </td>
                  <td className="px-4 py-3 font-semibold text-primary">₹{Number(item.price).toFixed(0)}</td>
                  <td className="px-4 py-3">
                    <span className={cn("flex items-center gap-1 text-xs font-semibold w-fit px-2 py-1 rounded-full", item.isVeg ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700")}>
                      {item.isVeg ? <Leaf size={10} /> : null}
                      {item.isVeg ? "Veg" : "Non-veg"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn("text-xs font-semibold px-2 py-1 rounded-full", item.isAvailable ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-500")}>
                      {item.isAvailable ? "Available" : "Unavailable"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1">
                      <button onClick={() => { setEditing(item); setModalOpen(true); }} className="p-1.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground"><Edit2 size={13} /></button>
                      <button onClick={() => handleDelete(item.id)} className="p-1.5 rounded hover:bg-destructive/10 text-destructive"><Trash2 size={13} /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredItems.length === 0 && (
                <tr><td colSpan={6} className="text-center py-16 text-muted-foreground">
                  <div className="flex flex-col items-center gap-3"><UtensilsCrossed size={36} /><p>No items found</p></div>
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <MenuItemModal open={modalOpen} onClose={() => setModalOpen(false)} categories={categories} initial={editing} onSave={handleSave} />
    </div>
  );
}
