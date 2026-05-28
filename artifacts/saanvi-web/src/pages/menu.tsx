import { useState, useRef } from "react";
import {
  useListCategories, getListCategoriesQueryKey, useCreateCategory,
  useListMenuItems, getListMenuItemsQueryKey, useCreateMenuItem, useUpdateMenuItem, useDeleteMenuItem,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Loader2, UtensilsCrossed, Edit2, Trash2, Leaf, Upload, CheckCircle2, XCircle, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import * as XLSX from "xlsx";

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
    <div className="fixed inset-0 bg-black/60 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-card rounded-t-2xl sm:rounded-2xl border border-border w-full sm:max-w-md shadow-2xl">
        <div className="flex items-center justify-between p-5 border-b border-border">
          <h3 className="font-semibold">{initial?.id ? "Edit Item" : "Add Menu Item"}</h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition"><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
          <div>
            <label className="text-xs font-semibold text-muted-foreground mb-1 block uppercase tracking-wide">Category</label>
            <select className="input-field" value={form.categoryId} onChange={e => setForm({...form, categoryId: e.target.value})}>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-muted-foreground mb-1 block uppercase tracking-wide">Name</label>
            <input className="input-field" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required />
          </div>
          <div>
            <label className="text-xs font-semibold text-muted-foreground mb-1 block uppercase tracking-wide">Description</label>
            <input className="input-field" value={form.description} onChange={e => setForm({...form, description: e.target.value})} />
          </div>
          <div>
            <label className="text-xs font-semibold text-muted-foreground mb-1 block uppercase tracking-wide">Price (₹)</label>
            <input type="number" className="input-field" value={form.price} onChange={e => setForm({...form, price: e.target.value})} min={0} required />
          </div>
          <div className="flex gap-6">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.isVeg} onChange={e => setForm({...form, isVeg: e.target.checked})} className="w-4 h-4 accent-primary" />
              <span className="text-sm">Vegetarian</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.isAvailable} onChange={e => setForm({...form, isAvailable: e.target.checked})} className="w-4 h-4 accent-primary" />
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

interface ImportResult {
  success: number;
  failed: number;
  errors: string[];
}

function ImportModal({ open, onClose, categories, onImport }: {
  open: boolean; onClose: () => void; categories: any[];
  onImport: (rows: any[]) => Promise<ImportResult>;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<any[]>([]);
  const [fileName, setFileName] = useState("");
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [parseError, setParseError] = useState("");

  if (!open) return null;

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setParseError("");
    setResult(null);

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = new Uint8Array(ev.target?.result as ArrayBuffer);
        const wb = XLSX.read(data, { type: "array" });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rows: any[] = XLSX.utils.sheet_to_json(ws, { defval: "" });
        if (rows.length === 0) { setParseError("No data rows found in the sheet."); return; }
        setPreview(rows.slice(0, 5));
      } catch {
        setParseError("Could not read the file. Please use a valid .xlsx or .xls file.");
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleImport = async () => {
    const file = fileRef.current?.files?.[0];
    if (!file) return;
    setImporting(true);
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const data = new Uint8Array(ev.target?.result as ArrayBuffer);
      const wb = XLSX.read(data, { type: "array" });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows: any[] = XLSX.utils.sheet_to_json(ws, { defval: "" });
      const r = await onImport(rows);
      setResult(r);
      setImporting(false);
    };
    reader.readAsArrayBuffer(file);
  };

  const colKeys = preview.length > 0 ? Object.keys(preview[0]) : [];

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-card rounded-t-2xl sm:rounded-2xl border border-border w-full sm:max-w-2xl shadow-2xl">
        <div className="flex items-center justify-between p-5 border-b border-border">
          <div>
            <h3 className="font-semibold">Import Menu from Excel</h3>
            <p className="text-xs text-muted-foreground mt-0.5">Admin only · Adds new items, does not overwrite existing ones</p>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition"><X size={18} /></button>
        </div>

        <div className="p-5 space-y-5 max-h-[80vh] overflow-y-auto">
          {/* Format guide */}
          <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 text-sm">
            <p className="font-semibold text-primary mb-2">Expected Column Headers</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1 text-xs text-muted-foreground font-mono">
              {["Category", "Name", "Description", "Price", "IsVeg (yes/no)", "IsAvailable (yes/no)"].map(c => (
                <span key={c} className="bg-background rounded px-2 py-1 border border-border">{c}</span>
              ))}
            </div>
            <p className="text-xs text-muted-foreground mt-2">Category and Name are required. IsVeg and IsAvailable default to yes if blank.</p>
          </div>

          {/* File picker */}
          <div
            onClick={() => fileRef.current?.click()}
            className="border-2 border-dashed border-border rounded-xl p-8 text-center cursor-pointer hover:border-primary/50 hover:bg-primary/5 transition-colors"
          >
            <Upload size={28} className="mx-auto text-muted-foreground mb-2" />
            {fileName
              ? <p className="font-medium text-foreground">{fileName}</p>
              : <p className="text-muted-foreground text-sm">Click to select .xlsx or .xls file</p>
            }
            <input ref={fileRef} type="file" accept=".xlsx,.xls" className="hidden" onChange={handleFile} />
          </div>

          {parseError && (
            <p className="text-destructive text-sm bg-destructive/10 border border-destructive/20 rounded-lg px-4 py-3">{parseError}</p>
          )}

          {/* Preview table */}
          {preview.length > 0 && !result && (
            <div>
              <p className="text-sm font-semibold text-foreground mb-2">Preview (first {preview.length} rows)</p>
              <div className="overflow-x-auto rounded-lg border border-border">
                <table className="w-full text-xs">
                  <thead className="bg-muted/50">
                    <tr>{colKeys.map(k => <th key={k} className="text-left px-3 py-2 text-muted-foreground font-semibold whitespace-nowrap">{k}</th>)}</tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {preview.map((row, i) => (
                      <tr key={i}>
                        {colKeys.map(k => <td key={k} className="px-3 py-2 text-foreground whitespace-nowrap">{String(row[k])}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Result */}
          {result && (
            <div className="space-y-3">
              <div className="flex gap-4">
                <div className="flex items-center gap-2 bg-green-50 text-green-700 border border-green-200 rounded-xl px-4 py-3 flex-1">
                  <CheckCircle2 size={18} />
                  <div>
                    <p className="font-bold text-lg">{result.success}</p>
                    <p className="text-xs">Imported</p>
                  </div>
                </div>
                {result.failed > 0 && (
                  <div className="flex items-center gap-2 bg-red-50 text-red-700 border border-red-200 rounded-xl px-4 py-3 flex-1">
                    <XCircle size={18} />
                    <div>
                      <p className="font-bold text-lg">{result.failed}</p>
                      <p className="text-xs">Failed</p>
                    </div>
                  </div>
                )}
              </div>
              {result.errors.length > 0 && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-xs text-red-700 space-y-1 max-h-32 overflow-y-auto">
                  {result.errors.map((e, i) => <p key={i}>{e}</p>)}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 p-5 border-t border-border">
          <button onClick={onClose} className="btn-secondary">Close</button>
          {!result && preview.length > 0 && (
            <button onClick={handleImport} disabled={importing} className="btn-primary flex items-center gap-2">
              {importing ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
              {importing ? "Importing..." : "Import All"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function MenuPage() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const { data: categories = [], isLoading: loadingCats } = useListCategories({ query: { queryKey: getListCategoriesQueryKey() } });
  const { data: items = [], isLoading: loadingItems } = useListMenuItems({ query: { queryKey: getListMenuItemsQueryKey({}) } });
  const createMenuItem = useCreateMenuItem();
  const updateMenuItem = useUpdateMenuItem();
  const deleteMenuItem = useDeleteMenuItem();
  const createCategory = useCreateCategory();

  const [selectedCat, setSelectedCat] = useState<number | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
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

  const handleImport = async (rows: any[]): Promise<ImportResult> => {
    let success = 0;
    let failed = 0;
    const errors: string[] = [];
    const catMap: Record<string, number> = {};

    // Build current category map
    for (const c of categories) catMap[c.name.toLowerCase()] = c.id;

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      try {
        const catName = String(row["Category"] ?? row["category"] ?? "").trim();
        const name = String(row["Name"] ?? row["name"] ?? "").trim();
        const description = String(row["Description"] ?? row["description"] ?? "").trim();
        const price = parseFloat(String(row["Price"] ?? row["price"] ?? "0").replace(/[^0-9.]/g, ""));
        const vegRaw = String(row["IsVeg"] ?? row["isveg"] ?? row["Veg"] ?? "yes").toLowerCase();
        const isVeg = !["no", "false", "0", "non-veg", "nonveg"].includes(vegRaw);
        const avRaw = String(row["IsAvailable"] ?? row["isavailable"] ?? row["Available"] ?? "yes").toLowerCase();
        const isAvailable = !["no", "false", "0"].includes(avRaw);

        if (!name) { errors.push(`Row ${i + 2}: Missing name`); failed++; continue; }
        if (!catName) { errors.push(`Row ${i + 2}: Missing category`); failed++; continue; }

        // Find or create category
        let catId = catMap[catName.toLowerCase()];
        if (!catId) {
          const newCat = await createCategory.mutateAsync({ data: { name: catName } });
          catId = newCat.id;
          catMap[catName.toLowerCase()] = catId;
        }

        await createMenuItem.mutateAsync({ data: { categoryId: catId, name, description, price, isVeg, isAvailable } });
        success++;
      } catch (err: any) {
        failed++;
        errors.push(`Row ${i + 2}: ${err?.message ?? "Failed to create item"}`);
      }
    }

    invalidate();
    return { success, failed, errors };
  };

  const filteredItems = selectedCat ? items.filter(i => i.categoryId === selectedCat) : items;

  return (
    <div className="p-4 sm:p-6">
      {/* Header */}
      <div className="flex items-start justify-between mb-5 gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white drop-shadow">Menu</h1>
          <p className="text-white/70 text-sm">{items.length} items · {categories.length} categories</p>
        </div>
        <div className="flex gap-2 flex-shrink-0">
          {isAdmin && (
            <button onClick={() => setImportOpen(true)} className="btn-secondary flex items-center gap-1.5 text-sm">
              <Upload size={15} /> <span className="hidden sm:inline">Import Excel</span><span className="sm:hidden">Import</span>
            </button>
          )}
          <button onClick={() => { setEditing(null); setModalOpen(true); }} className="btn-primary flex items-center gap-1.5 text-sm">
            <Plus size={15} /> <span className="hidden sm:inline">Add Item</span><span className="sm:hidden">Add</span>
          </button>
        </div>
      </div>

      {/* Category filter — horizontal scroll on mobile */}
      <div className="flex gap-2 mb-4 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap">
        <button
          onClick={() => setSelectedCat(null)}
          className={cn("px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors whitespace-nowrap flex-shrink-0",
            !selectedCat ? "bg-primary text-white border-primary" : "bg-card border-border text-muted-foreground"
          )}>
          All ({items.length})
        </button>
        {categories.map(c => (
          <button key={c.id}
            onClick={() => setSelectedCat(selectedCat === c.id ? null : c.id)}
            className={cn("px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors whitespace-nowrap flex-shrink-0",
              selectedCat === c.id ? "bg-primary text-white border-primary" : "bg-card border-border text-muted-foreground"
            )}>
            {c.name} ({items.filter(i => i.categoryId === c.id).length})
          </button>
        ))}
        {isAdmin && (
          <div className="flex gap-1 flex-shrink-0">
            <input
              value={newCatName}
              onChange={e => setNewCatName(e.target.value)}
              placeholder="New category..."
              className="input-field text-sm py-1.5 w-32 sm:w-36"
              onKeyDown={e => e.key === "Enter" && handleAddCategory()}
            />
            <button onClick={handleAddCategory} className="btn-secondary text-sm py-1.5 px-3 whitespace-nowrap">Add</button>
          </div>
        )}
      </div>

      {loadingItems ? (
        <div className="flex justify-center py-20"><Loader2 className="animate-spin text-primary" size={32} /></div>
      ) : (
        /* Scrollable table on mobile */
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px]">
              <thead className="bg-muted/50 border-b border-border">
                <tr>
                  {["Item", "Category", "Price", "Type", "Status", ""].map(h => (
                    <th key={h} className="text-xs font-semibold text-muted-foreground text-left px-4 py-3 whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredItems.map(item => (
                  <tr key={item.id} className="hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-3">
                      <p className="font-medium text-foreground whitespace-nowrap">{item.name}</p>
                      {item.description && <p className="text-xs text-muted-foreground mt-0.5 max-w-[200px] truncate">{item.description}</p>}
                    </td>
                    <td className="px-4 py-3 text-sm text-muted-foreground whitespace-nowrap">
                      {categories.find(c => c.id === item.categoryId)?.name ?? "—"}
                    </td>
                    <td className="px-4 py-3 font-semibold text-primary whitespace-nowrap">₹{Number(item.price).toFixed(0)}</td>
                    <td className="px-4 py-3">
                      <span className={cn("flex items-center gap-1 text-xs font-semibold w-fit px-2 py-1 rounded-full whitespace-nowrap", item.isVeg ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700")}>
                        {item.isVeg ? <Leaf size={10} /> : null}
                        {item.isVeg ? "Veg" : "Non-veg"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn("text-xs font-semibold px-2 py-1 rounded-full whitespace-nowrap", item.isAvailable ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-500")}>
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
        </div>
      )}

      <MenuItemModal open={modalOpen} onClose={() => setModalOpen(false)} categories={categories} initial={editing} onSave={handleSave} />
      {isAdmin && <ImportModal open={importOpen} onClose={() => setImportOpen(false)} categories={categories} onImport={handleImport} />}
    </div>
  );
}
