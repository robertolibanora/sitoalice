/** Recapiti mostrati in tutto il sito: cambiali qui e si aggiornano ovunque. */
export const PHONES = [
  { name: "Daniele", display: "347 8357153", tel: "+393478357153" },
  { name: "Alice", display: "352 2019965", tel: "+393522019965" },
  { name: "Davide", display: "347 3907215", tel: "+393473907215" },
];

/** Numero principale: lo usa il pulsante WhatsApp. */
export const MAIN_PHONE = PHONES[0];

export const WHATSAPP_URL = `https://wa.me/${MAIN_PHONE.tel.replace("+", "")}?text=${encodeURIComponent(
  "Ciao, vorrei un preventivo per uno sgombero."
)}`;

/** Lascia vuoto un profilo per nasconderne l'icona nel piè di pagina. */
export const SOCIAL = { facebook: "", instagram: "" };
