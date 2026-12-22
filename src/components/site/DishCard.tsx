"use client";

import { Plus } from "lucide-react";
import { money } from "@/lib/utils";
import type { MenuItem } from "@/lib/types";
import { Badges, useDialog } from "./ItemDialog";
import Photo from "./Photo";

export default function DishCard({ item }: { item: MenuItem }) {
  const open = useDialog((s) => s.open);
  return (
    <button
      onClick={() => open(item.id)}
      className={`card-lift group flex h-full flex-col overflow-hidden rounded-[22px] border border-line bg-white text-left ${item.available ? "" : "opacity-60"}`}
      aria-label={`${item.name}, ${money(item.price)}${item.available ? "" : ", épuisé"}`}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-paper">
        <Photo src={item.image} alt={item.name} category={item.categoryId} sizes="(min-width: 1280px) 25vw, (min-width: 640px) 50vw, 100vw" className="zoom-img" />
        {!item.available && <span className="absolute left-4 top-4 rounded-full bg-ink px-3 py-1 text-xs font-bold text-white">Épuisé aujourd’hui</span>}
        <span className="absolute bottom-3 right-3 rounded-full bg-white px-3 py-1.5 text-sm font-bold text-ink shadow">{item.options.some((g) => g.choices.some((c) => c.price > 0)) ? "dès " : ""}{money(item.price)}</span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <Badges item={item} />
        <h3 className="font-display mt-2 text-[28px]">{item.name}</h3>
        <p className="mt-1 line-clamp-2 text-[14px] leading-relaxed text-muted">{item.description}</p>
        <span className="btn btn-primary btn-sm mt-auto self-start !mt-4">
          <Plus className="h-4 w-4" /> Ajouter
        </span>
      </div>
    </button>
  );
}
