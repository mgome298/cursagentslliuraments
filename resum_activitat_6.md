# Resum de l'Activitat 6 — Lliuraments

Nota per l'Albert: Aquest fitxer és un resum generat des del propi opencode. L'Activitat 6 està **completa**: els 4 passos de l'enunciat de la T6 s'han fet. Aquest resum recull tot el recorregut.

Aquesta sessió publica el resum per alumne en un full de càlcul de Google amb els MCP de Google Drive i Google Sheets, comparteix el full amb el professor i deixa `AGENTS.md` al dia. El punt de partida era el de la sessió anterior: l'Activitat 5 tancada (etiqueta `t5`), amb l'aplicació web, el CLI i l'MCP `deliveries` enllestits.

## On som

| Pas | Contingut | Estat |
|---|---|---|
| 1 | Crear i omplir el full «Lliuraments» | Fet (enllaç avall) |
| 2 | Compartir el full amb el professor (només lectura) | Fet manualment a la UI de Drive |
| 3 | Actualitzar `AGENTS.md` | Fet |
| 4 | Commit, etiqueta `t6` i push | Fet |

## Pas 1 · El full «Lliuraments»

Creat amb l'MCP de Google Drive (tipus `application/vnd.google-apps.spreadsheet`) i omplert amb l'MCP de Google Sheets (`update_values` sobre `A1:D6`, 24 cel·les). Les dades es van llegir de `data/lliuraments.json` i els estats es van derivar amb la mateixa regla que l'aplicació: lliurament amb `date <= dueDate` → dins del termini; `date > dueDate` → tard; sense lliurament → pendent.

- **Fila 1 (capçalera)**: Alumne, Lliurades, Tard, Pendents. Alumnes des de la fila 2.
- **Enllaç**: <https://docs.google.com/spreadsheets/d/19xVn_VGXxWiWyZfs0VQBDEoGaCM4h1Uj3kveQ0izt7Y/edit>

| Alumne | Lliurades | Tard | Pendents |
|---|---|---|---|
| Anna García Obregón | 3 | 0 | 0 |
| Marc Puig | 0 | 2 | 1 |
| Laia Ferrer | 2 | 0 | 1 |
| Iván Soto | 0 | 1 | 2 |
| Nora Bosch | 1 | 2 | 0 |

Comprovació feta sobre una fila: la de Marc Puig (pràctica 1 lliurada el 2026-10-21 i la 2 el 2026-11-12, totes dues fora de termini; la 3 sense lliurar) coincideix amb `data/lliuraments.json`.

## Pas 2 · Compartir el full amb el professor

L'enunciat demana compartir el full amb el professor (només lectura) amb el botó «Comparteix». S'ha provat d'automatitzar-ho i no ha estat possible per API:

- L'MCP de Google Drive **no té cap eina per crear permisos**: només `get_file_permissions` (llegir), `create_file` i `update_file` (metadades). Cap eina de compartició.
- S'ha provat el navegador Playwright: no té sessió de Google iniciada i en obrir el full redirigeix a la pàgina d'inici de sessió.
- El correu del professor s'ha trobat amb l'MCP de Gmail cercant als missatges recents: **apalaci8@xtec.cat** (Albert Palacios Jimenez, remitent dels fils del curs).
- Decisió presa amb l'usuari: **compartició manual** a la UI de Google Drive (botó «Comparteix», rol de lector). Enviar un correu amb l'enllaç no serviria de res sense permís.

## Pas 3 · Actualitzar `AGENTS.md`

Revisat `AGENTS.md` comparant-lo amb l'estat real del projecte (carpetes, arnès de `.agents/`, `opencode.json`, `package.json` i els fitxers nous que encara no són a git). Tot el que deia continua sent cert; només hi faltaven dues coses d'aquesta tasca:

- **`## Project structure`**: nova entrada `.playwright-mcp/` — els artefactes que escriu l'MCP de Playwright (logs de consola i snapshots de pàgina). És l'únic directori nou que no és a git: té el seu propi `.gitignore` amb `*`, per tant res del seu interior entra mai al repositori.
- **`## MCPs`**: entrada nova per als **MCP de Google Drive i Google Sheets** (configurats globalment), amb el full «Lliuraments» que fa servir el projecte i la nota que l'MCP de Drive pot llegir permisos però no en pot crear, de manera que compartir un fitxer amb un usuari s'ha de fer manualment a la UI de Drive. També s'hi ha afegit que els artefactes del Playwright van a `.playwright-mcp/`.

A la secció `# MCPs` hi surten, doncs, els MCP de Google, que estan configurats de manera global i quin full fa servir el projecte, com demana l'enunciat. `npm test` continua passant (**66/66**).

## Pas 4 · Commit, etiqueta `t6` i push

Commit de tots els canvis de l'Activitat 6 (`resum_activitat_6.md`, `AGENTS.md` i la secció `## Activity 6 progress` de `PLAN.md`), creació de l'etiqueta `t6` i push de `main` i de les etiquetes.

Com assenyala l'enunciat, al repositori no hi ha res de Google: els MCP són a la configuració global d'OpenCode i les credencials a `~/.secrets/`. Del pas guiat, al repositori només hi queden les línies d'`AGENTS.md` i aquest resum.

**Lliurable:** enllaç al [full](https://docs.google.com/spreadsheets/d/19xVn_VGXxWiWyZfs0VQBDEoGaCM4h1Uj3kveQ0izt7Y/edit) i enllaç a l'[etiqueta `t6`](https://github.com/mgome298/cursagentslliuraments/tree/t6) de `lliuraments`, amb `AGENTS.md` actualitzat i els MCP de Google a la secció `# MCPs`.

## Incidències i lliçons

**1. L'MCP de Drive no pot crear permisos.** L'enunciat demana compartir el full, però el catàleg d'eines del MCP de Google Drive només inclou lectura de permisos i gestió de fitxers i metadades. Lliçó: abans de prometre automatització, cal revisar quines eines té realment l'MCP; quan falten, la sortida és la UI (o demanar a l'usuari que comparteixi manualment).

**2. El navegador Playwright no té sessió de Google.** En obrir el full, redirigeix a l'inici de sessió. Lliçó: els MCP de Google i el navegador són identitats diferents; que un MCP estigui autenticat no vol dir que el navegador ho estigui.

**3. El correu del professor s'ha trobat amb l'MCP de Gmail.** En lloc de demanar-lo, una cerca als fils recents (`Albert Palacios`) ha donat `apalaci8@xtec.cat` amb certesa (diversos missatges del curs). Lliçó: els MCP de Google es complementen — Gmail per trobar dades de contacte, Drive/Sheets per publicar.

**4. L'únic fitxer nou fora de git és `.playwright-mcp/`.** Els artefactes del Playwright (logs i snapshots) queden fora del control de versions gràcies al `.gitignore` propi del directori. `git status` net; cap secret a prop de git (`cli/settings.env` i `*.env.un~` ignorats).

## Estat actual del repositori

| Fitxer / carpeta | Estat |
|---|---|
| `PLAN.md` | T01–T07 `[done]`; seccions `## Activity 5 progress` i `## Activity 6 progress` marcades com a fetes |
| `AGENTS.md` | Secció `## MCPs` amb GitHub, Playwright, Google Drive/Sheets i `deliveries`; estructura amb `.playwright-mcp/` |
| `resum_activitat_6.md` | Aquest resum |
| `tests/` | 66/66 proves en verd (sense canvis de codi en aquesta activitat) |
| `.playwright-mcp/` | Artefactes del Playwright, autoidignorats (fora de git) |
| Full «Lliuraments» (Google Drive) | Creat i omplert; compartit manualment amb el professor com a lector |

`main` i `origin/main` queden sincronitzats amb l'etiqueta `t6` que marca el tancament de l'Activitat 6.