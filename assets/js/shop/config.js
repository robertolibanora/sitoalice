/*
 * Configurazione del negozio: è l'unico file da modificare per le impostazioni generali.
 * Gli importi sono in centesimi di euro (690 = 6,90 €).
 */
window.SHOP_CONFIG = {
  locale: "it-IT",
  currency: "EUR",

  // Catalogo dal backend FastAPI. Se l'API non risponde (es. sito aperto senza backend)
  // si usa il file statico, e il negozio funziona in sola consultazione/demo.
  productsUrl: "/api/catalog",
  productsFallbackUrl: "data/products.json",

  // Valori di riserva: quando il catalogo arriva dal backend, spedizione e IVA vengono lette da lì.
  shipping: { flat: 690, freeFrom: 9900 },
  vatRate: 0.22,

  // Dove inviare l'ordine (POST JSON). Vuoto = modalità demo: l'ordine resta solo nel browser.
  orderEndpoint: "/api/orders",

  // Metodi di pagamento mostrati al checkout. "enabled: false" li mostra come "in arrivo".
  paymentMethods: [
    { id: "bonifico", label: "Bonifico bancario", hint: "Ti inviamo le coordinate via email dopo l'ordine.", enabled: true },
    { id: "contanti", label: "Contanti alla consegna o al ritiro", hint: "Paghi direttamente al nostro incaricato.", enabled: true },
    { id: "online", label: "Carta di credito / PayPal", hint: "Pagamento online in arrivo.", enabled: false },
  ],

  // Chiave del carrello nel browser (localStorage)
  storageKey: "dsg-cart-v1",
};
