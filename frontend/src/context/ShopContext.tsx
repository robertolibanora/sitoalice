/**
 * Stato condiviso del negozio: catalogo (dal backend) e carrello (salvato nel browser).
 * Il carrello contiene solo { id, qty }: prezzi e nomi si leggono sempre dal catalogo,
 * e il backend ricalcola comunque tutto quando arriva l'ordine.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, type Catalog, type Product } from "../lib/api";

type Line = { id: string; qty: number };
export type CartLine = { product: Product; qty: number };

type Totals = {
  lines: CartLine[];
  count: number;
  subtotal: number;
  shipping: number;
  total: number;
  vat: number;
  needsShipping: boolean;
  toFreeShipping: number;
};

type ShopState = {
  catalog: Catalog | null;
  catalogError: string | null;
  reloadCatalog: () => Promise<Catalog | null>;
  lines: Line[];
  totals: Totals;
  qtyOf: (id: string) => number;
  add: (id: string, qty?: number) => void;
  setQty: (id: string, qty: number) => void;
  remove: (id: string) => void;
  clear: () => void;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
};

const STORAGE_KEY = "dsg-cart-v2";
const ShopContext = createContext<ShopState | null>(null);

function readCart(): Line[] {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(raw) ? raw.filter((l) => typeof l?.id === "string" && Number.isInteger(l?.qty) && l.qty > 0) : [];
  } catch {
    return [];
  }
}

export function ShopProvider({ children }: { children: ReactNode }) {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [lines, setLines] = useState<Line[]>(readCart);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const reloadCatalog = useCallback(async () => {
    try {
      const data = await api.catalog();
      setCatalog(data);
      setCatalogError(null);
      return data;
    } catch {
      setCatalogError("Impossibile caricare il catalogo. Riprova più tardi.");
      return null;
    }
  }, []);

  useEffect(() => {
    reloadCatalog();
  }, [reloadCatalog]);

  // salvataggio + sincronizzazione tra schede aperte
  useEffect(() => localStorage.setItem(STORAGE_KEY, JSON.stringify(lines)), [lines]);
  useEffect(() => {
    const onStorage = (e: StorageEvent) => e.key === STORAGE_KEY && setLines(readCart());
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const byId = useMemo(() => Object.fromEntries((catalog?.products ?? []).map((p) => [p.id, p])), [catalog]);
  const maxOf = useCallback((id: string) => byId[id]?.stock ?? 99, [byId]);

  const add = useCallback(
    (id: string, qty = 1) =>
      setLines((prev) => {
        const found = prev.find((l) => l.id === id);
        if (found) return prev.map((l) => (l.id === id ? { ...l, qty: Math.min(l.qty + qty, maxOf(id)) } : l));
        return [...prev, { id, qty: Math.min(qty, maxOf(id)) }];
      }),
    [maxOf]
  );
  const setQty = useCallback(
    (id: string, qty: number) =>
      setLines((prev) => prev.map((l) => (l.id === id ? { ...l, qty: Math.min(Math.max(0, qty), maxOf(id)) } : l)).filter((l) => l.qty > 0)),
    [maxOf]
  );
  const remove = useCallback((id: string) => setLines((prev) => prev.filter((l) => l.id !== id)), []);
  const clear = useCallback(() => setLines([]), []);
  const qtyOf = useCallback((id: string) => lines.find((l) => l.id === id)?.qty ?? 0, [lines]);

  const totals = useMemo<Totals>(() => {
    const cartLines = lines.flatMap((l) => (byId[l.id] ? [{ product: byId[l.id], qty: l.qty }] : []));
    const subtotal = cartLines.reduce((s, l) => s + l.product.price * l.qty, 0);
    const needsShipping = cartLines.some((l) => l.product.shippable);
    const rules = catalog?.shipping ?? { flat: 690, freeFrom: 9900 };
    const shipping = !needsShipping || subtotal >= rules.freeFrom ? 0 : rules.flat;
    const total = subtotal + shipping;
    const vat = Math.round(total - total / (1 + (catalog?.vatRate ?? 0.22)));
    return {
      lines: cartLines,
      count: lines.reduce((n, l) => n + l.qty, 0),
      subtotal,
      shipping,
      total,
      vat,
      needsShipping,
      toFreeShipping: Math.max(0, rules.freeFrom - subtotal),
    };
  }, [lines, byId, catalog]);

  const value: ShopState = {
    catalog,
    catalogError,
    reloadCatalog,
    lines,
    totals,
    qtyOf,
    add,
    setQty,
    remove,
    clear,
    drawerOpen,
    setDrawerOpen,
  };
  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export function useShop() {
  const ctx = useContext(ShopContext);
  if (!ctx) throw new Error("useShop va usato dentro <ShopProvider>");
  return ctx;
}
