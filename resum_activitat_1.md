# Resum de l'Activitat 1 — Lliuraments

Nota per l'Albert: Aquest fitxer és un resum generat des del propi opencode

Resum de tots els passos realitzats en aquesta sessió per preparar el projecte **Lliuraments**: una aplicació web perquè un docent porti el seguiment de les pràctiques del seu grup (taula alumne × pràctica amb estats lliurat a temps / lliurat tard / pendent, sense login, per a un sol usuari local).

## 1. Configuració d'OpenCode del projecte: `opencode.json`

S'ha creat `opencode.json` a l'arrel del projecte amb el contingut mínim següent:

- `"$schema": "https://opencode.ai/config.json"` per a validació i autocompletat a l'editor.
- `"default_agent": "build"`.
- Un apartat `permissions` amb una regla que **demana confirmació abans d'executar `git push`**:
  ```json
  { "action": "shell", "resource": "git push *", "effect": "ask" }
  ```

Notes:

- S'ha verificat contra la documentació V2 d'OpenCode que `permissions` és un **array de regles ordenades** amb el format `action`/`resource`/`effect` (el format antic V1 de claus globals està obsolet).
- No s'hi ha posat `model` ni configuració de proveïdors perquè ja són a la configuració global (`~/.config/opencode/opencode.json`); OpenCode fusiona la configuració de projecte amb la global, així que el model i el servidor IETI es conserven.

## 2. Pla d'implementació (`PLAN.md`)

S'ha elaborat el pla complet de l'aplicació, desat primer a `~/.opencode/plan/activitat1.3.plan.md` i després copiat, sense canvis, a `PLAN.md` a l'arrel del projecte. El pla conté:

- **Objectiu**: taula amb una fila per alumne i una columna per pràctica; cada cel·la indica lliurat a temps / tard / pendent. Marcar un lliurament el bloqueja (només es pot desfer amb un botó que demana confirmació). Gestió d'alumnes i pràctiques (afegir, canviar, esborrar). Totals per alumne (lliurades/tard/pendents) i per pràctica (% de lliurament i dies restants al límit).
- **Tecnologia**: HTML, CSS i JavaScript sense dependències ni pas de compilació; servidor Node amb només `node:http` i `node:fs` a `server.js` (arrel); web a `webs/`; dades a `data/lliuraments.json`; proves amb el runner natiu de Node (`node --test`); arrencada amb `npm start` a `http://localhost:3000`.
- **Model de dades**: tres llistes — `practices` (id, title, dueDate), `students` (id, name, group) i `deliveries` (studentId, practiceId, date). Ids enters autoincrementals; dates `AAAA-MM-DD`. L'estat **es deriva** (no s'emmagatzema): sense lliurament → pendent; `date <= dueDate` → a temps; `date > dueDate` → tard.
- **API JSON** sota `/api`: `GET /api/data`; `POST/PUT/DELETE /api/students[/:id]`; `POST/PUT/DELETE /api/practices[/:id]`; `PUT/DELETE /api/deliveries/:studentId/:practiceId`. Codis d'error 400/404/409 (lliurament bloquejat).
- **Estratègia de proves**: automàtiques per a la lògica pura (`test/summary.test.js` per a estats i recomptes; `test/store.test.js` per a persistència, ids, esborrat en cascada i fitxers temporals) i revisió manual (disseny, mòbil, accessibilitat, diàleg de confirmació, selector de data, fitxer de dades buit o editat a mà).
- **Sis funcionalitats en ordre de construcció**:
  1. Taula de només lectura servida des del fitxer de dades (servidor + taula, sense edició).
  2. Marcar un lliurament (clic a la cel·la, selector de data, estats verd/groc a l'instant).
  3. Cel·les bloquejades i desfer (bloqueig en marcat, botó "undo" amb confirmació).
  4. Gestió d'alumnes (afegir, reanomenar, esborrar amb cascada de lliuraments).
  5. Gestió de pràctiques (afegir, editar títol/data límit, esborrar amb cascada).
  6. Poliment mòbil i accessibilitat (columnes i capçalera fixos, scroll horitzontal, navegació per teclat, estats com a text per a lectors de pantalla).

## 3. Dades d'exemple: `data/lliuraments.json`

S'ha creat el fitxer de dades seguint el model del pla, amb dades inventades:

- **3 pràctiques**: *Variables and Types* (límit 2026-10-15), *Control Structures* (2026-11-05) i *Functions and Scope* (2026-12-15, encara oberta).
- **5 alumnes** (ids 1–5) amb nom i grup (2DAM i 2DAW).
- **11 lliuraments** amb dates `AAAA-MM-DD`, prou variats per cobrir tots els casos: lliuraments **a temps**, lliuraments **fora de termini** (p. ex. Marc Puig i Nora Bosch), lliuraments **justos al límit** (la data límit compta com a a temps) i **pendents** (inclosa la pràctica 3, que encara no ha vencut).

## 4. Versionat: commit, etiqueta i push

- **Commit** `840b17e` — *"Add project config, plan and seed data"* amb els tres fitxers nous (`opencode.json`, `PLAN.md`, `data/lliuraments.json`).
- **Etiqueta** `t1` creada sobre aquest commit (tag *lightweight*, no *annotated*).
- **Push** de `main` a `origin` (`github.com:mgome298/cursagentslliuraments`).

### Incidències resoltes (d'interès pedagògic)

**1. Clau SSH equivocada.** El primer push va fallar perquè l'SSH per defecte s'autenticava amb el compte `gatrenat`, que no té permisos d'escriptura al repositori. S'ha resolt fent servir l'host alias `mgome298.github.com` del `~/.ssh/config`, que empra la clau `id_ed25519_mgome298` (autenticada com a `mgome298`). Per a futurs pushs es pot fixar amb:

```
git remote set-url origin ssh://git@mgome298.github.com/mgome298/cursagentslliuraments.git
```

**2. L'etiqueta `t1` no es va pujar amb `--follow-tags`.** El primer push es va fer amb `git push --follow-tags`, que **només empeny tags *annotated***; com que `t1` era un tag *lightweight* (`git tag t1`), es va ignorar en silenci i el push va semblar correcte. L'error es va detectar després, quan l'enllaç de GitHub a l'etiqueta responia 404. S'ha resolt empenyent l'etiqueta explícitament:

```
git push origin refs/tags/t1
```

**Lliçons**:

- `--follow-tags` no és sinònim de "puja tots els tags": o bé s'usen tags *annotated* (`git tag -a`), o bé s'empenyen explícitament.
- Una comanda que té èxit no prova que hagi fet el que volíem: la verificació (`git ls-remote --tags origin`) és el que confirma l'estat del remot.
- La verificació també s'ha de llegir bé: el primer `grep t1` sobre la sortida combinada de dues ordres donava un fals positiu. Cal filtrar l'SHA del tag, no el nom de fitxer o línia que contingui "t1".

## Estat actual del repositori

| Fitxer | Rol |
|---|---|
| `README.md` | existent (no tocat en aquesta sessió) |
| `opencode.json` | configuració d'OpenCode del projecte (agent per defecte + permís de confirmació per a `git push`) |
| `PLAN.md` | pla d'implementació complet de l'aplicació |
| `data/lliuraments.json` | dades d'exemple per a desenvolupament i proves |

Tot commitat i etiquetat (`t1`) i enviat al remot. El pas següent previst és la implementació de les sis funcionalitats del pla, començant per la taula de només lectura.

**Enllaç a l'etiqueta `t1` al remot:** https://github.com/mgome298/cursagentslliuraments/releases/tag/t1
