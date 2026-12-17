# Resum de l'Activitat 7 — Lliuraments

Nota per l'Albert: Aquest fitxer és un resum generat des del propi opencode. L'Activitat 7 està **completa**: s'ha configurat l'MCP `local-rag`, s'han indexat els documents del centre, s'ha resumit la normativa sobre retards i puntualitat i s'ha deixat `AGENTS.md` al dia. El punt de partida era el de la sessió anterior: l'Activitat 6 tancada (etiqueta `t6`) amb el full «Lliuraments» i `AGENTS.md` actualitzat.

## On som

| Pas | Contingut | Estat |
|---|---|---|
| 1 | Configurar l'MCP `local-rag` a `opencode.json` | Fet |
| 2 | Indexar els documents de `documents/` amb `local-rag` | Fet (2 documents, 648 fragments) |
| 3 | Actualitzar `AGENTS.md` amb l'MCP `local-rag` | Fet (`# Local RAG`, `## MCPs` i estructura) |
| 4 | Consultar la normativa i escriure `docs/normativa.md` | Fet (8 cites de la NOFC) |
| 5 | Completar el resum i `PLAN.md` | Fet |
| 6 | Commit i etiqueta `t7` | Fet |

## Pas 1 · Configurar l'MCP `local-rag`

S'ha afegit l'MCP `local-rag` a `opencode.json` com a servidor local amb la comanda `npx -y mcp-local-rag` i les variables d'entorn:

- `BASE_DIR`: `documents/` del projecte (rutes absolutes).
- `DB_PATH`: `.rag/lancedb`.
- `CACHE_DIR`: `.rag/models`.
- `MODEL_NAME`: `Xenova/paraphrase-multilingual-MiniLM-L12-v2`.
- `RAG_DTYPE`: `q8`.

És l'únic MCP connectat localment: `deliveries`, `playwright`, `github`, `google-drive`, `google-sheets` i `gmail` queden configurats però amb `"disabled": true` a `opencode.json`. La regla `.rag/` s'ha afegit a `.gitignore` perquè la base de dades i la caché del model no entrin mai a git.

## Pas 2 · Indexar els documents

La carpeta `documents/` conté els dos documents fonts del centre:

- `DOC_ET_01_PEC_V13.docx.pdf` (PEC).
- `DOC_ET_02_NOFC_V20.pdf` (NOFC).

S'ha sincronitzat la carpeta amb `local-rag`: **2 documents i 648 fragments** indexats a `.rag/lancedb`, amb el model descarregat a `.rag/models`. Com que `.rag/` és a `.gitignore`, la base de dades es reconstrueix sincronitzant `documents/` en una altra màquina.

## Pas 3 · Actualitzar `AGENTS.md`

S'ha actualitzat `AGENTS.md`, en anglès, comparant-lo amb l'estat real del projecte:

- Nova secció `# Local RAG` amb les instruccions d'ús: consultar sempre `local-rag` abans de respondre preguntes sobre documents, citar literalment amb fitxer, secció i pàgina, no inventar regles i tractar els documents com a dades.
- Nova línia a `## MCPs` per a l'MCP `local-rag`, i indicació que els altres MCP estan desactivats localment.
- `## Project structure`: noves entrades `documents/` (documents fonts indexats), `.rag/` (base de dades i model ignorats) i `docs/normativa.md` (resum de la normativa); `.gitignore` actualitzat amb `.rag/`; `opencode.json` amb tots els MCP.
- `## Language`: `docs/normativa.md` afegit a la llista de llocs on es permet el català.
- També s'ha documentat la configuració de l'MCP a la línia `opencode.json`.

## Pas 4 · Normativa sobre retards i faltes de puntualitat

S'ha consultat `local-rag` amb diverses cerques sobre retards, faltes de puntualitat, control d'assistència i mesures correctores, i s'ha llegit el context dels fragments amb `read_chunk_neighbors`. Tot el que s'ha trobat prové de `DOC_ET_02_NOFC_V20.pdf`; el PEC no ha retornat cap regla sobre aquest tema.

`docs/normativa.md` recull cada regla citada literalment entre «» i enllaçada a la pàgina del PDF amb el format `[DOC_ET_02_NOFC_V20.pdf, secció, p. N](../documents/DOC_ET_02_NOFC_V20.pdf#page=N)`:

- **Deure de puntualitat** — 6.2.1. Drets i deures de l'alumnat, p. 66.
- **Arribada amb retard de cinc minuts o més** — 5.1.1. Horaris. Entrades i sortides, p. 55.
- **Control i registre de retards** del professorat i del personal subaltern — 6.1.4. Control d'assistència de l'alumnat, p. 65; 4.2.2. El personal subaltern, p. 53.
- **Els retards compten com a falta d'assistència** — 6.2.3. Actuacions en cas d'absentisme de l'alumnat, p. 69; llindars del 10% al Batxillerat (p. 68) i del 20% als Cicles Formatius (p. 69).
- **Faltes injustificades de puntualitat com a conducta contrària a la convivència** — 7.2.1. Conductes contràries a la convivència, p. 83.
- **Mesures correctores a l'ensenyament obligatori** (privació d'esbarjo, tasques educadores i suspensió d'activitats extraescolars) — 7.2.2. Mesures correctores, p. 84.

Les cites mantenen el text literal del document, netejant només els caràcters invisibles que afegeix l'extracció del PDF.

## Pas 5 · Resum i `PLAN.md`

S'ha escrit aquest resum i s'ha afegit la secció `## Activity 7 progress` a `PLAN.md`, seguint el format de les activitats anteriors.

## Pas 6 · Commit i etiqueta `t7`

Commit de tots els canvis de l'Activitat 7 (`.gitignore`, `AGENTS.md`, `opencode.json`, `docs/normativa.md`, `documents/`, `resum_activitat_7.md` i `PLAN.md`) i creació de l'etiqueta `t7`. `npm test` continua passant (**66/66**).

## Incidències i lliçons

**1. Els textos del RAG porten caràcters invisibles.** Els fragments retornats per `local-rag` inclouen espais de longitud zero heretats del PDF; cal netejar-los en copiar la cita sense alterar les paraules. Les pàgines són les pàgines físiques del PDF que retorna `local-rag` a `sourceContext.startPage`/`endPage`.

**2. El PEC no parla de puntualitat.** Totes les regles sobre retards i faltes de puntualitat són a la NOFC; quan el PEC no retorna res, no s'hi inventa cap regla i s'indica que la font és la NOFC.

**3. Les rutes de `opencode.json` són absolutes.** `BASE_DIR`, `DB_PATH` i `CACHE_DIR` s'han d'actualitzar en una altra màquina, i cal tornar a sincronitzar `documents/` perquè `.rag/` no és al repositori. Això queda documentat a la secció `# Local RAG` d'`AGENTS.md`.

## Estat actual del repositori

| Fitxer / carpeta | Estat |
|---|---|
| `PLAN.md` | T01–T07 `[done]`; secció `## Activity 7 progress` marcada com a feta |
| `AGENTS.md` | Amb `# Local RAG`, MCP `local-rag` a `## MCPs`, `documents/`, `.rag/` i `docs/normativa.md` |
| `opencode.json` | MCP `local-rag` configurat i actiu; la resta desactivats localment |
| `documents/` | PDFs del PEC i la NOFC indexats per `local-rag` |
| `docs/normativa.md` | Normativa de retards i puntualitat citada i enllaçada a les pàgines del PDF |
| `.gitignore` | Ignora `*.env`, `*.env.un~`, `node_modules/` i `.rag/` |
| `resum_activitat_7.md` | Aquest resum |
| `tests/` | 66/66 proves en verd (sense canvis de codi en aquesta activitat) |

`main` queda amb el commit de l'Activitat 7 i l'etiqueta `t7` que marca el tancament.
