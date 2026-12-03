# deltasolarglass — sito e negozio

| Parte | Tecnologia | Cartella |
|---|---|---|
| Sito (home, negozio, checkout) | React 19 + Vite + TypeScript, animazioni con `motion` e `lenis` | `frontend/` |
| API, database, email | FastAPI + SQLite (SQLAlchemy) | `backend/` |
| Catalogo iniziale | JSON, caricato nel database al primo avvio | `data/products.json` |

In produzione basta **un solo processo**: FastAPI risponde su `/api/...` e serve il sito compilato (`frontend/dist`).

> I file `index.html`, `negozio.html`, `checkout.html` e la cartella `assets/` nella radice sono il vecchio sito statico, sostituito dalla versione React. Non sono più usati.

## Sviluppo in locale

Il virtualenv sta **fuori dalla Scrivania** (`~/.venvs/deltasolarglass`): la Scrivania è sincronizzata con iCloud, che sposta i file nel cloud e rende lentissimo Python.

```bash
python3.14 -m venv ~/.venvs/deltasolarglass
~/.venvs/deltasolarglass/bin/pip install -r backend/requirements-dev.txt
cp backend/.env.example backend/.env   # poi imposta ADMIN_TOKEN
```

Due terminali:

```bash
~/.venvs/deltasolarglass/bin/uvicorn app.main:app --app-dir backend --port 8000 --reload
```

```bash
npm --prefix frontend run dev
```

Apri http://localhost:5173 (Vite inoltra `/api` al backend sulla porta 8000). La documentazione interattiva delle API è su http://localhost:8000/api/docs, solo fuori produzione.

Test del backend:

```bash
cd backend && ~/.venvs/deltasolarglass/bin/python -m pytest -q
```

## Con Docker (per spostarlo da un computer all'altro)

Serve solo [Docker Desktop](https://www.docker.com/products/docker-desktop/). Il container compila il sito React e lo serve insieme alle API su un'unica porta.

```bash
git clone https://github.com/robertolibanora/sitoalice.git
cd sitoalice
docker compose up -d --build
```

Apri http://localhost:8000. Per fermarlo:

```bash
docker compose down
```

- Il database (ordini e richieste) sta nel volume Docker `dati`: resta anche se fermi o ricostruisci il container. `docker compose down -v` lo cancella.
- Le impostazioni facoltative (token admin, email) vanno in `backend/.env`, copiato da `backend/.env.example`: non finisce mai su GitHub.
- Dopo una modifica al codice: `git pull` e di nuovo `docker compose up -d --build`.

## Mettere online

1. `npm --prefix frontend ci && npm --prefix frontend run build` → crea `frontend/dist`.
2. Sul server: virtualenv con `backend/requirements.txt`, file `backend/.env` con `APP_ENV=production`, un `ADMIN_TOKEN` lungo e casuale, `DATABASE_URL` in una cartella persistente e i dati SMTP.
3. Avvio: `uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000` dietro un reverse proxy con HTTPS (Caddy o Nginx), gestito da systemd.
4. Backup regolare del file SQLite.

## Negozio

- **Prezzi, spedizione, IVA e disponibilità li decide il server.** Il browser invia solo codici prodotto e quantità; i totali mostrati nel sito sono un'anteprima.
- Spedizione 6,90 €, gratis da 99 €; i buoni servizio non si spediscono. Si cambia in `backend/.env`.
- Pagamenti attivi: bonifico e contanti. Il pagamento online (Stripe, PayPal) non c'è ancora.
- Al primo avvio il database viene riempito con `data/products.json`. Per aggiornarlo dopo aver modificato il file: `cd backend && ~/.venvs/deltasolarglass/bin/python -m app.seed --update`.
- **I prodotti attuali sono di esempio.**

### API di amministrazione

Header `Authorization: Bearer <ADMIN_TOKEN>`.

| Metodo | Indirizzo | A cosa serve |
|---|---|---|
| GET | `/api/admin/orders?status=nuovo&q=rossi` | Elenco ordini |
| GET | `/api/admin/orders/{codice}` | Dettaglio ordine |
| PATCH | `/api/admin/orders/{codice}` `{"status":"pagato"}` | Cambia stato (`annullato` rimette i pezzi in magazzino) |
| GET / PATCH | `/api/admin/contacts` · `/api/admin/contacts/{id}` | Richieste di preventivo |
| GET | `/api/admin/products` | Tutti i prodotti, anche disattivati |
| PUT / PATCH | `/api/admin/products/{id}` | Crea, modifica, disattiva un prodotto |

## Prima di pubblicare

- Ragione sociale, P.IVA (oggi `00000000000`) e contatti reali nel footer (`frontend/src/components/Footer.tsx`).
- Pagine Privacy, Cookie e Condizioni di vendita: non esistono ancora, ma i moduli chiedono di accettarle.
- Catalogo e prezzi reali.
- SMTP configurato, così negozio e cliente ricevono le email di conferma.
