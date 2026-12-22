"use client";

import { useState } from "react";
import { Plus, Pencil, Search, Trash2, X } from "lucide-react";
import { uploadPhoto, useStore } from "@/lib/store";
import { cx, money } from "@/lib/utils";
import { ALLERGENS, DIETARY, type MenuItem, type OptionGroup } from "@/lib/types";
import Photo from "@/components/site/Photo";

const blank = (categoryId: string): MenuItem => ({
  id: "",
  categoryId,
  name: "",
  description: "",
  price: 0,
  vatRate: 10,
  allergens: [],
  dietary: [],
  image: "",
  options: [],
  available: true,
  featured: false,
});

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || Math.random().toString(36).slice(2, 7);

function OptionsEditor({ value, onChange }: { value: OptionGroup[]; onChange: (v: OptionGroup[]) => void }) {
  const upd = (i: number, g: Partial<OptionGroup>) => onChange(value.map((x, j) => (j === i ? { ...x, ...g } : x)));
  return (
    <div className="space-y-4">
      {value.map((g, i) => (
        <div key={g.id} className="rounded-2xl border border-line p-4">
          <div className="flex gap-2">
            <input aria-label="Group name" className="field !min-h-10" value={g.label} onChange={(e) => upd(i, { label: e.target.value })} />
            <button type="button" aria-label="Remove group" onClick={() => onChange(value.filter((_, j) => j !== i))} className="grid h-10 w-10 shrink-0 place-items-center rounded-full hover:bg-ink/5">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-2 flex gap-4 text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" checked={g.required} onChange={(e) => upd(i, { required: e.target.checked })} /> Required</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={g.multi} onChange={(e) => upd(i, { multi: e.target.checked })} /> Pick several</label>
          </div>
          {g.choices.map((c, k) => (
            <div key={c.id} className="mt-2 flex gap-2">
              <input aria-label="Choice" className="field !min-h-10" value={c.label} onChange={(e) => upd(i, { choices: g.choices.map((x, m) => (m === k ? { ...x, label: e.target.value } : x)) })} />
              <input aria-label="Extra price in euros" type="number" step="0.05" min="0" className="field !min-h-10 !w-28" value={c.price ? c.price / 100 : ""} placeholder="0" onChange={(e) => upd(i, { choices: g.choices.map((x, m) => (m === k ? { ...x, price: Math.round(Number(e.target.value) * 100) } : x)) })} />
              <button type="button" aria-label="Remove choice" onClick={() => upd(i, { choices: g.choices.filter((_, m) => m !== k) })} className="grid h-10 w-10 shrink-0 place-items-center rounded-full hover:bg-ink/5"><X className="h-4 w-4" /></button>
            </div>
          ))}
          <button type="button" onClick={() => upd(i, { choices: [...g.choices, { id: Math.random().toString(36).slice(2, 7), label: "New choice", price: 0 }] })} className="mt-2 text-sm font-bold text-ember">+ Add choice</button>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...value, { id: Math.random().toString(36).slice(2, 7), label: "Extras", required: false, multi: true, choices: [] }])} className="btn btn-ghost btn-sm">
        <Plus className="h-4 w-4" /> Add option group
      </button>
    </div>
  );
}

function Editor({ item, onClose }: { item: MenuItem; onClose: () => void }) {
  const categories = useStore((s) => s.categories);
  const upsert = useStore((s) => s.upsertItem);
  const menu = useStore((s) => s.menu);
  const [d, setD] = useState<MenuItem>(item);
  const [err, setErr] = useState("");
  const [uploading, setUploading] = useState(false);
  const set = (p: Partial<MenuItem>) => setD((x) => ({ ...x, ...p }));
  const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!d.name.trim()) return setErr("Give the dish a name.");
    if (d.price <= 0) return setErr("Set a price above 0 €.");
    if (uploading) return setErr("Wait for the photo to finish uploading.");
    let id = d.id || slug(d.name);
    if (!d.id && menu.some((m) => m.id === id)) id += "-" + Math.random().toString(36).slice(2, 5);
    upsert({ ...d, id, name: d.name.trim() });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50" onClick={onClose}>
      <form onSubmit={save} onClick={(e) => e.stopPropagation()} className="absolute inset-y-0 right-0 flex w-full max-w-3xl flex-col bg-paper" role="dialog" aria-modal="true" aria-label="Edit dish">
        <div className="flex items-center justify-between border-b border-line p-5">
          <h2 className="font-display text-2xl font-semibold">{item.id ? `Edit ${item.name}` : "Add a dish"}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="grid h-11 w-11 place-items-center rounded-full hover:bg-ink/5"><X /></button>
        </div>
        <div className="flex-1 overflow-y-auto">
          <div className="grid gap-6 p-5 md:grid-cols-[1fr_260px]">
            <div className="space-y-4">
              <div>
                <label className="label" htmlFor="name">Dish name</label>
                <input id="name" className="field" value={d.name} onChange={(e) => set({ name: e.target.value })} />
              </div>
              <div>
                <label className="label" htmlFor="desc">Description</label>
                <textarea id="desc" rows={3} className="field" value={d.description} onChange={(e) => set({ description: e.target.value })} />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="label" htmlFor="price">Price (€, TTC)</label>
                  <input id="price" type="number" step="0.05" min="0" className="field" value={d.price ? d.price / 100 : ""} placeholder="0" onChange={(e) => set({ price: Math.round(Number(e.target.value) * 100) })} />
                </div>
                <div>
                  <label className="label" htmlFor="vat">TVA</label>
                  <select id="vat" className="field" value={d.vatRate} onChange={(e) => set({ vatRate: Number(e.target.value) })}>
                    <option value={10}>10 % (plats, boissons à consommer de suite)</option>
                    <option value={5.5}>5,5 % (boissons fermées, à emporter)</option>
                    <option value={20}>20 % (alcool)</option>
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="kcal">Calories</label>
                  <input id="kcal" type="number" min="0" className="field" value={d.calories ?? ""} onChange={(e) => set({ calories: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
              </div>
              <div>
                <label className="label" htmlFor="cat">Category</label>
                <select id="cat" className="field" value={d.categoryId} onChange={(e) => set({ categoryId: e.target.value })}>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
            </div>
            <div>
              <p className="label">Photo</p>
              <div className="relative aspect-square overflow-hidden rounded-2xl bg-paper">
                {d.image && <Photo src={d.image} alt={d.name || "Dish photo"} sizes="260px" />}
              </div>
              <label className={cx("btn btn-ghost btn-sm mt-3 w-full cursor-pointer", uploading && "pointer-events-none opacity-60")}>
                {uploading ? "Uploading…" : "Upload photo"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  className="sr-only"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (!f) return;
                    setUploading(true);
                    setErr("");
                    try {
                      set({ image: await uploadPhoto(f) });
                    } catch (x) {
                      setErr((x as Error).message);
                    } finally {
                      setUploading(false);
                    }
                  }}
                />
              </label>
              <label className="label mt-3" htmlFor="img">Or paste a photo link</label>
              <input id="img" className="field" placeholder="https://…/dish.jpg" value={d.image.startsWith("data:") || d.image.startsWith("/") ? "" : d.image} onChange={(e) => set({ image: e.target.value.trim() })} />
            </div>
          </div>

          <div className="space-y-6 p-5 pt-0">
            <fieldset>
              <legend className="label">Allergens it contains</legend>
              <div className="flex flex-wrap gap-2">
                {ALLERGENS.map((a) => (
                  <button type="button" key={a} aria-pressed={d.allergens.includes(a)} onClick={() => set({ allergens: toggle(d.allergens, a) })}
                    className={cx("min-h-10 rounded-full border px-3 text-sm", d.allergens.includes(a) ? "border-ember bg-ember text-white" : "border-line bg-white")}>
                    {a}
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="label">Dietary tags</legend>
              <div className="flex flex-wrap gap-2">
                {DIETARY.map((t) => (
                  <button type="button" key={t} aria-pressed={d.dietary.includes(t)} onClick={() => set({ dietary: toggle(d.dietary, t) })}
                    className={cx("min-h-10 rounded-full border px-3 text-sm", d.dietary.includes(t) ? "border-leaf bg-leaf text-white" : "border-line bg-white")}>
                    {t}
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="flex flex-wrap gap-6 text-sm font-semibold">
              <label className="flex items-center gap-2"><input type="checkbox" className="h-5 w-5" checked={d.available} onChange={(e) => set({ available: e.target.checked })} /> On sale today</label>
              <label className="flex items-center gap-2"><input type="checkbox" className="h-5 w-5" checked={d.featured} onChange={(e) => set({ featured: e.target.checked })} /> Show on home page</label>
              <label className="flex items-center gap-2"><input type="checkbox" className="h-5 w-5" checked={!!d.ageRestricted} onChange={(e) => set({ ageRestricted: e.target.checked })} /> Alcohol (18+, ID on delivery)</label>
            </div>
            <fieldset>
              <legend className="label">Sizes and extras</legend>
              <OptionsEditor value={d.options} onChange={(options) => set({ options })} />
            </fieldset>
          </div>
        </div>
        <div className="flex items-center justify-end gap-3 border-t border-line p-5">
          {err && <p className="mr-auto text-sm font-semibold text-ember-dark" role="alert">{err}</p>}
          <button type="button" onClick={onClose} className="btn btn-ghost">Cancel</button>
          <button className="btn btn-primary">Save dish</button>
        </div>
      </form>
    </div>
  );
}

export default function MenuAdmin() {
  const { categories, menu, toggleAvailable, deleteItem, upsertCategory, deleteCategory } = useStore();
  const [editing, setEditing] = useState<MenuItem | null>(null);
  const [newCat, setNewCat] = useState("");
  const [q, setQ] = useState("");
  const [soldOutOnly, setSoldOutOnly] = useState(false);
  const cats = [...categories].sort((a, b) => a.sort - b.sort);
  const norm = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const words = norm(q).split(/\s+/).filter(Boolean);
  const filtering = words.length > 0 || soldOutOnly;
  const shown = (m: MenuItem) => (!soldOutOnly || !m.available) && words.every((w) => norm(`${m.name} ${m.description}`).includes(w));
  const soldOut = menu.filter((m) => !m.available).length;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-semibold">Menu</h1>
          <p className="mt-1 text-muted">Changes go live on the website as soon as you save.</p>
        </div>
        <button onClick={() => setEditing(blank(cats[0]?.id ?? ""))} className="btn btn-primary"><Plus className="h-4 w-4" /> Add a dish</button>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <label className="relative flex min-w-64 flex-1 items-center sm:max-w-sm">
          <span className="sr-only">Find a dish</span>
          <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-muted" />
          <input type="search" className="field !pl-10" placeholder="Find a dish, e.g. kebab" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <button
          onClick={() => setSoldOutOnly((v) => !v)}
          aria-pressed={soldOutOnly}
          className={cx("min-h-11 rounded-full border px-4 text-sm font-semibold", soldOutOnly ? "border-ember bg-ember text-white" : "border-line bg-white")}
        >
          Sold out ({soldOut})
        </button>
      </div>
      {filtering && !menu.some(shown) && <p className="mt-8 text-muted">No dish matches. Clear the search to see the whole menu.</p>}

      {cats.map((c) => {
        const all = menu.filter((m) => m.categoryId === c.id);
        const items = all.filter(shown);
        if (filtering && items.length === 0) return null;
        return (
          <section key={c.id} className="mt-8">
            <div className="mb-3 flex items-center gap-3">
              <h2 className="text-lg font-bold">{c.name}</h2>
              <span className="text-sm text-muted">{filtering ? `${items.length} of ${all.length}` : all.length} dishes</span>
              {all.length === 0 && (
                <button onClick={() => deleteCategory(c.id)} className="ml-auto text-sm font-semibold text-ember-dark">Remove category</button>
              )}
            </div>
            <div className="overflow-x-auto rounded-2xl bg-white">
              <table className="w-full min-w-[640px] text-sm">
                <thead className="text-left text-xs uppercase tracking-wide text-muted">
                  <tr><th className="p-3">Dish</th><th className="p-3">Price</th><th className="p-3">Allergens</th><th className="p-3">On sale</th><th className="p-3"><span className="sr-only">Actions</span></th></tr>
                </thead>
                <tbody>
                  {items.map((m) => (
                    <tr key={m.id} className="border-t border-line">
                      <td className="p-3">
                        <div className="flex items-center gap-3">
                          <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-paper"><Photo src={m.image} alt="" category={m.categoryId} sizes="48px" /></span>
                          <div>
                            <p className="font-bold">{m.name}</p>
                            <p className="text-xs text-muted">{m.featured ? "On home page" : "\u00a0"}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-3 font-semibold tabular-nums">{money(m.price)}</td>
                      <td className="max-w-[240px] p-3 text-xs text-muted">{m.allergens.join(", ") || "None"}</td>
                      <td className="p-3">
                        <button role="switch" aria-checked={m.available} aria-label={`${m.name} on sale`} onClick={() => toggleAvailable(m.id)}
                          className={cx("relative h-7 w-12 rounded-full transition", m.available ? "bg-leaf" : "bg-line")}>
                          <span className={cx("absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all", m.available ? "left-6" : "left-1")} />
                        </button>
                      </td>
                      <td className="p-3">
                        <div className="flex justify-end gap-1">
                          <button aria-label={`Edit ${m.name}`} onClick={() => setEditing(m)} className="grid h-10 w-10 place-items-center rounded-full hover:bg-ink/5"><Pencil className="h-4 w-4" /></button>
                          <button aria-label={`Delete ${m.name}`} onClick={() => confirm(`Delete ${m.name}?`) && deleteItem(m.id)} className="grid h-10 w-10 place-items-center rounded-full hover:bg-ink/5"><Trash2 className="h-4 w-4" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}

      <form
        className="mt-10 flex max-w-md gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!newCat.trim()) return;
          upsertCategory({ id: slug(newCat), name: newCat.trim(), sort: cats.length + 1 });
          setNewCat("");
        }}
      >
        <label htmlFor="newcat" className="sr-only">New category name</label>
        <input id="newcat" className="field" placeholder="New category, e.g. Kids" value={newCat} onChange={(e) => setNewCat(e.target.value)} />
        <button className="btn btn-ghost">Add category</button>
      </form>

      {editing && <Editor item={editing} onClose={() => setEditing(null)} />}
    </>
  );
}
