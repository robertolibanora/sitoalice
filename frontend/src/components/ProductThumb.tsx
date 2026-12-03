import type { Product } from "../lib/api";
import { Icon, type IconName } from "./icons";

const CATEGORY_ICON: Record<string, IconName> = { materiali: "box", usato: "sofa", buoni: "ticket" };

/** Foto del prodotto o, se manca, un riquadro chiaro con l'icona della categoria. */
export function ProductThumb({ product, className }: { product: Product; className?: string }) {
  return (
    <div className={`thumb ${className ?? ""}`} data-cat={product.category}>
      {product.image ? (
        <img src={product.image} alt="" loading="lazy" decoding="async" />
      ) : (
        <span className="thumb-mark" aria-hidden="true">
          <Icon name={CATEGORY_ICON[product.category] ?? "bag"} size={64} />
        </span>
      )}
    </div>
  );
}
