import Image from "next/image";
import { createElement } from "react";
import { CakeSlice, CupSoda, Drumstick, GlassWater, Hamburger, IceCreamCone, Milk, Pizza, Salad, Sandwich, Soup, UtensilsCrossed, Zap, type LucideIcon } from "lucide-react";

/** Icon for a dish that has no photo yet: from its name first, then its category. */
function iconFor(name: string, category = ""): LucideIcon {
  const n = name.toLowerCase();
  if (/glace|häagen|haagen|ice/.test(n)) return IceCreamCone;
  if (/milkshake|shake/.test(n)) return Milk;
  if (/red bull|energy/.test(n)) return Zap;
  if (/bouteille|eau|1,25|1\.5/.test(n)) return GlassWater;
  if (category.startsWith("pizza")) return Pizza;
  const byCategory: Record<string, LucideIcon> = {
    desserts: CakeSlice, boissons: CupSoda, burgers: Hamburger, sandwichs: Sandwich, tacos: Sandwich,
    crousty: Drumstick, "tex-mex": Drumstick, pates: Soup, salades: Salad,
  };
  return byCategory[category] ?? UtensilsCrossed;
}

/**
 * Local photos (/img/...) go through next/image for resizing and lazy loading.
 * Cut-outs (.png with a transparent background, like the flyer photos) sit on a
 * warm backdrop instead of being cropped. A dish with no photo yet gets a tile.
 */
export default function Photo({
  src,
  alt,
  sizes = "(min-width: 1024px) 33vw, 100vw",
  className = "",
  priority = false,
  category,
}: {
  src: string;
  alt: string;
  sizes?: string;
  className?: string;
  priority?: boolean;
  /** Category id, so a dish without a photo shows a fitting icon. */
  category?: string;
}) {
  if (!src) {
    return (
      <div {...(alt ? { role: "img", "aria-label": alt } : { "aria-hidden": true })} className="no-photo absolute inset-0 grid place-items-center overflow-hidden">
        <span aria-hidden className="no-photo-ring grid aspect-square w-[42%] max-w-36 min-w-12 place-items-center rounded-full bg-white shadow-[0_12px_30px_-12px_rgba(202,14,4,0.35)]">
          {createElement(iconFor(alt, category), { className: "h-1/2 w-1/2 text-ember", strokeWidth: 1.6 })}
        </span>
      </div>
    );
  }

  const cutout = /\.png($|\?)/i.test(src);
  const fit = cutout ? "object-contain p-[8%] drop-shadow-[0_18px_18px_rgba(0,0,0,0.25)]" : "object-cover";

  return (
    <>
      {cutout && <div aria-hidden className="absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,#fff6f2,#f3dfd5)]" />}
      {src.startsWith("/") ? (
        <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className={`${fit} ${className}`} />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} loading={priority ? "eager" : "lazy"} className={`absolute inset-0 h-full w-full ${fit} ${className}`} />
      )}
    </>
  );
}
