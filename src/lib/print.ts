"use client";

import QRCode from "qrcode";
import type { Order, Settings } from "@/lib/types";
import { money } from "@/lib/utils";

/**
 * Prints an order slip through a hidden iframe, sized for 80 mm thermal printers
 * (also fine on A4). "kitchen" has no prices and big text; "receipt" is the
 * customer's ticket with prices and VAT.
 *
 * Tip: start Chrome on the kitchen PC with --kiosk-printing to print straight to
 * the default printer without the print dialog.
 */
export type SlipKind = "kitchen" | "receipt";

const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function orderMode(o: Order) {
  if (o.type === "delivery") return "LIVRAISON";
  if (o.dineIn) return o.table ? `SUR PLACE · TABLE ${o.table}` : "SUR PLACE";
  return "À EMPORTER";
}

const time = (t: number) => new Date(t).toLocaleTimeString("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit" });
const seconds = (t: number) => new Date(t).toLocaleTimeString("fr-FR", { timeZone: "Europe/Paris" });
const date = (t: number) => new Date(t).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" });

/** VAT by rate (10 %, 5,5 %, 20 %…), after discounts, as French receipts show it. Delivery is charged at 10 %. */
function vatByRate(o: Order) {
  const ratio = o.subtotal ? o.discount / o.subtotal : 0;
  const rates = new Map<number, number>();
  for (const l of o.lines) rates.set(l.vatRate, (rates.get(l.vatRate) ?? 0) + l.unitPrice * l.qty * (1 - ratio));
  if (o.deliveryFee) rates.set(10, (rates.get(10) ?? 0) + o.deliveryFee);
  return [...rates.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([rate, ttc]) => {
      const tva = Math.round((ttc * rate) / (100 + rate));
      return { rate, ttc: Math.round(ttc), ht: Math.round(ttc) - tva, tva };
    });
}

const pct = (r: number) => `${String(r).replace(".", ",")} %`;

function kitchenHtml(o: Order) {
  const lines = o.lines
    .map(
      (l) => `<div class="line"><div class="big"><b>${l.qty}×</b> ${esc(l.name)}</div>
      ${l.choices.length ? `<div class="sub">${l.choices.map((c) => esc(c.label)).join(", ")}</div>` : ""}
      ${l.note ? `<div class="sub note">» ${esc(l.note)}</div>` : ""}</div>`,
    )
    .join("");
  return `
    <div class="center"><div class="label">CUISINE</div><div class="num">#${o.number}</div>
    <div class="mode">${esc(orderMode(o))}</div>
    <div>${date(o.createdAt)} ${time(o.createdAt)} · ${o.slot === "ASAP" ? "DÈS QUE POSSIBLE" : `POUR ${esc(o.slot)}`}</div></div>
    <hr>${lines}<hr>
    ${o.allergyNote ? `<div class="allergy">⚠ ALLERGIE : ${esc(o.allergyNote)}</div>` : ""}
    <div>${esc(o.customer.name)}${o.customer.phone ? ` · ${esc(o.customer.phone)}` : ""}</div>
    ${o.customer.address ? `<div>${esc(o.customer.address)} ${esc(o.customer.postcode)}</div>` : ""}
    <div class="center small">${o.lines.reduce((t, l) => t + l.qty, 0)} article(s)</div>
    <div class="center small">Réf. ${esc(o.id)} · imprimé à ${seconds(Date.now())}</div>`;
}

function receiptHtml(o: Order, s: Settings, copy: number, qr: string, verifyUrl: string) {
  const row = (a: string, b: string, cls = "") => `<div class="row ${cls}"><span>${a}</span><span>${b}</span></div>`;
  const lines = o.lines
    .map(
      (l) =>
        row(`${l.qty}× ${esc(l.name)}`, money(l.unitPrice * l.qty)) +
        (l.choices.length ? `<div class="sub">${l.choices.map((c) => esc(c.label)).join(", ")}</div>` : ""),
    )
    .join("");
  const paid = o.source === "counter" ? (o.paid ? `Payé · ${o.payment === "card" ? "carte" : "espèces"}` : `À payer · ${o.payment === "card" ? "carte" : "espèces"}`) : o.payment === "card" ? "Payé en ligne" : "Paiement à la remise";
  return `
    ${copy > 1 ? `<div class="dup">DUPLICATA n° ${copy}</div>` : ""}
    <div class="center"><div class="title">${esc(s.name)}</div>
    ${s.legalName ? `<div class="small">${esc(s.legalName)}</div>` : ""}
    <div class="small">${esc(s.address)}</div><div class="small">Tél. ${esc(s.phone)}</div>
    ${s.siret ? `<div class="small">SIRET ${esc(s.siret)}</div>` : ""}
    ${s.vatNumber ? `<div class="small">TVA ${esc(s.vatNumber)}</div>` : ""}</div><hr>
    <div class="center"><div class="small">TICKET N°</div><div class="num">#${o.number}</div><div class="mode">${esc(orderMode(o))}</div>
    <div>Commande du ${date(o.createdAt)} à ${seconds(o.createdAt)}</div>
    <div class="small">Réf. ${esc(o.id)}</div></div><hr>
    ${lines}<hr>
    ${row("Sous-total", money(o.subtotal))}
    ${o.discount ? row(o.promo ? `Remise (${esc(o.promo)})` : "Remise", "−" + money(o.discount)) : ""}
    ${o.deliveryFee ? row("Livraison", money(o.deliveryFee)) : ""}
    ${o.tip ? row("Pourboire", money(o.tip)) : ""}
    ${row("TOTAL TTC", money(o.total), "total")}
    <hr>
    <table class="vat"><tr><th>TVA</th><th>HT</th><th>TVA</th><th>TTC</th></tr>
    ${vatByRate(o).map((v) => `<tr><td>${pct(v.rate)}</td><td>${money(v.ht)}</td><td>${money(v.tva)}</td><td>${money(v.ttc)}</td></tr>`).join("")}</table>
    <hr><div class="center">${esc(paid)}</div>
    <hr><div class="center">
      <div class="small">Code de vérification</div>
      <div class="code">${esc(o.receiptCode ?? "—")}</div>
      ${qr ? `<div class="qr">${qr}</div>` : ""}
      <div class="small">Vérifiez ce ticket sur ${esc(verifyUrl.replace(/^https?:\/\//, "").split("?")[0])}</div>
    </div><hr>
    <div class="center small">Imprimé le ${date(Date.now())} à ${seconds(Date.now())}${copy > 1 ? ` · duplicata n° ${copy}` : ""}</div>
    <div class="center small" style="margin-top:3mm">Merci et à bientôt !</div>`;
}

const CSS = `
  @page { size: 80mm auto; margin: 3mm; }
  * { box-sizing: border-box; }
  body { margin: 0; width: 74mm; font: 13px/1.35 "Courier New", ui-monospace, monospace; color: #000; }
  .center { text-align: center; }
  .title { font-size: 18px; font-weight: 700; }
  .label { font-size: 12px; letter-spacing: 3px; }
  .num { font-size: 34px; font-weight: 700; line-height: 1.1; }
  .mode { font-size: 17px; font-weight: 700; border: 2px solid #000; display: inline-block; padding: 1px 8px; margin: 3px 0; }
  .big { font-size: 17px; }
  .line { margin: 2mm 0; }
  .sub { padding-left: 6mm; font-size: 13px; }
  .note { font-weight: 700; }
  .allergy { border: 2px solid #000; padding: 2mm; font-weight: 700; font-size: 15px; margin-bottom: 2mm; }
  .row { display: flex; justify-content: space-between; gap: 3mm; }
  .total { font-size: 17px; font-weight: 700; margin-top: 1mm; }
  .small { font-size: 11px; }
  hr { border: 0; border-top: 1px dashed #000; margin: 2mm 0; }
  .dup { border: 2px solid #000; text-align: center; font-weight: 700; font-size: 16px; padding: 1mm; margin-bottom: 2mm; letter-spacing: 2px; }
  .code { font-size: 20px; font-weight: 700; letter-spacing: 2px; }
  .qr svg { width: 28mm; height: 28mm; margin: 1mm auto; display: block; }
  table.vat { width: 100%; border-collapse: collapse; font-size: 11px; }
  table.vat th, table.vat td { text-align: right; padding: 0 1mm; }
  table.vat th:first-child, table.vat td:first-child { text-align: left; }
`;

/**
 * Receipts are counted on the server, so a second print says DUPLICATA, and
 * carry a QR code to the public check page.
 */
export async function printSlip(o: Order, kind: SlipKind, settings: Settings) {
  let body: string;
  if (kind === "kitchen") body = kitchenHtml(o);
  else {
    let copy = (o.receiptPrints ?? 0) + 1;
    try {
      const r = await fetch(`/api/admin/orders/${o.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ printed: "receipt" }) });
      if (r.ok) copy = (await r.json()).receiptPrints || copy;
    } catch {}
    const verifyUrl = `${window.location.origin}/verifier?${new URLSearchParams({ id: o.id, code: o.receiptCode ?? "" })}`;
    const qr = o.receiptCode ? await QRCode.toString(verifyUrl, { type: "svg", margin: 0, errorCorrectionLevel: "M" }).catch(() => "") : "";
    body = receiptHtml(o, settings, copy, qr, verifyUrl);
  }
  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden";
  document.body.appendChild(frame);
  const doc = frame.contentDocument!;
  doc.open();
  doc.write(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>#${o.number}</title><style>${CSS}</style></head><body>${body}</body></html>`);
  doc.close();
  const go = () => {
    frame.contentWindow?.focus();
    frame.contentWindow?.print();
    setTimeout(() => frame.remove(), 60_000);
  };
  // Give the iframe a moment to lay out before printing.
  setTimeout(go, 150);
}
