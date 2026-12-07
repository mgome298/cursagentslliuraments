# Lliuraments

**Lliuraments** és una petita aplicació web per portar el seguiment dels lliuraments de pràctiques d'una classe. Mostra una taula amb els alumnes a les files i les pràctiques a les columnes, i per a cada creuament indica si la pràctica s'ha lliurat a temps (`Lliurat`), fora de termini (`Tard`) o encara no s'ha lliurat (`Pendent`).

Amb l'aplicació pots:

- Consultar la taula de lliuraments, el resum per alumne i el resum per pràctica (percentatge lliurat i dies que falten o que han passat).
- Marcar un lliurament amb la data en què es va fer i desfer-lo si cal.
- Afegir, canviar el nom i eliminar alumnes.
- Afegir, editar i eliminar pràctiques, inclosa la data de lliurament (en canviar-la, els estats es recalculen).
- Fer-ho tot des del navegador, sense recarregar la pàgina, també en mòbil i amb teclat.

## Requisits

- **Node.js 20 o posterior** (el projecte no té dependències: no cal instal·lar res amb `npm install`).
- Un navegador actual.

## Engegar l'aplicació

Des de l'arrel del repositori:

```bash
npm start
```

Obre el navegador a **<http://localhost:3000>**. Si vols fer servir un altre port, passa'l a la variable d'entorn `PORT`:

```bash
PORT=4000 npm start
```

## Executar les proves

```bash
npm test
```

Fa servir el executor de proves integrat de Node (`node --test`); no instal·la res. Les proves de l'API arrenquen el servidor en un port lliure amb una **còpia temporal** de les dades, així que mai no modifiquen `data/lliuraments.json`.

## Estructura de carpetes

```
.
├── server.js                 # Servidor HTTP: fitxers estàtics i rutes /api (només mòduls de Node)
├── webs/                     # Tot el que carrega el navegador
│   ├── index.html            # Pàgina única
│   ├── styles.css            # Estils, inclòs el disseny per a mòbil
│   ├── main.js               # Codi del DOM: taula, formularis i crides a l'API
│   └── lliuraments.js        # Lògica pura, compartida entre la pàgina i el servidor
├── data/
│   └── lliuraments.json      # Les dades, llegides a cada petició i desades a cada canvi
├── tests/
│   ├── lliuraments.test.mjs  # Proves de la lògica pura
│   └── api.test.mjs          # Proves de l'API amb una còpia temporal de les dades
├── tasks/                    # Tasques de desenvolupament, una per fitxer
├── .agents/                  # Arnès d'agents d'OpenCode (`.opencode` hi apunta)
├── package.json              # Scripts `start` i `test`; sense dependències
├── opencode.json             # Configuració d'OpenCode
├── AGENTS.md                 # Regles del projecte i de l'arnès d'agents
├── PLAN.md                   # Tauler de tasques i decisions del projecte
└── screenshots/              # Captures de referència
```

## On es desen les dades

Totes les dades viuen en un sol fitxer JSON: **`data/lliuraments.json`**. El servidor el llegeix a cada petició i el reescriu sencer (amb un fitxer temporal i un `rename`) cada cop que un canvi va bé. No hi ha base de dades ni cap mena de cau.

El fitxer té tres llistes:

- `practices`: `id`, `title` i `dueDate` (data límit en format `YYYY-MM-DD`).
- `students`: `id`, `name` i `group`.
- `deliveries`: el lliurament d'un alumne en una pràctica, amb `studentId`, `practiceId` i `date` (`YYYY-MM-DD`).

Els estats no s'hi desen: es calculen a partir de la data del lliurament i la data límit de la pràctica. Un lliurament fet el mateix dia de la data límit compta com a `Lliurat`; a partir de l'endemà és `Tard`; si no hi ha lliurament, és `Pendent`. Els identificadors nous són sempre el màxim existent més u.

Exemple curt:

```json
{
  "practices": [
    { "id": 1, "title": "Variables and Types", "dueDate": "2026-10-15" }
  ],
  "students": [
    { "id": 1, "name": "Anna García", "group": "2DAM" }
  ],
  "deliveries": [
    { "studentId": 1, "practiceId": 1, "date": "2026-10-14" }
  ]
}
```

Si el fitxer no existeix o no es pot llegir, les peticions d'API responen `404` amb un error i no es desa res.

## Rutes de l'API

Totes les respostes són JSON. Quan una escriptura va bé, la resposta és `200` amb el document sencer ja actualitzat, de manera que la pàgina es pot tornar a pintar amb el resultat. Els errors són `{ "error": "..." }` i no modifiquen el fitxer.

| Mètode i ruta | Cos | Què fa |
| --- | --- | --- |
| `GET /api/data` | — | Retorna el document sencer. |
| `PUT /api/deliveries/:studentId/:practiceId` | `{ "date": "YYYY-MM-DD" }` | Marca el lliurament. `409` si aquell alumne ja té la pràctica lliurada. |
| `DELETE /api/deliveries/:studentId/:practiceId` | — | Desfà el lliurament. `404` si no existeix. |
| `POST /api/students` | `{ "name": "...", "group": "..." }` | Afegeix un alumne amb el següent identificador. |
| `PUT /api/students/:id` | `{ "name": "...", "group": "..." }` | Canvia el nom i el grup de l'alumne. |
| `DELETE /api/students/:id` | — | Elimina l'alumne i tots els seus lliuraments. |
| `POST /api/practices` | `{ "title": "...", "dueDate": "YYYY-MM-DD" }` | Afegeix una pràctica amb el següent identificador. |
| `PUT /api/practices/:id` | `{ "title": "...", "dueDate": "YYYY-MM-DD" }` | Edita la pràctica; els estats dels seus lliuraments es recalculen. |
| `DELETE /api/practices/:id` | — | Elimina la pràctica i tots els seus lliuraments. |

Codis d'error habituals: `400` per un cos que no és JSON vàlid, massa gran (més de 100 kB), amb un nom o títol buit o amb una data que no és `YYYY-MM-DD`; `404` per un identificador desconegut o una ruta que no existeix; `500` si no es pot desar el fitxer.

## Avís d'ús

És una eina **per a un sol usuari, sense login ni control d'accés**: qualsevol que arribi al port veurà i podrà canviar les dades. Està pensada per executar-se a l'ordinador del docent, en local. **No la publiquis a internet ni en un servidor compartit amb dades reals d'alumnes.**

## Desenvolupament amb agents

El projecte es desenvolupa amb agents d'OpenCode seguint un flux de desenvolupament guiat per especificacions: les tasques són a `tasks/`, el tauler i l'estat a `PLAN.md`, i les regles que han de complir els agents i les persones són a **[AGENTS.md](AGENTS.md)**.
