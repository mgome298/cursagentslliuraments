# Resum de l'Activitat 4 — Lliuraments

Nota per l'Albert: Aquest fitxer és un resum generat des del propi opencode.

Aquesta sessió construeix un **programa independent de línia d'ordres** dins la carpeta `cli/` que consulta les dades de lliuraments (`data/lliuraments.json`) a través d'un model de llenguatge amb **function calling** (tool calling). És un programa autònom, separat de l'aplicació web: Node.js 20 o superior, mòduls ES, **sense dependències** i sense servidor web. El punt de partida era el de la sessió anterior: l'aplicació web acabada (les sis tasques T01–T06 fetes, 62/62 proves en verd) i el mètode SDD documentat.

## 1. Objectiu i marc

L'objectiu era demostrar un patró d'agent bàsic: un model que **no accedeix directament a les dades**, sinó que **demana funcions** (function calling) per consultar-les. El programa rep una pregunta en llenguatge natural, el model decideix quines eines cridar, s'executen contra el fitxer de dades i els resultats es tornen al model fins que produeix una resposta final en text.

Regles de disseny que s'han aplicat a tot el codi:

- **Tot en anglès**: codi, noms de funcions i variables, comentaris i logs. L'únic català és el text que veu l'usuari a la resposta del model.
- Les eines **només llegeixen** `data/lliuraments.json` amb `readFileSync`, amb la ruta calculada des de `import.meta.url` (no des del directori actual), el **re-llegeixen a cada crida** i **mai no l'escriuen**.
- Cap eina **llança mai una excepció**: qualsevol error es retorna com a `{ error: "missatge" }`. Cada eina rep un objecte d'arguments únic i retorna un objecte serialitzable en JSON.
- `cli/settings.env` queda **ignorat per git**; `cli/settings.env.example` **no** (és la plantilla versionada).

## 2. Les eines: `cli/src/tools.js`

Tres funcions pures sobre les dades, més el registre i les definicions per a l'API de chat completions:

- **`get_student_by_name({ name })`** — cerca un alumne pel **nom de pila**, ignorant majúscules i accents (normalitza amb `toLowerCase()` + `normalize("NFD")` + esborrat de diacrítics, i compara només la primera paraula del nom complet). Retorna l'alumne o `{ error: "student not found" }`.
- **`get_student_summary({ studentId })`** — compta quantes pràctiques ha lliurat un alumne **a temps**, **tard** i **pendents**. Les dates es comparen com a cadenes ISO (`delivery.date > practice.dueDate`), vàlid per a `AAAA-MM-DD`. Retorna `{ studentId, delivered, late, pending }`.
- **`get_pending_practices({ studentId })`** — llista les pràctiques que l'alumne encara no ha lliurat. Retorna `{ studentId, practices }`.

A més, `TOOLS` (mapa nom → funció, per executar-les) i `TOOL_DEFINITIONS` (array en el format d'OpenCode/OpenAI per a function calling, amb `parameters` i `required` per eina). Totes validen l'entrada i capturen qualsevol error en un `{ error }`.

## 3. La configuració: `cli/settings.env`

`cli/src/app.js` carrega `cli/settings.env` (resolt des de `import.meta.url`) amb una funció `loadEnvSettings()` que emmagatzema cada parell `VARIABLE=valor` a `process.env`, ignora línies buides i comentaris i lleva les cometes voltant dels valors. Les variables són `OPENAI_BASE_URL`, `OPENAI_API_KEY`, `OPENAI_MODEL`, `TEMPERATURE` i `MAX_TOKENS`. `llm.js` les llegeix **en el moment de la crida** (no en carregar el mòdul), perquè `app.js` carrega el fitxer després que els imports s'executin.

## 4. El client del model: `cli/src/llm.js`

`callModel(messages)` fa un `POST` a `OPENAI_BASE_URL` (que ja és l'endpoint complet, per exemple `.../v1/chat/completions`; **no s'hi afegeix cap camí**), amb el cos `{ model, messages, tools, tool_choice: "auto", temperature, max_tokens }`. Afegeix la capçalera `Authorization: Bearer <clau>` **només si hi ha clau**. Valida que `OPENAI_BASE_URL` i `OPENAI_MODEL` estiguin definits, registra `REQUEST SENT TO MODEL`, `MODEL RESPONSE` i `FINISH REASON`, i retorna `data.choices[0].message`.

## 5. El bucle de function calling: `cli/src/app.js`

El cor de la sessió. `app.js`:

1. Llegeix la pregunta de la línia d'ordres (`process.argv.slice(2).join(" ")`); si és buida, mostra `Usage: npm start -- "question"` i surt amb codi 1.
2. Construeix `messages` amb el missatge de sistema (que ordena respondre en l'idioma de l'usuari i no inventar dades) i la pregunta de l'usuari.
3. Bucle (com a màxim **5 crides al model**): crida `callModel(messages)`; si la resposta té `tool_calls`, afegeix el missatge de l'assistant **una sola vegada** (tal com ha arribat), executa cada crida i afegeix `{ role: "tool", tool_call_id: <id>, content: JSON.stringify(result) }`; torna al pas 3.
4. La primera resposta **sense** `tool_calls` és la resposta final: la mostra i acaba. Si no té text (content buit o null), mostra `EMPTY MODEL RESPONSE: no text and no tool calls. If FINISH REASON is length, raise MAX_TOKENS.` i acaba. Si s'assoleix el límit de 5 crides, mostra un error i surt.

Els logs del bucle són: `USER MESSAGE`, `REQUEST SENT TO MODEL`, `MODEL RESPONSE`, `FINISH REASON`, `TOOL CALL DETECTED`, `FUNCTION EXECUTED`, `TOOL RESULT SENT BACK TO MODEL` i `FINAL MODEL RESPONSE`. Tot el codi cap a un **sol bucle** a `app.js`, sense fitxers nous.

## 6. Execució de punta a punta

Amb un model local (Ollama, `lfm3:1.7b-q4_K_M`), la pregunta `Quantes pràctiques té pendents Anna?` s'ha resolt en **3 crides al model** (sota el límit de 5):

1. El model demana `get_student_by_name({ name: "Anna" })` → retorna l'alumne (id 1) → el resultat es torna al model.
2. Amb el resultat al context, demana `get_student_summary({ studentId: 1 })` → `{ delivered: 3, late: 0, pending: 0 }` → es torna al model.
3. Ja no demana eines i respon en català: **«Anna té 0 pràctiques pendents.»** → `FINAL MODEL RESPONSE`, `FINISH REASON: stop`, codi de sortida 0.

La resposta és correcta segons les dades: Anna va lliurar les 3 pràctiques dins del termini. El model ha seguit la instrucció del missatge de sistema de respondre en l'idioma de l'usuari.

## 7. Incidències i lliçons (d'interès pedagògic)

**1. Un 401 no és un error de codi, és de configuració.** En provar d'enviar la petició al proxy IETI (`agents.ieti.site`), el model va respondre **401 "Missing Authorization bearer token"** perquè `OPENAI_API_KEY` era buida a `settings.env` i, per tant, `llm.js` ometia la capçalera `Authorization`. El cos de la petició era correcte. Es va resolt apuntant `settings.env` a un **Ollama local** (que no requereix clau). La lliçó: cal llegir bé l'estat HTTP — un 401 apunta a una credencial absent, no a una petició mal formada; i el codi ja estava preparat (la capçalera només s'afegeix si hi ha clau).

**2. El contracte d'error s'ha de complir exactament.** En un primer moment, quan `JSON.parse` dels arguments fallava, el codi assignava `{ error: "invalid JSON arguments" }` a `args` i **cridava igualment l'eina**, la qual cosa produïa un error diferent (`"studentId must be an integer"`) i perdia el missatge previst. Es va corregir perquè, si el parsing falla, el resultat sigui directament `{ error: "invalid JSON arguments" }` **sense cridar l'eina**. La lliçó: un camí alternatiu que encara executa l'eina pot emmascarar l'error real; el missatge d'error ha de coincidir amb el contracte.

**3. Validar branques sense el servei extern.** Com que la clau era buida i no es podia provar la branca de `tool_calls` amb el model real, la lògica es va verificar de manera aïllada amb missatges simulats (crida vàlida, arguments JSON invàlids, funció desconeguda i sense tool calls). La lliçó: es poden validar branques de lògica independentment del servei extern, i després confirmar-ho de punta a punta quan hi ha un backend disponible.

**4. Un sol bucle, cap fitxer nou.** El bucle complet es va resoldre amb un únic bucle a `app.js` i sense crear fitxers addicionals, com demanava l'enunciat. La senzillesa forma part del requisit.

## 8. Documentació

- **`cli/README.md`**: com executar el programa (`cd cli && npm start`) i, nou, la secció **"Ask a question"** amb `npm start -- "question"` i l'explicació del `--` que separa els arguments de npm dels del programa.
- **`AGENTS.md`** (posat al dia, canvis mínims): s'hi han afegit les entrades de l'estructura que faltaven — la carpeta `cli/` (el programa de function calling, amb el seu `package.json`, `src/app.js`, `src/llm.js` i `src/tools.js`, lectura només de les dades i configuració amb `settings.env`) i el `.gitignore` arrel (regla `*.env`). També s'hi ha afegit la nota que el CLI llegeix `data/lliuraments.json` només per lectura. La resta del document (arnès, agents, skills, comandes, validació i llenguatge) continua sent certa i no s'ha tocat.

## 9. Git

- **`d0c3a03`** — *up to step 3*: base del CLI (`.gitignore`, `cli/README.md`, `cli/package.json`, `cli/settings.env.example`, `cli/src/app.js` amb les proves directes de les eines i `cli/src/tools.js`).
- **`01c2b52`** — *up to step 4*: afegeix el missatge de sistema i la conversa `messages` a `app.js` (encara sense cridar el model).
- **`3fd071a`** — *up to step 7*: afegeix `cli/src/llm.js` (`callModel`) i reescriu `app.js` per cridar el model una vegada i executar els `tool_calls` (encara no torna els resultats al model). Inclou, per error, el fitxer `cli/.settings.env.un~` (un fitxer d'undo del Vim).
- **Canvis encara sense commitejar**: el bucle complet de function calling a `cli/src/app.js`, la secció "Ask a question" de `cli/README.md`, l'actualització d'`AGENTS.md` i una captura nova a `screenshots/`.

## Estat actual del repositori

| Fitxer / carpeta | Rol |
|---|---|
| `cli/package.json` | programa CLI independent; script `start` → `node ./src/app.js`; sense dependències |
| `cli/src/app.js` | punt d'entrada: carrega `settings.env`, llegeix la pregunta i executa el bucle de function calling |
| `cli/src/llm.js` | `callModel(messages)`: POST al model, logs i retorn del missatge de l'assistant |
| `cli/src/tools.js` | les tres eines de lectura, el registre `TOOLS` i `TOOL_DEFINITIONS` |
| `cli/settings.env` | configuració (ignorat per git); `cli/settings.env.example` és la plantilla versionada |
| `cli/README.md` | com executar el CLI i com fer una pregunta |
| `.gitignore` | regla `*.env` (a l'arrel) |
| `data/lliuraments.json` | les dades, que el CLI llegeix només per lectura |

El CLI queda **funcional de punta a punta** amb un model local: rep una pregunta, el model demana les eines que cal, s'executen contra les dades i el model respon en l'idioma de l'usuari. L'aplicació web de les sessions anteriors no s'ha tocat. Queda pendent de commitejar el bucle final, la documentació i la captura, i valorar si cal treure de git el fitxer `cli/.settings.env.un~` (afegit per error al commit *up to step 7*).