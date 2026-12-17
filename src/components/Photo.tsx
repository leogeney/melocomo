import { useEffect, useState } from "react";
import type { CatalogItem } from "../lib/catalog";
import { photoUrl } from "../lib/photo";

interface Props {
  item: Pick<CatalogItem, "id" | "n" | "b" | "f">;
  size?: 200 | 400;
  /** Foto directa (productos escaneados que no están en el catálogo) */
  src?: string | null;
  eager?: boolean;
  /** Decorativa: el nombre ya está escrito al lado */
  alt?: string;
}

/** Foto real del producto. Sin foto, muestra la marca en letras: nunca un dibujo que parezca el empaque. */
export function Photo({ item, size = 200, src, eager, alt = "" }: Props) {
  const url = src ?? photoUrl(item, size);
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [url]);
  if (url && !failed)
    return <img className="photo" src={url} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" onError={() => setFailed(true)} />;
  const brand = item.b && !/^sin marca/i.test(item.b) ? item.b : item.n.split(" ")[0];
  return (
    <span className="photo no-photo" role={alt ? "img" : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : true}>
      <b>{brand}</b>
      <small>Sin foto</small>
    </span>
  );
}
