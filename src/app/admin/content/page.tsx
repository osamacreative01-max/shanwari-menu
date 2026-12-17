"use client";

import { useStore } from "@/lib/store";
import type { Settings } from "@/lib/types";

const FIELDS: { key: keyof Settings; label: string; long?: boolean }[] = [
  { key: "name", label: "Restaurant name" },
  { key: "tagline", label: "Tagline" },
  { key: "area", label: "Area shown on the site" },
  { key: "address", label: "Address (shown in the footer and for collection)" },
  { key: "phone", label: "Phone number" },
  { key: "email", label: "Contact email" },
  { key: "legalName", label: "Company legal name (raison sociale), printed on receipts" },
  { key: "siret", label: "SIRET number, printed on receipts" },
  { key: "vatNumber", label: "VAT number (TVA intracommunautaire), printed on receipts" },
  { key: "banner", label: "Top banner (leave empty to hide)" },
  { key: "heroTitle", label: "Home page headline", long: true },
  { key: "heroText", label: "Home page intro", long: true },
];

export default function ContentAdmin() {
  const s = useStore((st) => st.settings);
  const update = useStore((st) => st.updateSettings);
  return (
    <div className="max-w-2xl">
      <h1 className="font-display text-4xl font-semibold">Website text</h1>
      <p className="mt-1 text-muted">Edit the words on the site. Changes appear as you type.</p>
      <div className="mt-8 space-y-5">
        {FIELDS.map((f) => (
          <div key={f.key}>
            <label className="label" htmlFor={f.key}>{f.label}</label>
            {f.long ? (
              <textarea id={f.key} rows={3} className="field" value={(s[f.key] as string | undefined) ?? ""} onChange={(e) => update({ [f.key]: e.target.value })} />
            ) : (
              <input id={f.key} className="field" value={(s[f.key] as string | undefined) ?? ""} onChange={(e) => update({ [f.key]: e.target.value })} />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
