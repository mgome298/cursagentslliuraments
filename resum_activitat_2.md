# Resum de l'Activitat 2 — Lliuraments


Nota per l'Albert: Aquest fitxer és un resum generat des del propi opencode. Com que a les instruccions demanava sortir del opencode, va perdre la memòria de la sessió i li vaig passar l'enunciat perquè pogués completar el resum.

Resum del que s'ha fet en aquesta sessió per muntar l'**arnès SDD** (Spec Driven Development) del projecte **Lliuraments** i fer-li implementar i validar les **dues primeres funcionalitats** (la T01 i la T02). L'objectiu de la sessió no era acabar l'aplicació, sinó construir l'estructura de feina (agents, comandes, skills, proves i tasques) que permetrà que l'agent treballi de manera autònoma i verificable a les sessions següents.

Recordem el punt de partida (heretat de la T1): a l'arrel ja hi havia `opencode.json`, `.gitignore`, `PLAN.md` (amb el pla i la llista de sis funcionalitats) i `data/lliuraments.json` (les dades d'exemple).

## 1. L'arnès d'OpenCode: `.agents/` i l'enllaç `.opencode`

S'ha creat la carpeta `.agents/` amb tres subcarpetes i s'ha fet `.opencode` **enllaç simbòlic** a `.agents/`:

```
mkdir -p .agents && ln -s .agents .opencode
```

- OpenCode busca els agents i les comandes a `.opencode/`; com que és un enllaç, tot s'escriu realment a `.agents/` (mai a `.opencode/`).
- S'han creat amb un `.gitkeep` les carpetes buides perquè git les conservi: `.agents/agents`, `.agents/commands`, `.agents/skills`, `tasks/`, `webs/` i `tests/`.

## 2. Els tres agents (`.agents/agents/`)

Tres rols (un primari que coordina i dos subagents), cadascun amb els permisos **justos**. La capçalera de cada agent primer **denega tot** (`action: "*", effect: deny`) i després **permet només el que cal**, perquè en el model de permisos d'OpenCode guanya l'última regla que coincideix.

| Agent | Mode | Què pot fer | Què **no** pot fer |
|---|---|---|---|
| **orchestrator** | `primary` | Llegir/cercar, editar **només** `PLAN.md` (la secció `## Tasks`), llançar els dos subagents i executar cinc ordres de `git` (`status`, `diff`, `log`, `add`, `commit`) | No escriu codi; no toca cap altre fitxer |
| **programmer** | `subagent` | Implementar **una** tasca amb canvis petits i sense dependències; executar `npm test`; carregar la skill `project-design` quan toca HTML/CSS | No pot editar `PLAN.md` ni `tasks/` |
| **reviewer** | `subagent` | Revisar els fitxers canviats, verificar cada criteri d'acceptació, executar `npm test` i carregar la skill `code-review` | **No té cap regla `edit`**: no edita res i mai executa `npm start` |

El cos de cada agent s'ha escrit en anglès a partir de la descripció del rol.

## 3. La comanda `/next-task` (`.agents/commands/next-task.md`)

Una **comanda** és un prompt desat. Aquesta arrenca l'equip per fer **una sola tasca** i en desa l'estat a `PLAN.md`. La capçalera declara `agent: orchestrator`. El seu procediment:

1. Llegeix la secció `## Tasks` de `PLAN.md` i tria la primera tasca `[ready]` (si n'hi ha alguna a `[in progress]`/`[in review]` d'una execució tallada, la torna a `[ready]`).
2. La passa a `[in progress]` i delega la implementació al `programmer`.
3. La passa a `[in review]` i delega la validació al `reviewer` (`npm test` complet + tots els criteris).
4. Si tot passa → `[done]` i **ell mateix fa el commit** `"TXX: <title>"`; si falla → torna a `[ready]` amb el motiu escrit a sota i no commiteja.

## 4. Les dues skills (`.agents/skills/`)

Les skills aporten criteri d'experiència; l'agent no endevina el nivell de qualitat, cal escriure-l'hi.

- **`code-review/SKILL.md`** — llista de revisió ordenada per a aquest stack: criteris d'acceptació; que no es trenqui el que ja funcionava; que la pàgina només llegeixi i desï dades a través de l'API (mai dades escrites al codi); que el servidor validi tot el que rep, respongui amb el codi HTTP correcte i mai serveixi fitxers de fora de `webs/`; que el text de les dades s'insereixi amb `textContent` i mai amb `innerHTML`; compliment de `project-design`; i senzillesa (sense codi mort ni `console.log`).
- **`project-design/SKILL.md`** — regles de disseny perquè la pàgina sembli un producte acabat: HTML semàntic, estils només a `styles.css` amb variables CSS a `:root`, taules amb `th`/`scope` i `data-label`, estats com a *badges* (verd/ambre/gris, mai només color), densitat compacta a partir de 700px, controls accessibles i vista de targetes al mòbil (per sota de 700px, només amb CSS).

S'han actualitzat els cossos de `programmer` i `reviewer` perquè sàpiguen quina skill han de carregar (sense tocar-ne les capçaleres).

## 5. Preparar la **validació** (no només la revisió)

Perquè el `reviewer` pugui **validar** (executar proves) i no només llegir codi, s'ha preparat l'arnès:

- **`package.json`** mínim, sense dependències, amb `"type": "module"` i dos scripts: `"test": "node --test"` i `"start": "node server.js"`.
- **Estructura de l'aplicació**: el servidor és `server.js` a l'arrel (només mòduls de Node); tota la web va a `webs/` (`index.html`, `styles.css`, `main.js` per al DOM i `lliuraments.js` per a la lògica pura, compartida per la pàgina i el servidor); les dades a `data/lliuraments.json`; les proves a `tests/`.
- **Lògica com a funcions pures** a `webs/lliuraments.js`, separada del DOM i del servidor, amb proves a `tests/lliuraments.test.mjs` (`node:test` + `node:assert`). Les proves d'API van a `tests/api.test.mjs`: engeguen `createServer` al **port 0** amb una **còpia temporal** de les dades i el tanquen en acabar; cap test pot modificar `data/lliuraments.json`.
- `server.js` exporta `createServer(dataFile)` que retorna el servidor **sense** posar-lo a escoltar; només escolta quan s'executa directament. Així les proves el poden engegar amb dades de prova.

## 6. `AGENTS.md`

S'ha creat `AGENTS.md` a l'arrel documentant l'arnès: els tres rols, la comanda `/next-task`, les dues skills, l'estructura del projecte i una secció **Validation** (regles de `npm test`) i una de **Language** (tot l'arnès, el codi i els comentaris, en anglès; només el text de la web i el README, en català). Deixa clar que el flux de tasques **només** s'executa amb `/next-task` o a petició explícita.

## 7. Les tasques (`tasks/` + secció `## Tasks` de `PLAN.md`)

De les tres primeres funcionalitats del pla n'han sortit tres fitxers de tasca, cadascun amb **quatre criteris d'acceptació** (Servidor, Lògica, Pàgina, Proves):

- **`T01-read-only-table.md`** — taula de només lectura servida des del fitxer (`createServer`, `GET /api/data`, la graella alumne × pràctica).
- **`T02-mark-a-delivery.md`** — marcar un lliurament (clic a la cel·la, selector de data, `PUT /api/deliveries/:studentId/:practiceId`). Depèn de T01.
- **`T03-locked-cells-and-undo.md`** — cel·les bloquejades i desfer. Depèn de T02.

Al final de `PLAN.md` s'ha afegit la secció `## Tasks`, l'**única font de veritat** de l'ordre i l'estat de cada tasca.

## 8. Execució de la T01 amb `/next-task`

S'ha executat `/next-task` **una vegada** i l'arnès ha funcionat de principi a fi:

1. L'**orchestrator** ha llegit `## Tasks`, ha triat la T01 (`[ready]`) i l'ha passada a `[in progress]`.
2. El **programmer** (que carrega `project-design`) ha implementat la taula: `server.js` amb `createServer` i `GET /api/data`, `webs/lliuraments.js` amb les funcions pures (`statusFor`, `studentSummary`, `practiceSummary`, `formatDate`), `webs/main.js`/`index.html`/`styles.css` per dibuixar la graella, i els dos fitxers de proves.
3. El **reviewer** (que carrega `code-review`) ho ha validat: **`npm test` en verd, 15/15** (9 proves de lògica pura + 6 de l'API) i els quatre criteris d'acceptació, tots OK.
4. L'orchestrator ha marcat la T01 `[done]` i n'ha fet **un sol commit** amb només els fitxers d'aquesta tasca.

### Incidències resoltes (d'interès pedagògic)

**1. Signatura de `practiceSummary`.** L'enunciat de la tasca donava una funció de tres arguments `practiceSummary(deliveries, practice, today)`, però calcular el percentatge de lliurament d'una pràctica exigeix saber quants alumnes hi ha en total. S'ha resolt afegint-hi un quart argument opcional, `totalStudents = 0`, i el `reviewer` ho ha acceptat com a desviació pragmàtica i correcta: el criteri d'acceptació es manté llegible i verificable.

**2. Protecció contra *path traversal*.** El servidor no només comprova el `pathname` decodificat sinó també el *request target* en cru, per blocar segments `..` codificats amb percentatges (`%2e%2e%2f`). Així es compleix el criteri «mai serveix fitxers de fora de `webs/`».

**Lliçons**:

- **Revisar no és validar**: sense proves, el `reviewer` només podria llegir el codi i dir si és coherent; amb `npm test` el pot *validar*. Per això una tasca només és `done` si tots els tests passen, no només els nous.
- **Una dada, en un sol lloc**: l'ordre i l'estat de les tasques són a `PLAN.md` (`## Tasks`), no als fitxers de tasca; aquests només contenen l'especificació (el contracte).
- **Un commit per tasca**: l'orchestrator stageja només els fitxers d'aquella tasca; mai barreja canvis no relacionats en un mateix commit.

## 9. Execució de la T02 amb `/next-task`

S'ha tornat a executar `/next-task` i l'arnès ha tornat a funcionar de principi a fi, ara amb la T02 (marcar un lliurament):

1. L'**orchestrator** ha triat la T02 (`[ready]`, ja que depenia de la T01, feta) i l'ha passada a `[in progress]`.
2. El **programmer** ha afegit l'única operació d'escriptura que li faltava la graella:
   - **Servidor**: nova ruta `PUT /api/deliveries/:studentId/:practiceId` (200 amb el document complet actualitzat; 400 per JSON malformat / data invàlida / sense `date`; 404 per parell desconegut; 409 per parell ja marcat; els errors no toquen mai el fitxer de dades; escriptura atòmica amb fitxer temporal + `rename`).
   - **Lògica**: `markDelivery(data, studentId, practiceId, date)` i `isValidDate` a `webs/lliuraments.js`; retorna un document **nou** (mai muta l'entrada) o `{ok:false, status, error}`.
   - **Pàgina**: les cel·les pendents ara són clicables i mostren un selector de data `Data de lliurament` amb els botons `Desa` i `Cancel·la`; en desar, la pàgina es torna a dibuixar des de la resposta de l'API (cel·la `Lliurat`/`Tard` + data, i es recompten els totals per alumne i per pràctica). Només `textContent`.
3. El **reviewer** ho ha validat: **`npm test` en verd, 25/25** (els 15 de la T01 + 10 nous: 5 de lògica per a `markDelivery` i 5 de l'API per a la ruta `PUT`) i els quatre criteris d'acceptació, tots OK, sense regressions.
4. L'orchestrator ha marcat la T02 `[done]`, ha alliberat la T03 (ara `[ready]`, perquè la seva dependència —la T02— ja és feta) i n'ha fet **un sol commit** amb només els fitxers d'aquesta tasca (`server.js`, `webs/*`, `tests/*` i `PLAN.md`).

## Estat actual del repositori

| Fitxer / carpeta | Rol |
|---|---|
| `AGENTS.md` | documenta l'arnès (rols, comanda, skills, estructura, validació, idioma) |
| `package.json` | scripts `test` (`node --test`) i `start` (`node server.js`); sense dependències |
| `.agents/agents/` | `orchestrator.md`, `programmer.md`, `reviewer.md` (amb els permisos justos) |
| `.agents/commands/next-task.md` | la comanda que posa l'equip a fer una tasca |
| `.agents/skills/` | `code-review/SKILL.md` i `project-design/SKILL.md` |
| `tasks/` | `T01-read-only-table.md` (feta), `T02-mark-a-delivery.md` (feta), `T03-locked-cells-and-undo.md` (pendent) |
| `server.js` | servidor de fitxers estàtics + rutes `/api` (Node built-ins) |
| `webs/` | `index.html`, `styles.css`, `main.js` (DOM) i `lliuraments.js` (lògica pura) |
| `tests/` | `lliuraments.test.mjs` (14 proves) i `api.test.mjs` (11 proves) — 25/25 en verd |
| `data/lliuraments.json` | les dades, que cap test modifica |

A `PLAN.md`, la T01 i la T02 són `[done]` i la T03 és `[ready]` (depèn de la T02, ara feta).

## Commits d'aquesta sessió

- **`0883a00`** — *"T01: Read-only table served from disk"* — fruit d'executar `/next-task`: conté l'arnès (`AGENTS.md`, `.agents/`, `package.json`, `tasks/`, `tests/`, `webs/`, `server.js`) i marca la T01 com a feta amb `npm test` en verd (15/15).
- **`7a8a22f`** — *"T02: Mark a delivery"* — fruit d'un segon `/next-task`: afegeix la ruta `PUT /api/deliveries/...`, la funció `markDelivery` i la cel·la editable, amb `npm test` en verd (25/25).

L'aplicació queda **a mitges, expressament**: ja arrenca, mostra la taula d'alumnes × pràctiques i ara **ja es pot marcar un lliurament** clicant una cel·la. El que encara no hi és és el bloqueig de cel·les i desfer (T03), que es resoldrà a la sessió de bucles agèntics amb `/next-task`.
