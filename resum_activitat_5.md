# Resum de l'Activitat 5 — Lliuraments

Nota per l'Albert: Aquest fitxer és un resum generat des del propi opencode. L'Activitat 5 està **completa**: els 10 passos de l'enunciat de la T5 s'han fet. Aquest resum recull tot el recorregut.

Aquesta sessió fa el cicle complet d'una *issue* de GitHub amb l'MCP de GitHub, comprova la web amb l'MCP de Playwright i crea, prova i documenta l'MCP propi `deliveries`. El punt de partida era el de la sessió anterior: l'aplicació web amb les tasques T01–T06 fetes i el CLI de function calling a `cli/`.

## On som

| Pas | Contingut | Estat |
|---|---|---|
| 1 | Comprovació dels MCP i documentació a `AGENTS.md` | Fet |
| 2 | Crear la *issue* amb l'MCP de GitHub | Fet (issue #1) |
| 3 | Convertir la *issue* en la tasca T07 | Fet |
| 4 | Implementar la T07 amb `/next-task` | Fet (commit `206a3c5`) |
| 5 | Comprovar la web amb Playwright i desar la captura | Fet (`docs/captures/lliuraments.png`) |
| 6 | Comentar la *issue* amb el commit i tancar-la | Fet (#1 tancada com a *completed*) |
| 7 | Crear l'MCP propi `deliveries` | Fet (12/12 proves) |
| 8 | Provar l'MCP `deliveries` | Fet (cicle complet amb les dades reals) |
| 9 | Actualitzar `AGENTS.md` amb els MCP | Fet |
| 10 | Commit de tots els canvis, etiqueta `t5` i push | Fet |

## Pas 1 · MCPs documentats a `AGENTS.md`

S'ha afegit a `AGENTS.md`, en anglès, la secció `## MCPs`:

- **GitHub MCP**: configurat globalment; el token es llegeix de `~/.secrets/github-token` i no s'ha d'escriure mai a cap fitxer.
- **Playwright MCP**: disponible per inspeccionar, depurar i interactuar amb webs.

Els MCP són globals, però el projecte els documenta perquè l'agent sàpiga que els té. (El pas 9 va completar aquesta secció amb l'MCP `deliveries`.)

## Pas 2 · La *issue* #1

Creada amb l'MCP de GitHub al repositori `mgome298/cursagentslliuraments`, en català i amb criteris d'acceptació comprovables:

- **Títol**: «Filtrar la taula d'alumnes pel nom».
- **Enllaç**: <https://github.com/mgome298/cursagentslliuraments/issues/1>.

És l'única *issue* oberta del repositori en començar. No es va modificar el codi ni es va crear cap *pull request*.

## Pas 3 · La tasca T07

S'ha llegit la *issue* amb l'MCP de GitHub i s'ha redactat la tasca `tasks/T07-filter-students-by-name.md`, en anglès i amb la mateixa plantilla que T01–T06 (Depends on, Goal, Context, Do not, Acceptance criteria, Tests). A `Context` s'hi esmenta la *issue* #1.

- La tasca té una sola responsabilitat: un filtre visual per nom sobre les files d'alumnes.
- La lògica va a `webs/lliuraments.js` com a funció pura `filterStudentsByName(students, query)`.
- Es va afegir la línia `7:[ready]` a la secció `## Tasks` de `PLAN.md` (després el pas 4 la va passar a `[done]`).

## Pas 4 · Implementació de la T07 amb `/next-task`

La comanda `/next-task` ha implementat i validat la T07 amb un commit propi:

- **`webs/lliuraments.js`**: nova funció pura `filterStudentsByName(students, query)`. Retorna un array nou amb els alumnes el nom dels quals conté el text (subcadena, ignorant majúscules i minúscules), en l'ordre original; no muta l'entrada; una consulta buida, només amb espais o absent retorna tots els alumnes; no conté DOM ni `fetch`.
- **`webs/main.js`**: a la secció «Avaluació contínua», a sobre de la taula, hi ha el camp de text `Cerca d'alumnes` (`#student-filter`). En escriure, les files es filtren a l'instant sense recarregar la pàgina; si cap alumne coincideix, es mostra «Cap alumne coincideix amb el filtre». El filtre és només de vista: no fa cap petició a l'API ni canvia `data/lliuraments.json`, i els estats i percentatges es mantenen.
- **`webs/styles.css`**: estils del camp de cerca sense trencar la vista mòbil.
- **`tests/lliuraments.test.mjs`**: quatre proves noves per a `filterStudentsByName` (coincidència sense distingir majúscules sense mutar l'entrada, cap coincidència, consulta buida/amb espais/absent).
- **`tasks/T07-filter-students-by-name.md`** i la línia `7:[done]` de `PLAN.md`.

Resultat de `npm test`: **66/66 en verd** (les 62 anteriors + 4 de noves). El commit és **`206a3c5`** *"T07: Filter the students table by name"*.

## Pas 5 · La web vista amb Playwright

El port 3000 estava ocupat per un altre projecte, així que es va engegar temporalment l'aplicació al **port 3001** i es va obrir amb l'MCP de Playwright.

- S'ha escrit `Marc` al camp `Cerca d'alumnes` (`#student-filter`).
- La taula ha passat de 5 alumnes a mostrar només **Marc Puig** (2DAM).
- No s'ha modificat cap dada.
- S'ha desat la captura de pantalla de pàgina completa a **`docs/captures/lliuraments.png`** (PNG de 1010×1355), amb el filtre aplicat.
- El servidor temporal del port 3001 s'ha aturat després de la comprovació.

## Pas 6 · Tancament de la *issue* #1

S'ha afegit a la *issue* un comentari enllaçant el commit publicat i s'ha tancat com a completada:

- **Comentari**: «Implementada al commit [206a3c5](https://github.com/mgome298/cursagentslliuraments/commit/206a3c531ee4d0191ddb64b1b32711d94be3b24a) (`T07: Filter the students table by name`).» Enllaç: <https://github.com/mgome298/cursagentslliuraments/issues/1#issuecomment-7701085062>.
- **Estat de la *issue***: `closed`, motiu `completed` (<https://github.com/mgome298/cursagentslliuraments/issues/1>).

## Pas 7 · Crear l'MCP propi `deliveries`

Creat l'MCP a `.agents/mcp/deliveries/` seguint l'enunciat de la T5:

- **Fitxers**: `package.json`, `server.js`, `server.test.js` i `README.md`, en anglès i amb mòduls ES (`"type": "module"`).
- **Dependències**: només `@modelcontextprotocol/sdk` i `zod`.
- **Tres eines**: `list_pending` (paràmetre opcional `group`), `add_delivery` (`studentId`, `practiceId`, `date` `AAAA-MM-DD`) i `remove_delivery` (`studentId`, `practiceId`).
- **Validació**: `add_delivery` comprova alumne, pràctica, data real del calendari i que el lliurament no existeixi; `remove_delivery` comprova que el lliurament existeixi; tots els errors diuen què falla i no desen res. Desa amb sagnat de 2 espais.
- **Ruta de les dades**: `data/lliuraments.json` es resol des d'`import.meta.url` (no des del directori actual). La lògica està separada en funcions exportades que reben les dades com a paràmetre.
- **Proves**: `server.test.js` amb dades d'exemple i `"test": "node --test"`, sense llegir ni modificar el fitxer real.
- S'han executat `npm --prefix .agents/mcp/deliveries install` i `npm --prefix .agents/mcp/deliveries test`: **12/12 en verd**.
- Registrat a `opencode.json` com a MCP local amb `["node", ".agents/mcp/deliveries/server.js"]` sense tocar la resta de la configuració, i comprovat connectat.

## Pas 8 · Provar l'MCP `deliveries`

S'han fet servir les tres eines amb les dades reals, sense obrir ni editar `data/lliuraments.json` a mà:

1. `list_pending` (sense grup) ha llistat els alumnes amb les seves pràctiques pendents.
2. `add_delivery` per a **Marc Puig** (`studentId: 2`), pràctica *Functions and Scope* (`practiceId: 3`), data `2026-12-15`.
3. `list_pending` de nou: Marc Puig ja no té cap pràctica pendent (el lliurament ha desaparegut de la llista).
4. Error de data invàlida: `add_delivery` amb `2026-13-45` retorna **«Date must be a real calendar date in YYYY-MM-DD format.»** i no desa res.
5. `remove_delivery` per esborrar el lliurament de prova; `list_pending` final coincideix amb l'inicial (Marc Puig torna a tenir *Functions and Scope* com a pendent).

`npm test` de l'arrel continua passant (**66/66**) i les dades queden com estaven.

## Pas 9 · Actualitzar `AGENTS.md`

Actualitzat `AGENTS.md` perquè reflecteixi l'estat actual, en anglès i sense reescriure la resta:

- Secció `## MCPs` amb **GitHub**, **Playwright** i **`deliveries`** (ruta, registre a `opencode.json` i les tres eines).
- `## Project structure`: l'MCP `deliveries`, `docs/captures/`, el paper de l'MCP sobre `data/lliuraments.json` i la regla `node_modules/` del `.gitignore`.
- `## Validation`: la comanda `npm --prefix .agents/mcp/deliveries test`.
- Treurada la secció temporal `## Current activity`, ja que l'activitat ha acabat.

## Pas 10 · Commit, etiqueta `t5` i push

Commit de tots els canvis de l'Activitat 5 (i els pendents de l'Activitat 4), creació de l'etiqueta `t5` i push de `main` i de les etiquetes. Lliurable: l'etiqueta `t5` amb la *issue* creada, implementada i tancada, la tasca T07, la captura `docs/captures/lliuraments.png`, l'MCP `deliveries` i `AGENTS.md` actualitzat.

## Incidències i lliçons

**1. El commit no era a GitHub i un commit pendent incloïa un possible secret.** En intentar enllaçar el commit de la T07, la *issue* no el trobava perquè `main` estava 4 commits per davant d'`origin/main`; els commits eren els del CLI de l'Activitat 4 i el de la T07. A més, un d'ells (`3fd071a`, *up to step 7*) havia inclòs per error `cli/.settings.env.un~`, un fitxer de desfer de Vim que podia contenir la clau d'API. Es va resoldre, amb permís de l'usuari, reescrigint els commits pendents abans del primer push:

- S'ha tret `cli/.settings.env.un~` de l'índex i s'ha afegit la regla `*.env.un~` a `.gitignore` (el fitxer continua al disc local, però ja no el segueix git).
- El commit *up to step 7* ha passat de `3fd071a` a **`6d12b3d`**, i el de la T07 de `c9623e4` a **`206a3c5`**.
- S'ha fet push de `main` a `origin/main` (`cb6893c..206a3c5`) i el comentari de la *issue* enllaça el hash nou.

Lliçó: abans de fer push cal revisar què s'empeny (`git status`, `git log origin/main..HEAD`) i evitar commitejar fitxers temporals o d'editor que puguin contenir secrets; si encara no s'han publicat, reescriure'ls és més net que publicar-los.

**2. Un port ocupat no és un error de l'aplicació.** El port 3000 el tenia un altre projecte. En lloc de matar-lo, es va usar un port alternatiu per a la comprovació temporal amb Playwright i es va aturar el servidor temporal en acabar. L'aplicació continua servint a `http://localhost:3000` (o al port de `$PORT`) amb `npm start`.

**3. L'MCP `deliveries` va treure el salt de línia final de `data/lliuraments.json`.** En desar, l'MCP fa `JSON.stringify(data, null, 2)` sense salt de línia final, així que el cicle afegir/esborrer del pas 8 va deixar el fitxer sense el `\n` final (el contingut era idèntic). Es va restaurar amb `git checkout` perquè el fitxer de dades quedés byte a byte com a l'inici. Lliçó: si cal preservar el format original d'un fitxer, cal comprovar-ho després d'eines que el reescriuen.

## Estat actual del repositori

| Fitxer / carpeta | Estat |
|---|---|
| `PLAN.md` | T01–T07 `[done]`; secció `## Activity 5 progress` marcada com a feta (10/10) |
| `tasks/T07-filter-students-by-name.md` | Tasca de la *issue* #1, feta |
| `webs/lliuraments.js`, `webs/main.js`, `webs/styles.css` | Filtre per nom implementat i provat |
| `tests/lliuraments.test.mjs` | 66/66 proves en verd |
| `docs/captures/lliuraments.png` | Captura de Playwright amb el filtre «Marc» |
| `AGENTS.md` | Secció `## MCPs` amb GitHub, Playwright i `deliveries`; estructura i validació actualitzades; sense secció temporal |
| `.gitignore` | Ignora `*.env`, `*.env.un~` i `node_modules/` |
| `.agents/mcp/deliveries/` | MCP `deliveries` creat: `package.json`, `server.js`, `server.test.js`, `README.md`; 12/12 proves |
| `opencode.json` | Té registrat l'MCP local `deliveries` |
| `cli/` | Bucle complet de function calling i README (canvis de l'Activitat 4 inclosos en aquest commit) |

`main` i `origin/main` queden sincronitzats amb l'etiqueta `t5` que marca el tancament de l'Activitat 5.