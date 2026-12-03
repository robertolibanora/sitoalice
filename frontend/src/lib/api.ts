/** Client delle API FastAPI. In sviluppo Vite inoltra /api al backend (vedi vite.config.ts). */

export type Category = { id: string; name: string };

export type Product = {
  id: string;
  sku: string;
  name: string;
  category: string;
  price: number; // centesimi, IVA inclusa
  description: string;
  image: string;
  stock: number;
  shippable: boolean;
};

export type Catalog = {
  categories: Category[];
  products: Product[];
  shipping: { flat: number; freeFrom: number };
  vatRate: number;
  paymentMethods: string[];
};

export type ContactPayload = {
  nome: string;
  cognome: string;
  email: string;
  telefono: string;
  localita: string;
  note: string;
  privacy: boolean;
  website: string;
};

export type OrderPayload = {
  customer: { firstName: string; lastName: string; email: string; phone: string };
  shippingAddress: { street: string; city: string; zip: string; province: string; country: "IT" } | null;
  items: { id: string; qty: number }[];
  paymentMethod: string;
  notes: string;
  termsAccepted: boolean;
  website: string;
};

export type OrderCreated = {
  orderId: string;
  status: string;
  totals: { subtotal: number; shipping: number; vat: number; total: number };
};

/** Errore restituito dal backend: messaggio generale + messaggi per campo. */
export class ApiError extends Error {
  status: number;
  fields: Record<string, string>;
  products: string[];

  constructor(status: number, message: string, fields: Record<string, string> = {}, products: string[] = []) {
    super(message);
    this.status = status;
    this.fields = fields;
    this.products = products;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      ...init,
      headers: { Accept: "application/json", ...(init?.body ? { "Content-Type": "application/json" } : {}), ...init?.headers },
    });
  } catch {
    throw new ApiError(0, "Connessione non riuscita. Controlla la rete e riprova.");
  }
  if (res.ok) return res.json() as Promise<T>;

  const body = await res.json().catch(() => ({}));
  const detail = typeof body.detail === "string" ? body.detail : body.detail?.message;
  const message =
    res.status === 429 ? "Troppe richieste, riprova tra un minuto." : detail || "Si è verificato un errore, riprova.";
  throw new ApiError(res.status, message, body.errors ?? {}, body.detail?.products ?? []);
}

export const api = {
  catalog: () => request<Catalog>("/api/catalog"),
  contact: (data: ContactPayload) => request<{ ok: boolean; id: number }>("/api/contacts", { method: "POST", body: JSON.stringify(data) }),
  order: (data: OrderPayload) => request<OrderCreated>("/api/orders", { method: "POST", body: JSON.stringify(data) }),
};
