"use client";

import { useEffect, useState } from "react";
import { Trash2, ShieldCheck } from "lucide-react";
import type { TeamMember, TeamRole } from "@/lib/types";

const ROLE_HELP: Record<TeamRole, string> = {
  kitchen: "Live orders only: accept, print kitchen slips, mark ready. For the kitchen tablet",
  staff: "Live orders, counter orders, printing slips, pausing orders",
  owner: "Everything: menu, prices, settings, promo codes, reports, customers, feedback and this team",
};

export default function TeamPage() {
  const [team, setTeam] = useState<TeamMember[] | null>(null);
  const [envOwners, setEnvOwners] = useState<string[]>([]);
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

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {(["kitchen", "staff", "owner"] as const).map((r) => (
          <div key={r} className="rounded-2xl bg-white p-4 text-sm">
            <p className="font-bold capitalize">{r}</p>
            <p className="mt-1 text-muted">{ROLE_HELP[r]}</p>
          </div>
        ))}
      </div>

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
