"use client";

import { useEffect, useState } from "react";
import { Trash2, ShieldCheck } from "lucide-react";
import { DEFAULT_ACCESS, SECTIONS, type RoleAccess, type Section, type TeamMember, type TeamRole } from "@/lib/types";

const SECTION_LABEL: Record<Section, string> = {
  orders: "Live orders (accept, print slips, pause orders)",
  counter: "Counter order",
  menu: "Menu and prices",
  hours: "Hours and delivery",
  content: "Website text",
  promos: "Promo codes",
  reports: "Reports (sales)",
  customers: "Customers (names, phones, emails)",
  feedback: "Feedback",
  tables: "Table QR codes",
};

/** Owner picks which dashboard pages staff and the kitchen login can open. */
function AccessTable({ access, busy, onChange }: { access: RoleAccess; busy: boolean; onChange: (a: RoleAccess) => void }) {
  const toggle = (role: keyof RoleAccess, s: Section) => {
    const has = access[role].includes(s);
    onChange({ ...access, [role]: has ? access[role].filter((x) => x !== s) : SECTIONS.filter((x) => x === s || access[role].includes(x)) });
  };
  return (
    <div className="mt-6 overflow-x-auto rounded-2xl bg-white">
      <table className="w-full text-sm">
        <caption className="p-5 pb-2 text-left">
          <span className="block font-bold">What each role can open</span>
          <span className="block text-muted">Tick a box to give that page. Owners always have everything, and only owners can open this Team page.</span>
        </caption>
        <thead>
          <tr className="border-b border-line text-left">
            <th className="p-3 pl-5 font-semibold">Page</th>
            <th className="p-3 text-center font-semibold">Kitchen</th>
            <th className="p-3 text-center font-semibold">Staff</th>
            <th className="p-3 pr-5 text-center font-semibold">Owner</th>
          </tr>
        </thead>
        <tbody>
          {SECTIONS.map((s) => (
            <tr key={s} className="border-b border-line last:border-0">
              <td className="p-3 pl-5">{SECTION_LABEL[s]}</td>
              {(["kitchen", "staff"] as const).map((role) => (
                <td key={role} className="p-3 text-center">
                  <input
                    type="checkbox"
                    className="h-5 w-5 accent-ember"
                    aria-label={`${role === "kitchen" ? "Kitchen" : "Staff"}: ${SECTION_LABEL[s]}`}
                    checked={access[role].includes(s)}
                    disabled={busy}
                    onChange={() => toggle(role, s)}
                  />
                </td>
              ))}
              <td className="p-3 pr-5 text-center">
                <input type="checkbox" className="h-5 w-5" checked disabled aria-label={`Owner: ${SECTION_LABEL[s]}`} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function TeamPage() {
  const [team, setTeam] = useState<TeamMember[] | null>(null);
  const [envOwners, setEnvOwners] = useState<string[]>([]);
  const [access, setAccess] = useState<RoleAccess>(DEFAULT_ACCESS);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<TeamRole>("kitchen");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/admin/team", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        setTeam(d.team ?? []);
        setEnvOwners(d.envOwners ?? []);
        if (d.access) setAccess(d.access);
      })
      .catch(() => setTeam([]));
  }, []);

  const save = async (next: TeamMember[], done: string) => {
    setBusy(true);
    setMsg(null);
    try {
      const r = await fetch("/api/admin/team", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ team: next }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Could not save.");
      setTeam(d.team);
      setMsg({ ok: true, text: done });
      return true;
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
      return false;
    } finally {
      setBusy(false);
    }
  };

  const saveAccess = async (next: RoleAccess) => {
    const before = access;
    setAccess(next);
    setBusy(true);
    setMsg(null);
    try {
      const r = await fetch("/api/admin/team", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ access: next }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Could not save.");
      setAccess(d.access);
      setMsg({ ok: true, text: "Access saved. It counts within a minute." });
    } catch (e) {
      setAccess(before);
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = email.trim().toLowerCase();
    if (!team || !clean) return;
    if (envOwners.includes(clean) || team.some((m) => m.email === clean)) {
      setMsg({ ok: false, text: `${clean} is already on the team.` });
      return;
    }
    const ok = await save([...team, { email: clean, role, name: name.trim() || undefined }], `${clean} added as ${role}.`);
    if (ok) {
      setEmail("");
      setName("");
    }
  };

  return (
    <div className="max-w-3xl">
      <h1 className="font-display text-4xl font-semibold">Team</h1>
      <p className="mt-1 text-muted">Choose who can open the dashboard. They sign in with this email (Google or email code).</p>

      <AccessTable access={access} busy={busy} onChange={saveAccess} />

      <h2 className="mt-10 font-display text-2xl font-semibold">People</h2>
      <form onSubmit={add} className="mt-6 grid gap-3 rounded-2xl bg-white p-5 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-end">
        <div>
          <label className="label" htmlFor="t-email">Email</label>
          <input id="t-email" type="email" required className="field" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@gmail.com" />
        </div>
        <div>
          <label className="label" htmlFor="t-name">Name (optional)</label>
          <input id="t-name" className="field" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="Kitchen tablet" />
        </div>
        <div>
          <label className="label" htmlFor="t-role">Role</label>
          <select id="t-role" className="field" value={role} onChange={(e) => setRole(e.target.value as TeamRole)}>
            <option value="kitchen">Kitchen</option>
            <option value="staff">Staff</option>
            <option value="owner">Owner</option>
          </select>
        </div>
        <button className="btn btn-primary" disabled={busy || !team}>Add</button>
      </form>

      {msg && <p role="status" className={`mt-3 rounded-xl p-3 text-sm ${msg.ok ? "bg-leaf/10 text-leaf" : "bg-red-50 text-red-700"}`}>{msg.text}</p>}

      <ul className="mt-6 divide-y divide-line rounded-2xl bg-white">
        {envOwners.map((e) => (
          <li key={e} className="flex items-center gap-3 p-4 text-sm">
            <ShieldCheck className="h-4 w-4 text-leaf" />
            <span className="flex-1 font-semibold">{e}</span>
            <span className="rounded-full bg-ink/5 px-2.5 py-1 text-xs font-bold">Owner · set in Vercel</span>
          </li>
        ))}
        {team === null && <li className="p-4 text-sm text-muted">Loading…</li>}
        {team?.map((m) => (
          <li key={m.email} className="flex flex-wrap items-center gap-3 p-4 text-sm">
            <span className="min-w-0 flex-1">
              <span className="font-semibold">{m.email}</span>
              {m.name && <span className="text-muted"> · {m.name}</span>}
            </span>
            <select
              aria-label={`Role for ${m.email}`}
              className="field w-auto py-1.5"
              value={m.role}
              disabled={busy}
              onChange={(e) => save(team.map((x) => (x.email === m.email ? { ...x, role: e.target.value as TeamRole } : x)), `${m.email} is now ${e.target.value}.`)}
            >
              <option value="kitchen">Kitchen</option>
              <option value="staff">Staff</option>
              <option value="owner">Owner</option>
            </select>
            <button
              aria-label={`Remove ${m.email}`}
              disabled={busy}
              onClick={() => confirm(`Remove ${m.email} from the dashboard?`) && save(team.filter((x) => x.email !== m.email), `${m.email} removed.`)}
              className="grid h-9 w-9 place-items-center rounded-full hover:bg-red-50 hover:text-red-700"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-muted">Changes count within a minute. Someone removed here loses access the next time the dashboard checks.</p>
    </div>
  );
}
