# Resum de l'Activitat 3 — Lliuraments

Nota per l'Albert: Aquest fitxer és un resum generat des del propi opencode.

Aquesta sessió tanca el projecte **Lliuraments**: s'han implementat i validat les **quatre funcionalitats que faltaven** (T03, T04, T05 i T06), s'ha creat la comanda `/run-tasks` per encadenar el flux de tasques, s'ha escrit el `README.md` i s'ha posat al dia `AGENTS.md`. El punt de partida era el de la sessió anterior: la T01 i la T02 ja eren fetes (taula de només lectura i marcar un lliurament), `npm test` passava 25/25 i la T03 era l'única tasca `[ready]`; la T04, la T05 i la T06 eren `[backlog]`.

## 1. La comanda `/run-tasks` (`.agents/commands/run-tasks.md`)

`/next-task` té una regla explícita: després de fer **una** tasca s'atura i informa, encara que n'hi hagi d'altres de `[ready]`. Per acabar les quatre que quedaven sense repetir la comanda a mà, s'ha afegit una segona comanda, `/run-tasks`, que **repeteix el cicle de `/next-task`**:

- Llegeix `.agents/commands/next-task.md` i n'aplica els passos un cop per cicle; no en canvia ni en duplica les regles.
- Processa **només una tasca per cicle** i rellegeix `PLAN.md` abans i després de cada cicle.
- S'atura quan no queda cap tasca `[ready]`, quan falla un cicle, o quan s'han fet `$ARGUMENTS` tasques (10 si no s'indica cap número).
- En acabar, imprimeix un resum: tasques fetes, la que ha fallat (si n'hi ha) i què queda pendent.

La comanda té `agent: orchestrator`, com `/next-task`, i no substitueix el flux d'una sola tasca: només l'encadena.

## 2. L'execució del bucle: T03 → T06

S'ha executat `/run-tasks 6`. El bucle ha fet **quatre cicles** (T03, T04, T05 i T06) i s'ha aturat sol perquè ja no quedava cap tasca `[ready]`; el límit de sis no s'ha arribat a tocar.

### T03 · Cel·les bloquejades i desfer

- **Servidor**: nova ruta `DELETE /api/deliveries/:studentId/:practiceId`, que respon `200` amb el document sencer actualitzat i elimina el lliurament; `404` si el parell és desconegut o no té lliurament, sense modificar el fitxer. El `PUT` sobre un parell ja marcat continua responent `409` (cel·la bloquejada).
- **Lògica**: `undoDelivery(data, studentId, practiceId)` a `webs/lliuraments.js`, que retorna un document **nou** (no muta l'entrada) o `{ ok: false, status: 404, error }`. Després de desfer, `statusFor` torna `"pending"`.
- **Pàgina**: una cel·la marcada mostra l'estat i la data `DD/MM/YYYY` (també a `title` per a tecnologies d'assistència) i ja no és clicable: no té selector de data ni botó `Desa`. Al costat hi ha un botó de text `"Desfés"` que obre el diàleg `Vols desfer el lliurament del <DD/MM/YYYY>?`; en confirmar crida el `DELETE` i la pàgina es redibuixa des de la resposta (cel·la `Pendent` i totals actualitzats). Cancel·lar no canvia res, i un error es mostra com `Error: <missatge>`.
- **Proves**: `npm test` en verd, **31/31** (25 + 6 noves: 3 de lògica i 3 d'API).

### T04 · Gestió d'alumnes

- **Servidor**: `POST /api/students`, `PUT /api/students/:id` i `DELETE /api/students/:id`. El `POST` assigna el següent identificador (màxim existent + 1); el `DELETE` esborra l'alumne **i tots els seus lliuraments** en cascada. Nom buit → `400`; id desconegut → `404`; cap error no toca el fitxer.
- **Lògica**: `addStudent`, `renameStudent` i `deleteStudent`, amb les mateixes regles i sense mutar el document d'entrada.
- **Pàgina**: la secció `Gestió` deixa de ser un text de farcit i passa a tenir el formulari `Nom de l'alumne` / `Grup` / `Afegeix alumne`. Cada fila guanya els botons de text `Canvia el nom` (editor en línia amb `Desa` i `Cancel·la`) i `Elimina` (diàleg de confirmació `Vols eliminar l'alumne <nom> i tots els seus lliuraments?`). En afegir, l'alumne apareix com una fila nova amb totes les cel·les `Pendent`; en eliminar, desapareix la fila i la seva línia del `Resum`.
- **Proves**: `npm test` en verd, **45/45** (31 + 14 noves: 7 de lògica i 7 d'API).

### T05 · Gestió de pràctiques

- **Servidor**: `POST /api/practices`, `PUT /api/practices/:id` i `DELETE /api/practices/:id`. Editar el títol o la data límit **recalcula** l'estat de tots els lliuraments d'aquella pràctica (`date <= dueDate` → a temps; després → tard); eliminar-la esborra també els seus lliuraments. Títol buit o data que no és `YYYY-MM-DD` vàlida → `400`; id desconegut → `404`.
- **Lògica**: `addPractice`, `editPractice` i `deletePractice`, amb les mateixes validacions.
- **Pàgina**: després del formulari d'alumnes n'apareix un altre amb `Títol de la pràctica` / `Data de lliurament` / `Afegeix pràctica`. Cada capçalera de columna guanya els botons `Edita` (títol i data en línia, amb `Desa` i `Cancel·la`) i `Elimina` (confirmació `Vols eliminar la pràctica <títol> i tots els seus lliuraments?`). En desar canvis, la columna sencera redibuixa els estats contra la nova data; en eliminar, desapareix la columna i la seva línia del `Resum`.
- **Proves**: `npm test` en verd, **62/62** (45 + 17 noves: 10 de lògica i 7 d'API).

### T06 · Poliment: mòbil i accessibilitat

Aquesta tasca **no afegeix cap funcionalitat ni cap dada**: només toca `webs/styles.css` i, per connectar el teclat, `webs/main.js`.

- **Escriptori (a partir de 700px)**: la capçalera de la taula queda `position: sticky` a `top: 0` mentre es fa scroll horitzontal (la primera columna ja hi era); les files continuen en una sola línia de com a molt 56px; els botons d'acció de dins la graella (`Desfés`, `Canvia el nom`, `Edita`, `Elimina`, `Desa`, `Cancel·la`) passen a ser text sense fons ni vora, i la capçalera de pràctica es limita a 200px amb títol, data, dies restants i accions en línies de text petit.
- **Mòbil (per sota de 700px, només amb CSS)**: cada fila és una targeta; el nom ocupa tota l'amplada a dalt i les accions queden a sota o al costat; cada cel·la és una línia amb el títol de la columna a l'esquerra (via `::before` i `content: attr(data-label)`) i el contingut a la dreta; les capçaleres de pràctica es mostren apilades abans de les targetes. Des de 360px no hi ha scroll horitzontal.
- **Teclat i lectors de pantalla**: tots els controls són `button` reals o inputs etiquetats, amb `:focus-visible`; una cel·la pendent s'obre amb `Enter` o `Espai`; cada cel·la conserva `data-label` i `aria-label` perquè l'estat s'anunciï com a text i no només pel color.
- **Estats buits**: sense alumnes o sense pràctiques, la pàgina explica com començar en lloc de deixar una taula buida.
- **Proves**: `npm test` en verd, **62/62**, sense cap prova nova: l'API i la lògica no canvien. La resta és una llista de comprovació manual al navegador (360px i escriptori, teclat, contrast, fitxers de dades buit o editat a mà).

## 3. Incidències i lliçons (d'interès pedagògic)

**1. Informes del `reviewer` tallats.** En més d'un cicle, l'informe del revisor va arribar incomplet i no es podia saber si cada criteri s'havia verificat. Es va resoldre demanant-li explícitament **el veredicte per a cada criteri d'acceptació i la sortida exacta d'`npm test`**, no només un "tot OK". La lliçó: un informe de validació ha de ser comprovable; si no hi ha el recompte de proves i el veredicte per criteri, no serveix per marcar una tasca com a `done`.

**2. Un commit per tasca, sense arrossegar estat.** En un moment donat, `PLAN.md` ja contenia les línies de les tasques següents. Perquè cada commit contingués només els canvis de la seva tasca, es va treure temporalment de l'índex la resta de línies de `PLAN.md` i es va deixar només la de la tasca que es commitava. La lliçó: l'estat de les tasques viu al tauler, però l'historial ha de quedar net; un commit no ha d'avançar l'estat de tasques que encara no s'han fet.

**3. Una tasca sense proves noves també es valida.** La T06 no afegeix cap ruta ni cap funció pura, així que no tenia sentit inventar-ne proves. El criteri és que **les 62 proves existents continuïn passant** i que la llista de comprovació manual es verifiqui al navegador. No tota tasca ha d'augmentar el recompte de tests; sí que ha de demostrar que no trenca res.

**4. El bucle s'atura sol.** Es van demanar sis tasques i només se n'han fet quatre: en acabar la T06 no quedava cap `[ready]` i `/run-tasks` va parar i va fer el resum. Això és el comportament volgut: el límit és una salvaguarda, no un objectiu.

## 4. Documentació

- **`README.md`** (nou, en català): per a qui arriba al repositori per primera vegada. Explica què és Lliuraments i què s'hi pot fer; els requisits (Node.js 20 o posterior, sense `npm install`); com engegar-lo (`npm start` i <http://localhost:3000>, amb `PORT` opcional); com executar les proves (`npm test`); l'estructura de carpetes; on es desen les dades (`data/lliuraments.json`, amb el format de les tres llistes i un exemple curt); les rutes de l'API amb els codis d'error; un avís que és una eina d'un sol usuari, sense login, per a l'ordinador del docent i que **no s'ha de publicar a internet amb dades reals d'alumnes**; i una nota que el projecte es desenvolupa amb agents i que les regles són a `AGENTS.md`. Tot contrastat amb `server.js`, `webs/lliuraments.js`, `data/lliuraments.json` i `package.json` abans d'escriure'l.
- **`AGENTS.md`** (posat al dia, canvis mínims): s'hi han afegit la comanda `/run-tasks` i el seu paper dins del flux; la plantilla de les tasques (Goal, Context, Do not, Acceptance criteria, Tests) i que cada criteri ha de ser verificable; les carpetes i fitxers que faltaven a l'estructura (`.agents/`, `opencode.json`, `package.json`, `screenshots/`); i s'ha corregit la línia d'arrencada perquè digui que serveix a `http://localhost:3000` (o al port de `$PORT`).
- **`screenshots/`**: s'hi ha afegit una captura de referència de la T02 (`Screenshot From 2026-12-03 19-17-13.png`) i una altra de la sessió (`Screenshot From 2026-12-07 12-12-23.png`).

## 5. Git, etiqueta i push

- **Commits de les tasques**: `371cf24` *T03: Locked cells and undo*, `3237b89` *T04: Manage students*, `00943e1` *T05: Manage practices* i `0c0a73d` *T06: Polish: mobile and accessibility*. Cadascun conté només els fitxers de la seva tasca i la línia corresponent de `PLAN.md`.
- **Commits de suport**: `ce1f5a6` *Add screenshot for T02 reference* i `382fc9c` *Add T04-T06 task files and /run-tasks command* (els fitxers de tasca T04–T06 i la comanda del bucle).
- **Commit final**: `9bc3873` *added screenshot + last changes*, amb `AGENTS.md`, `README.md`, la captura nova i el fitxer de dades reformatat i amb l'alumne 1 renombrat a *Anna García Obregón* (canvi fet des de la mateixa aplicació, que desa el JSON indentat).
- **Etiqueta `t3`** (anotada) sobre `9bc3873`: *Session 03: T03-T06 implemented, README written and AGENTS.md updated*. Primer es va crear com a `T3`; per seguir la convenció de `t1` i `t2` es va esborrar i recrear en minúscules, i al remot es va crear `t3` i es va eliminar `T3`.
- **Push**: `main` de `ab06f45` a `9bc3873` (els set commits de la sessió) i l'etiqueta `t3`. `main` i `origin/main` queden alineats.

## Estat actual del repositori

| Fitxer / carpeta | Rol |
|---|---|
| `AGENTS.md` | regles del projecte i de l'arnès d'agents |
| `README.md` | guia en català per a qui arriba nou al repositori |
| `PLAN.md` | pla i tauler de tasques (les sis són `[done]`) |
| `opencode.json` | configuració d'OpenCode (agent per defecte i confirmació per a `git push`) |
| `package.json` | scripts `test` (`node --test`) i `start` (`node server.js`); sense dependències |
| `.agents/` | `agents/`, `commands/` (`next-task`, `run-tasks`) i `skills/`; `.opencode` hi apunta |
| `tasks/` | les sis especificacions T01–T06, totes fetes |
| `server.js` | servidor de fitxers estàtics + totes les rutes `/api` |
| `webs/` | `index.html`, `styles.css`, `main.js` (DOM) i `lliuraments.js` (lògica pura) |
| `tests/` | `lliuraments.test.mjs` (34 proves) i `api.test.mjs` (28 proves) — **62/62 en verd** |
| `data/lliuraments.json` | les dades, que cap test no modifica |
| `screenshots/` | captures de referència |

A `PLAN.md`, les sis tasques són `[done]`. L'aplicació queda **acabada**: es pot engegar amb `npm start`, obrir a <http://localhost:3000> i fer tot el cicle (consultar la taula, marcar i desfer lliuraments, gestionar alumnes i pràctiques, i usar-la en mòbil i amb teclat). El repositori és net i `main` és al remot amb les etiquetes `t1`, `t2` i `t3`.
