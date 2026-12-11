import Image from "next/image";
import { UtensilsCrossed } from "lucide-react";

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
}: {
  src: string;
  alt: string;
  sizes?: string;
  className?: string;
  priority?: boolean;
}) {
  if (!src)
    return (
      <div role="img" aria-label={alt} className="absolute inset-0 grid place-items-center bg-[radial-gradient(circle_at_50%_40%,#fff3ee,#f6e3da)]">
        <UtensilsCrossed className="h-10 w-10 text-ember/40" />
      </div>
    );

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
