import { useEffect, useState } from "react";
import type { CatalogItem } from "../lib/catalog";
import { isOtherSize, photoUrl } from "../lib/photo";

interface Props {
  item: Pick<CatalogItem, "id" | "n" | "b" | "f">;
  size?: 300 | 600;
  /** Foto directa (productos escaneados que no están en el catálogo) */
  src?: string | null;
  eager?: boolean;
  /** Texto alternativo. Por defecto, el nombre y la marca. Vacío solo si el botón que la contiene ya dice el nombre */
  alt?: string;
}

/** Foto real del producto. Sin foto, muestra la marca en letras: nunca un dibujo que parezca el empaque. */
export function Photo({ item, size = 300, src, eager, alt: text }: Props) {
  const alt = text ?? `${item.n}${item.b && !item.n.toLowerCase().includes(item.b.toLowerCase()) ? `, ${item.b}` : ""}${isOtherSize(item) ? " (otra presentación)" : ""}`;
  const url = src ?? photoUrl(item, size);
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [url]);
  if (url && !failed)
    return (
      <img
        className="photo"
        src={url}
        alt={alt}
        width={size}
        height={size}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
      />
    );
  const brand = item.b && !/^sin marca/i.test(item.b) ? item.b : item.n.split(" ")[0];
  return (
    <span className="photo no-photo" role={alt ? "img" : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : true}>
      <b>{brand}</b>
      <small>Sin foto</small>
    </span>
  );
}
