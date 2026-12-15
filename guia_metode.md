# Guia: desenvolupar un projecte amb especificacions i agents

Aquest document descriu, pas a pas, el mètode amb què s'ha construït el projecte *Lliuraments*: un flux de treball en què les decisions, l'estat i les regles viuen en fitxers versionats, i on un agent no comença a escriure codi fins que la tasca que ha de fer està escrita i és comprovable.

És una guia **reutilitzable**: no parla de cap aplicació concreta, tret dels annexos A i B, que l'utilitzen com a exemple. Es pot llegir de dues maneres:

- **De consulta**: les fases (seccions 2 a 8), els fitxers del mètode (secció 9) i la llista de comprovació final (secció 10).
- **De lectura seguida**: l'annex B, que explica la mateixa història com un relat, sense detalls tècnics.

---

## 1. Principis

Set regles petites que sostenen tota la resta. Si una pràctica del dia a dia les contradiu, la pràctica és la que està malament.

1. **L'especificació va abans que el codi.** Una funcionalitat sense criteris d'acceptació no es pot validar; per tant, encara no existeix.
2. **Una tasca alhora.** Barrejar tasques fa impossible saber què ha trencat què.
3. **Revisar no és validar.** Llegir codi dona una opinió; executar les proves dona un fet.
4. **L'estat viu al tauler, no al cap de ningú.** Si no és en un fitxer versionat, no existeix per al cicle següent.
5. **Una informació, un fitxer.** Si dues coses expliquen el mateix, tard o d'hora es contradeuran.
6. **Un commit per tasca.** L'historial ha d'explicar què va passar i per què, no només que alguna cosa va canviar.
7. **Els documents es contrasten amb el codi.** Cap document no ha de descriure una realitat que el repositori no té.

---

## 2. Les fases

El treball s'organitza en **una fase de decisions prèvies** i **cinc fases de construcció**:

```
F0 Decisions → F1 Fonaments → F2 Arnès → F3 Cicles → F4 Bucle → F5 Tancament
```

| Fase | Objectiu | Artefacte principal | Criteri de feta |
|---|---|---|---|
| 0 | Entendre el problema i triar l'stack | Decisions escrites | Es pot explicar què es vol i com es comprovarà |
| 1 | Deixar el projecte en peu | Pla únic + dades d'exemple | Algú altre entén què es construeix i com |
| 2 | Fer possible el treball autònom | Agents, comandes, skills, proves, regles | Una tasca es pot fer de principi a fi |
| 3 | Construir funcionalitat a funcionalitat | Tasques fetes i cometudes | Totes les proves passen i el tauler és cert |
| 4 | Encadenar cicles (opcional) | Comanda de bucle | El bucle s'atura sol i informa |
| 5 | Deixar el projecte explicat | README, regles al dia, resum | Un desconegut el pot clonar, engegar i entendre |

La fase 4 és opcional: només val la pena si hi ha diverses tasques encadenades i el cicle individual ja funciona.

---

## 3. Fase 0 — Decisions prèvies

Abans d'escriure res, cal respondre unes quantes preguntes. Si no se sap respondre la primera i l'última, el projecte encara és massa difús.

### 3.1 El problema

- En una frase, quin és l'objectiu? *Exemple: «una eina per seguir els lliuraments d'una classe».*
- Qui l'utilitzarà i quants usuaris hi haurà alhora? *Exemple: «un de sol, el docent».*
- Com s'hi interactuarà: web, línia de comandes, escriptori, una combinació?
- Què queda explícitament **fora** de l'abast?
- Com sabrem que funciona? *Exemple: «puc marcar un lliurament i veure'l canviat sense recarregar».*

### 3.2 L'stack mínim

- En quin llenguatge o llenguatges?
- On s'executarà?
- Quines dependències calen de veritat? Com menys, millor.
- Com s'engega i com es proven les coses, amb un sol comandament cadascuna.
- Quin cost de manteniment s'està disposat a assumir?

### 3.3 Les dades i la interfície

- Quines entitats hi ha i com es relacionen?
- Què es desa i què es calcula quan calgui? *Exemple: no desar l'estat si es dedueix de dues dates.*
- Quines operacions existeixen (consultar, crear, editar, eliminar, desfer)?
- Què pot fallar i com es comunicarà?

### 3.4 Les proves

- Què es prova automàticament i què es revisa a mà?
- Quin és el criteri objectiu de «tot va bé»?

### 3.5 La definició de «fet»

Una tasca només està feta si **tots** els criteris d'acceptació es poden comprovar i **la suite completa** passa.

**Sortida:** decisions escrites, encara que sigui en un esborrany. La fase 1 les fixa al pla.

---

## 4. Fase 1 — Fonaments

### 4.1 Configurar l'entorn

- Configuració de l'eina: agent per defecte i permisos.
- Les accions destructives o públiques (publicar, esborrar, fer push) han de demanar confirmació.
- Cap secret ni dada personal al repositori.

### 4.2 Escriure el pla únic

Un sol fitxer, llegit de dalt a baix, amb:

- objectiu, abast i no-objectius;
- estructura de carpetes;
- model de dades;
- interfície o API;
- estratègia de proves;
- funcionalitats **en ordre de construcció**;
- decisions obertes.

### 4.3 Preparar dades d'exemple

- Amb el format exacte que farà servir l'aplicació.
- Prou variades per cobrir els casos normals i els límits.
- Cap dada personal real.
- Les proves en faran còpies temporals: mai les modificaran.

### 4.4 Primer lliurament versionat

- Commit inicial.
- Etiqueta de la fase.
- Push al remot.

**Criteri de feta:** una altra persona pot entendre què es vol construir i com, sense preguntar.

---

## 5. Fase 2 — Muntar l'arnès

Aquesta fase és la que fa que les sessions següents siguin autònomes i verificables. Sense ella, cada tasca depèn que algú recordi com es va fer l'anterior.

### 5.1 Crear l'estructura dels agents

- Una carpeta pròpia, separada del codi de l'aplicació.
- L'enllaç o la convenció que faci que l'eina la trobi.
- Escriure sempre a la carpeta real, mai a l'enllaç.

### 5.2 Definir els rols

- **Coordinador**: llegeix l'estat, delega, actualitza el tauler i fa els commits.
- **Implementador**: fa exactament una tasca, amb canvis petits.
- **Revisor**: comprova criteris i executa les proves; **no edita res**.

La separació més important és que **qui implementa no es valida a si mateix**.

### 5.3 Crear la comanda d'una sola tasca

1. Triar la tasca `[ready]` de número més baix.
2. Passar-la a `[in progress]`.
3. Delegar la implementació.
4. Passar-la a `[in review]`.
5. Validar.
6. Si tot passa → `[done]` i commit; si falla → tornar a `[ready]` amb el motiu escrit.

### 5.4 Escriure les skills o guies de qualitat

- Una de revisió tècnica: criteris, regressions, seguretat, simplicitat.
- Una de disseny o d'experiència d'usuari, si hi ha interfície.

Les skills no són codi: són **criteri explícit** perquè l'agent no hagi d'endevinar el nivell de qualitat.

### 5.5 Preparar la validació automàtica

- Scripts d'engegada i de proves.
- Proves de la lògica pura, sense servidor ni interfície.
- Proves d'integració de la interfície pública, amb dades temporals.
- Cap prova no ha de tocar les dades reals.

### 5.6 Escriure el document de regles

- Quan s'activa el flux de tasques i quan no.
- Rols, comandes i skills.
- Estructura del projecte.
- Regles de validació.
- Idioma del codi, dels documents i de la interfície.

### 5.7 Convertir les funcionalitats en especificacions

- Un fitxer per tasca, amb una plantilla fixa.
- Objectiu, context, què no s'ha de fer, criteris d'acceptació i proves.
- Criteris verificables llegint codi o executant proves.

### 5.8 Crear el tauler de tasques

- Ordre, dependències i estat.
- Estats clars: pendent, a punt, en curs, en revisió, feta.
- El tauler és l'única font de veritat de l'estat.

### 5.9 Fer un cicle pilot

- Una sola tasca de principi a fi.
- Comprovar que el flux funciona abans d'automatitzar-lo.
- Ajustar permisos, comandes i documents amb el que hagi fallat.

**Criteri de feta:** una tasca es pot implementar, revisar, validar i cometre sense intervenció manual fora del flux.

---

## 6. Fase 3 — Implementar per cicles

Per a cada tasca, sempre en aquest ordre:

1. **Seleccionar** la tasca a punt de número més baix.
2. **Implementar** només aquella tasca.
3. **Revisar** cada criteri d'acceptació.
4. **Validar** amb la suite completa, no només amb les proves noves.
5. **Tancar**: marcar com a feta i fer un commit que només contingui aquella tasca.
6. **Desbloquejar** les tasques pendents les dependències de les quals ja estiguin fetes.
7. **Aturar-se** i informar.

Regles del cicle:

- Una tasca a la vegada.
- Si falla la validació, la tasca torna a «a punt» amb el motiu escrit, i no es comet res.
- Un commit per tasca; mai barrejar canvis no relacionats.
- L'estat de les tasques només es canvia al tauler.
- Les especificacions no es toquen durant la implementació.

**Senyal d'alarma:** una tasca que no es pot validar vol dir que l'especificació és massa vaga o massa gran, no que calgui insistir-hi.

---

## 7. Fase 4 — Automatitzar el bucle (opcional)

Quan ja hi ha diverses tasques encadenades i el cicle pilot ha funcionat:

1. **Crear una comanda de bucle** que repeteixi el cicle d'una sola tasca.
2. **Definir les condicions d'aturada:** no queden tasques a punt, falla un cicle o s'arriba a un límit.
3. **Rellegir el tauler** abans i després de cada cicle.
4. **Fer un resum final:** fetes, fallides i pendents.

No cal automatitzar si el projecte només té una o dues tasques, o si les decisions necessiten revisió humana constant. **Automatitzar un flux que no funciona només fa els errors més ràpids.**

---

## 8. Fase 5 — Tancament i documentació

1. **Executar la suite completa** i confirmar que tot passa.
2. **Escriure el README** per a qui arriba nou:
   - què és i què es pot fer;
   - requisits;
   - com engegar-ho;
   - com executar les proves;
   - estructura de carpetes;
   - on es desen les dades i quin format tenen;
   - operacions o rutes disponibles;
   - limitacions i avisos d'ús.
3. **Sincronitzar el document de regles** amb el que existeix realment.
4. **Afegir captures o exemples** si ajuden a entendre el resultat.
5. **Fer l'últim commit, etiquetar la fase i fer push.**
6. **Escriure un resum de la sessió o activitat:** què s'ha fet, incidències, lliçons i estat final.

**Criteri de feta:** una persona aliena pot clonar el repositori, engegar-lo, provar-lo i entendre com s'ha construït.

---

## 9. Els fitxers del mètode

### 9.1 Per què existeixen

El mètode es basa en una idea: **l'estat i les regles del projecte han de viure en fitxers versionats**, no en la memòria de qui hi treballa ni en el context d'una sessió. Cada fitxer té una funció diferent i, si dos fitxers expliquen el mateix, tard o d'hora es contradiran.

Principi bàsic: **una dada, en un sol lloc**. Si una informació canvia, només s'ha d'actualitzar en un fitxer.

| Fitxer o carpeta | Funció principal | Quan es toca |
|---|---|---|
| Configuració de l'eina | Permisos i agent per defecte | Poques vegades |
| Document de regles | Regles del projecte i de l'arnès | Quan canvia el mètode o l'estructura |
| Pla i tauler | Pla del projecte i estat de les tasques | Al principi i a cada canvi d'estat |
| Fitxers d'agents | Rols, permisos i responsabilitats | En muntar l'arnès |
| Fitxers de comandes | Procediments d'una tasca i de bucle | En muntar l'arnès i en ajustar-lo |
| Fitxers de skills | Criteris de qualitat | Quan es detecta un buit o una regressió |
| Fitxers de tasques | Especificacions de cada tasca | En planificar; es congelen abans d'implementar |
| Fitxers de proves | Validació automàtica | Amb cada funcionalitat |
| Fitxer de dades d'exemple | Dades realistes per desenvolupar | Al principi |
| README | Guia per a qui arriba nou | Al tancament |
| Resums de sessió | Memòria del que s'ha fet | Al final de cada sessió |
| Captures o exemples | Referència visual | Opcional |

### 9.2 Configuració de l'eina

**Per a què serveix:** dir a l'eina com ha de comportar-se en aquest projecte.

**Ha de contenir:** l'agent per defecte i els permisos de les accions sensibles, especialment les que publiquen o modifiquen l'estat remot. Mai cap secret.

**Bones pràctiques:**

- Començar amb el mínim: no configurar permisos que encara no fan falta.
- Fer que les accions destructives o públiques demanin confirmació explícita.
- Revisar-la quan s'afegeixi una acció perillosa nova, no abans.
- No duplicar configuració global que ja viu a l'eina.

### 9.3 El document de regles (AGENTS.md)

**Per a què serveix:** és el contracte entre les persones i els agents. Diu què es pot fer, qui ho pot fer i com es valida.

**Ha de contenir:**

- Quan s'activa el flux de treball i quan no.
- Els rols i les seves responsabilitats.
- Les comandes disponibles.
- Les skills i quan s'han de carregar.
- L'estructura de carpetes.
- Les regles de validació.
- Les regles d'idioma.

**No hi ha de contenir** l'ordre de les tasques: això és al tauler.

**Bones pràctiques:**

- Escriure'l quan l'arnès ja existeix, no abans de saber com funcionarà.
- Fer canvis mínims i quirúrgics: no reescriure'l sencer per afegir una comanda.
- Contrastar cada afirmació amb el repositori abans de desar-lo.
- No duplicar les especificacions de les tasques ni l'estat del projecte.
- Actualitzar-lo quan es crea o es renombra una comanda, una skill o una carpeta.
- Si una regla no es pot verificar, no és una regla: és una intenció.

### 9.4 El pla i el tauler (PLAN.md)

**Per a què serveix:** primer, explicar què es vol construir; després, ser l'única font de veritat de l'ordre i l'estat de les tasques.

**Part de pla:**

- Objectiu i abast.
- No-objectius, si cal.
- Estructura de carpetes.
- Model de dades.
- Interfície o API.
- Estratègia de proves.
- Funcionalitats en ordre de construcció.
- Decisions obertes.

**Part de tauler:**

- Una línia per tasca, amb número, títol, fitxer i dependències.
- Un estat per tasca: pendent, a punt, en curs, en revisió, feta.
- Els motius de fallada, si n'hi ha, just sota la tasca afectada.

**Bones pràctiques:**

- Escriure'l abans d'implementar res.
- Mantenir el tauler curt: una línia per tasca.
- No posar-hi els detalls d'acceptació: això és a cada fitxer de tasca.
- No avançar l'estat de tasques que encara no s'han fet.
- Actualitzar-lo només quan l'estat canvia de veritat.
- Si una tasca falla, tornar-la a «a punt» amb el motiu escrit; no esborrar-la.
- Revisar-lo abans i després de cada cicle.

### 9.5 Fitxers d'agents

**Per a què serveixen:** definir rols separats, cadascun amb els permisos justos.

**Ha de contenir, per a cada rol:**

- Nom i descripció.
- Mode: primari o subagent.
- Permisos: què pot llegir, editar i executar.
- Responsabilitats concretes.
- Què **no** pot fer.
- Quina skill ha de carregar, si escau.

**Rols típics:** coordinador, implementador i revisor.

**Bones pràctiques:**

- Aplicar el mínim privilegi: primer denegar, després permetre només el que cal.
- No donar permisos d'edició al revisor.
- No deixar que l'implementador toqui el tauler ni les especificacions.
- Escriure instruccions curtes i verificables.
- Revisar els permisos quan canviï el flux de treball.

### 9.6 Fitxers de comandes

**Per a què serveixen:** desar un procediment repetible. Una comanda és un prompt estable, no una improvisació.

**Ha de contenir:**

- Capçalera amb descripció i agent responsable.
- Passos ordenats.
- Com triar la tasca.
- Quins canvis d'estat fa.
- Quan delega i a qui.
- Quan fa commit i amb quin criteri.
- Què passa si falla.
- On s'atura.

**La comanda de bucle, a més:**

- Ha de llegir la comanda d'una sola tasca en lloc de duplicar-ne les regles.
- Una tasca per cicle.
- Relectura del tauler abans i després de cada cicle.
- Condicions d'aturada: cap tasca a punt, fallada o límit.
- Resum final.

**Bones pràctiques:**

- Escriure primer la comanda d'una sola tasca i provar-la amb un cicle pilot.
- No automatitzar el bucle fins que el cicle individual funcioni.
- Fer explícites les condicions d'aturada.
- No duplicar regles entre comandes: referenciar-les.
- Si una comanda necessita moltes excepcions, el problema és el flux, no la comanda.

### 9.7 Fitxers de skills

**Per a què serveixen:** aportar criteri de qualitat que l'agent no pot endevinar. Són llistes de revisió, no codi.

**Han de contenir:**

- Una llista ordenada de comprovacions.
- Els errors típics de l'stack o del tipus de projecte.
- El nivell de qualitat esperat.
- Què no s'ha de fer.
- Exemples curts, si ajuden.

**Bones pràctiques:**

- Escriure-les a partir de problemes reals, no de teoria general.
- Assignar cada skill al rol que l'ha de carregar.
- Mantenir-les curtes i imperatives.
- Revisar-les quan una tasca falla per un criteri que hi faltava.
- No convertir-les en documentació del projecte: per a això ja hi ha el document de regles i el README.

### 9.8 Fitxers de tasques

**Per a què serveixen:** descriure una tasca de manera que es pugui implementar i validar sense ambigüitats.

**Han de contenir, amb una plantilla fixa:**

- **Objectiu**: què podrà fer l'usuari en acabar.
- **Context**: què ja existeix i què cal saber.
- **Què no s'ha de fer**: límits explícits per evitar que la tasca creixi.
- **Criteris d'acceptació**: entre tres i cinc, cadascun verificable llegint codi o executant proves.
- **Proves**: quines proves automàtiques o comprovacions manuals calen.
- **Dependències**, si en té.

**Bones pràctiques:**

- Una tasca = una porció vertical de valor, no una capa tècnica aïllada.
- Cada criteri ha de dir **què** s'espera i **com** es comprova.
- Incloure missatges, codis o comportaments exactes quan la comprovació ho requereixi.
- No posar-hi l'estat: l'estat és al tauler.
- Escriure les tasques en el moment de planificar, però congelar-les abans d'implementar.
- Si una tasca no cap en un cicle curt, dividir-la.
- No inventar tasques que no responguin a una funcionalitat del pla.

### 9.9 Fitxers de proves

**Per a què serveixen:** convertir els criteris d'acceptació en una comprovació objectiva i repetible.

**Han de contenir:**

- Proves de la lògica pura, sense interfície ni servidor.
- Proves d'integració de la interfície pública.
- Casos límit i camins d'error.
- Dades temporals, mai les dades reals.

**Bones pràctiques:**

- Un sol comandament ha d'executar tota la suite.
- Cap prova no ha de modificar les dades reals.
- Afegir proves amb cada funcionalitat, no al final.
- No debilitar proves existents per fer passar una tasca.
- Provar comportament, no detalls interns.
- Si una tasca no afegeix proves, ha de demostrar que les existents continuen passant.

### 9.10 Fitxer de dades d'exemple

**Per a què serveix:** permetre desenvolupar i provar amb dades realistes des del primer dia.

**Ha de contenir:**

- El format exacte que farà servir l'aplicació.
- Dades que cobreixin els casos normals i els límits.
- Cap dada personal real.

**Bones pràctiques:**

- Escriure'l seguint el model de dades del pla.
- Incloure casos límit, no només el camí feliç.
- No fer-lo servir com a font de veritat del model: això és al pla.
- No permetre que les proves el modifiquin.

### 9.11 README

**Per a què serveix:** és la porta d'entrada per a una persona que arriba al repositori per primera vegada.

**Ha de contenir:**

- Què és el projecte i què s'hi pot fer.
- Requisits.
- Com engegar-lo.
- Com executar les proves.
- Estructura de carpetes.
- On es desen les dades i quin format tenen.
- Operacions o rutes disponibles.
- Limitacions i avisos d'ús.
- Una nota sobre com es desenvolupa el projecte.

**Bones pràctiques:**

- Escriure'l al tancament, quan el comportament ja és estable.
- Verificar cada ordre i cada ruta contra el codi abans de publicar-lo.
- No descriure funcionalitats que no existeixen.
- No duplicar les regles dels agents: per a això hi ha el document de regles.
- Fer-lo servir com a prova de foc: si no es pot seguir, el projecte no està acabat.

### 9.12 Resums de sessió

**Per a què serveixen:** conservar la memòria del que s'ha fet, per què i amb quins entrebancs. No són documentació viva.

**Han de contenir:**

- Punt de partida.
- Què s'ha fet, per fases o per tasques.
- Incidències i lliçons.
- Commits, etiquetes i estat del repositori.
- Estat final i següent pas.

**Bones pràctiques:**

- Escriure'ls al final de cada sessió, mentre els detalls són frescos.
- Ser honest amb els errors: són la part més útil per a la propera vegada.
- Incloure recompte de proves i identificadors de commit quan sigui possible.
- No fer-los servir per saber l'estat actual: per a això hi ha el tauler.
- No substituir el README ni el document de regles.

### 9.13 Captures o exemples (opcional)

**Per a què serveixen:** donar una referència visual del resultat o d'un estat concret.

**Bones pràctiques:**

- Guardar-les en una carpeta pròpia.
- No fer que l'aplicació ni les proves en depenguin.
- Esmentar-les al resum o al README només si aporten informació.

### 9.14 Ordre recomanat de creació

1. Configuració de l'eina.
2. Pla, amb el tauler encara buit.
3. Dades d'exemple.
4. Primer commit i etiqueta.
5. Estructura i fitxers dels agents.
6. Comanda d'una sola tasca.
7. Skills.
8. Proves i scripts.
9. Document de regles.
10. Fitxers de les tasques i tauler.
11. Cicle pilot.
12. Comanda de bucle, si cal.
13. README i resums al tancament.

### 9.15 Regles transversals

- **Una informació, un fitxer.** Si dues coses expliquen el mateix, una quedarà desfasada.
- **Tot versionat.** Si no és al repositori, no existeix per al cicle següent.
- **Canvis mínims.** Actualitzar un fitxer no vol dir reescriure'l.
- **Contrastar amb el codi.** Cap document no ha de descriure una realitat que el repositori no té.
- **No barrejar responsabilitats.** El pla planifica, el tauler ordena, les tasques especifiquen, les proves validen, el README rep, els resums recorden.
- **Revisar en els moments de canvi:** quan canvia l'arnès, quan falla un cicle, quan s'afegeix una funcionalitat i quan es tanca una fase.

---

## 10. Abans de donar el projecte per acabat

- [ ] La suite completa passa (no només les proves noves).
- [ ] Totes les tasques del tauler són `[done]`; cap no queda «en curs» ni «en revisió».
- [ ] Cap prova no modifica les dades reals.
- [ ] El README s'ha seguit literalment en un directori net i funciona.
- [ ] El document de regles descriu el que existeix, ni més ni menys.
- [ ] Cada tasca té el seu commit, i cap commit barreja tasques.
- [ ] Hi ha una etiqueta de la fase i el push està fet.
- [ ] El directori de treball és net.
- [ ] Hi ha un resum de la sessió amb incidències i lliçons.

---

## 11. Errors típics

| Error | Per què és un problema | Què fer-hi |
|---|---|---|
| Començar a programar abans d'escriure la tasca | No hi ha manera objectiva de saber si està bé | Aturar-se i escriure els criteris d'acceptació |
| Validar només les proves noves | Es trenquen funcions que ja funcionaven | Executar sempre la suite completa |
| Acceptar un informe sense la sortida de les proves | «Tot OK» no és verificable | Exigir el veredicte per criteri i la sortida exacta |
| Avançar l'estat de tasques que no s'han fet | El tauler deixa de ser cert | Canviar només la tasca que s'acaba |
| Un commit amb diverses tasques | L'historial deixa d'explicar què va passar | Un commit per tasca, amb el seu títol |
| Escriure més del que demana la tasca | Augmenta el risc i amaga regressions | Respectar la secció «què no s'ha de fer» |
| Debilitar una prova perquè passi | Es perd l'única comprovació objectiva | Arreglar el codi, no la prova |
| Automatitzar abans del cicle pilot | Els errors s'acceleren | Fer una tasca a mà de principi a fi |
| Deixar la documentació per al final | S'escriurà sobre una realitat que ja no existeix | Actualitzar-la quan canvia el que descriu |
| Tasca que no es pot validar | L'especificació és massa vaga o massa gran | Dividir-la o reescriure-la |

---

## Annex A — Exemple complet: el projecte Lliuraments

Aquest annex és el mapa de cada peça del mètode al seu path real. Serveix per veure com es concreta tot l'anterior en un projecte petit i acabat.

### A.1 Mapa de fitxers

| Peça del mètode | Path al repositori | Nota |
|---|---|---|
| Configuració de l'eina | `opencode.json` | Agent per defecte i permís que demana confirmació abans de `git push`. |
| Regles del projecte i de l'arnès | `AGENTS.md` | Rols, comandes, skills, estructura, validació i idioma. |
| Pla i tauler | `PLAN.md` | Pla complet i secció `## Tasks` amb les sis tasques i el seu estat. |
| Agents | `.agents/agents/orchestrator.md` | Coordina, actualitza el tauler i fa els commits. |
| | `.agents/agents/programmer.md` | Implementa una tasca; carrega `project-design` si toca HTML o CSS. |
| | `.agents/agents/reviewer.md` | Revisa i valida; no edita fitxers. |
| Comandes | `.agents/commands/next-task.md` | Un cicle: triar, implementar, revisar, tancar i cometre una tasca. |
| | `.agents/commands/run-tasks.md` | Repeteix el cicle anterior amb límits i condicions d'aturada. |
| Skills | `.agents/skills/code-review/SKILL.md` | Llista de revisió tècnica de l'stack. |
| | `.agents/skills/project-design/SKILL.md` | Regles de disseny, densitat, mòbil i accessibilitat. |
| Tasques | `tasks/T01-read-only-table.md` | Taula de només lectura. |
| | `tasks/T02-mark-a-delivery.md` | Marcar un lliurament. |
| | `tasks/T03-locked-cells-and-undo.md` | Cel·les bloquejades i desfer. |
| | `tasks/T04-manage-students.md` | Gestió d'alumnes. |
| | `tasks/T05-manage-practices.md` | Gestió de pràctiques. |
| | `tasks/T06-polish-mobile-and-accessibility.md` | Poliment de mòbil i accessibilitat. |
| Proves | `tests/lliuraments.test.mjs` | Proves de la lògica pura. |
| | `tests/api.test.mjs` | Proves de l'API amb una còpia temporal de les dades. |
| Scripts d'engegada i proves | `package.json` | `npm start` i `npm test`; sense dependències. |
| Dades d'exemple | `data/lliuraments.json` | Pràctiques, alumnes i lliuraments; cap prova no el modifica. |
| Guia per a nouvinguts | `README.md` | Requisits, arrencada, proves, estructura, dades, API i avisos. |
| Resums de sessió | `resum_activitat_1.md` | Configuració, pla i dades inicials. |
| | `resum_activitat_2.md` | Arnès SDD i T01–T02. |
| | `resum_activitat_3.md` | T03–T06, `/run-tasks`, README i AGENTS.md. |
| | `resum_activitat_4.md` | El CLI de function calling (`cli/`). |
| | `resum_activitat_5.md` | MCPs, *issue* #1, T07, Playwright i l'MCP propi `deliveries`. |
| Captures de referència | `screenshots/` | Dues captures; ni l'aplicació ni les proves les llegeixen. |

### A.2 L'arbre (només fitxers del mètode)

```
.
├── opencode.json
├── AGENTS.md
├── PLAN.md
├── README.md
├── package.json
├── resum_activitat_1.md
├── resum_activitat_2.md
├── resum_activitat_3.md
├── resum_activitat_4.md
├── resum_activitat_5.md
├── .agents/
│   ├── agents/
│   │   ├── orchestrator.md
│   │   ├── programmer.md
│   │   └── reviewer.md
│   ├── commands/
│   │   ├── next-task.md
│   │   └── run-tasks.md
│   └── skills/
│       ├── code-review/SKILL.md
│       └── project-design/SKILL.md
├── tasks/
│   ├── T01-read-only-table.md
│   ├── T02-mark-a-delivery.md
│   ├── T03-locked-cells-and-undo.md
│   ├── T04-manage-students.md
│   ├── T05-manage-practices.md
│   └── T06-polish-mobile-and-accessibility.md
├── tests/
│   ├── lliuraments.test.mjs
│   └── api.test.mjs
├── data/
│   └── lliuraments.json
└── screenshots/
    ├── Screenshot From 2026-12-03 19-17-13.png
    └── Screenshot From 2026-12-07 12-12-23.png
```

### A.3 Detalls que val la pena exemplificar

- **L'enllaç `.opencode` → `.agents`**: OpenCode busca els fitxers a `.opencode/`, però el contingut real viu a `.agents/`. Al repositori hi ha un enllaç simbòlic; per tant, sempre s'escriu a `.agents/`, mai a `.opencode/`.
- **El tauler no és un fitxer a part**: és la secció `## Tasks` dins de `PLAN.md`. Les tasques de `tasks/` només contenen l'especificació; l'estat és al tauler.
- **Una tasca, un fitxer**: els sis fitxers de `tasks/` segueixen la mateixa plantilla (Objectiu, Context, Què no s'ha de fer, Criteris d'acceptació, Proves) i tenen una mida similar.
- **Proves separades per responsabilitat**: una suite per a la lògica pura i una altra per a l'API; totes dues s'executen amb `npm test` (62 proves en total).
- **Dades i captures són de suport**: el fitxer de dades és imprescindible per desenvolupar, però les proves en fan còpies temporals; les captures són opcionals i no formen part de l'execució.
- **Els resums són història, no estat**: serveixen per reconstruir què va passar en cada sessió; l'estat vigent sempre és al tauler.
- **Fora d'aquest mapa queda el codi de l'aplicació** (`server.js`, la carpeta de la web, etc.): són fitxers del projecte, no del mètode, i aquesta guia no els ha de detallar.

### A.4 Què demostra aquest exemple

- El mètode genera **un conjunt petit i estable de fitxers**, no una estructura enorme.
- Cada peça té una responsabilitat clara i un path previsible.
- El mateix esquema es pot replicar en un altre projecte canviant només els noms de les tasques, les skills i les dades.

---

## Annex B — La història d'un projecte (guia narrativa)

Imagina que tens una idea i ganes de convertir-la en una eina real. La temptació és obrir l'editor i començar a escriure codi. El mètode que hem seguit fa el contrari: primer entén el problema, després prepara el terreny, i només aleshores deixa que el codi entri en escena.

Aquesta és la història d'aquest camí, sense eines concretes i sense detalls d'un projecte en particular. Al final hi ha un epíleg amb el cas real que ens serveix d'exemple.

### B.1 Preparem el terreny

Abans de decidir res tècnic, ens hem de fer preguntes sobre el problema. Si no sabem què volem aconseguir, qualsevol solució semblarà bona.

- **Quin és l'objectiu, en una frase?** *Exemple: «una eina per seguir els lliuraments d'una classe».*
- **Qui l'utilitzarà i quants usuaris hi haurà alhora?** *Exemple: «només un usuari: el docent».*
- **Com s'hi interactuarà: web, línia de comandes, escriptori, una combinació?** *Exemple: «una pàgina web local».*
- **Què queda explícitament fora de l'abast?** *Exemple: «sense login, sense multiusuari, sense publicar-lo a internet».*
- **Com sabrem que el projecte funciona?** *Exemple: «puc veure la graella i marcar un lliurament sense recarregar la pàgina».*

Si no sabem respondre la primera i l'última, el projecte encara és massa difús. Val més aturar-se aquí que descobrir-ho a mig construir.

### B.2 Decidim el stack mínim

Amb el problema clar, toca triar les eines. «Mínim» no vol dir pobre: vol dir el més petit que resol el problema sense crear deute innecessari.

- **En quin llenguatge o llenguatges treballarem?** *Exemple: «JavaScript, tant al navegador com al servidor».*
- **On s'executarà?** *Exemple: «al mateix ordinador de l'usuari, en local».*
- **Quines dependències necessitem de veritat?** *Exemple: «cap; només les llibreries estàndard del llenguatge».*
- **Com s'engegarà i com es provarà?** *Exemple: «un comandament per arrencar i un altre per executar les proves».*
- **Quin cost de manteniment estem disposats a assumir?** *Exemple: «que no calgui instal·lar res ni compilar res per fer-lo funcionar».*

### B.3 Dissenyem les dades i la interfície

Aquí decidim què existeix, com es relaciona i què pot fer l'usuari. És el moment de separar el que es desa del que es calcula.

- **Quines entitats principals hi ha?** *Exemple: «alumnes, pràctiques i lliuraments».*
- **Com es relacionen entre elles?** *Exemple: «un lliurament uneix un alumne i una pràctica».*
- **Què es desa i què es pot calcular quan calgui?** *Exemple: «no desem l'estat; el deduïm de la data del lliurament i la data límit».*
- **Quines operacions existeixen?** *Exemple: «consultar, crear, editar, eliminar i desfer».*
- **Què pot fallar i com ho comunicarem?** *Exemple: «dades invàlides, identificadors desconeguts o operacions sobre coses que ja existeixen».*

Si el model és clar, la interfície i les proves gairebé es dedueixen totes soles.

### B.4 Escrivim el pla

El pla no és una promesa: és una hipòtesi que es pot revisar. Serveix per saber per on comencem i per què.

- Quines funcionalitats volem, en quin ordre?
- Quines depenen d'unes altres?
- Què vol dir «fet» per a cada etapa?
- Quines decisions o riscos queden oberts?
- Què no farem, tot i que seria fàcil afegir-ho?

Un bon pla cap en una pàgina. Si en necessita deu, probablement estem planificant massa endavant.

### B.5 Muntem l'equip i les regles

Si treballem amb agents, necessitem rols separats i regles explícites. Si treballem sols, també: els rols són una manera de no enganyar-nos.

- Qui coordina, qui implementa i qui revisa?
- Què pot fer i què no pot fer cada rol?
- Quins procediments es repetiran i val la pena desar com a comandes?
- Quins criteris de qualitat no volem improvisar i han de viure en una guia?
- Com es valida el treball: quines proves, amb quines dades, amb quin comandament?
- On viuen totes aquestes regles?

La separació més important és aquesta: **qui implementa no es valida a si mateix**. Un revisor que no pot editar fitxers és un revisor que no pot «arreglar» el problema que hauria de descriure.

### B.6 Convertim el pla en tasques

Una tasca és una promesa comprovable, no una llista de desitjos. Cada tasca ha de cabre en un cicle curt i ha de dir com sabrem que està feta.

- Quina mida té una tasca? Ha de ser una porció vertical de valor, no una capa tècnica aïllada.
- Quins apartats tindrà? Objectiu, context, què no s'ha de fer, criteris d'acceptació i proves.
- Com es comprova cada criteri? Llegint codi o executant una prova.
- De quines altres tasques depèn?
- On viu l'estat de la tasca? Al tauler, no al fitxer de la tasca.

Si una tasca no es pot validar, el problema no és la implementació: és l'especificació.

### B.7 Fem el primer cicle

Ara sí, toca implementar. Però només una tasca. El primer cicle no ha de ser perfecte; ha de demostrar que el flux funciona.

- Comencem per la tasca més petita que aporti valor real.
- Implementem només aquella tasca, amb canvis petits.
- Revisem cada criteri d'acceptació, un per un.
- Executem tota la suite de proves, no només les proves noves.
- Tanquem la tasca amb un commit i desbloquegem les tasques que ja poden començar.

Si el cicle falla, la tasca torna enrere amb el motiu escrit. No es comet res. Aquesta és la part que converteix el mètode en una cosa fiable.

### B.8 Repetim i, si cal, automatitzem

Quan el cicle funciona, el podem repetir. I quan hi ha diverses tasques encadenades, podem automatitzar la repetició.

- El cicle individual funciona de principi a fi? Aleshores repetim.
- Quantes tasques volem encadenar abans d'aturar-nos a revisar?
- Quan s'atura el bucle? Quan no queden tasques a punt, quan falla un cicle o quan s'arriba a un límit.
- Què passa si una tasca falla? Es torna enrere amb el motiu i no es continua com si res.
- Quan no val la pena automatitzar? Quan hi ha poques tasques o quan cada decisió necessita criteri humà.

Automatitzar un flux que no funciona només fa els errors més ràpids.

### B.9 Tanquem i expliquem

Un projecte no està acabat quan funciona, sinó quan una altra persona pot continuar-lo.

- La suite completa passa?
- Una persona nova pot clonar el repositori, engegar-lo i provar-lo? Cal un README.
- Les regles descriuen la realitat o s'han quedat enrere?
- Què ha canviat? Cal un resum, els commits i una etiqueta.
- Què faríem diferent la propera vegada?

Les lliçons són part del producte. Un projecte que s'explica bé es pot replicar; un que només funciona, no.

### B.10 Epíleg: el cas de Lliuraments

Aquest guió no és teòric. Va néixer d'un projecte petit: una eina perquè un docent segueixi els lliuraments d'una classe. Es va construir en tres sessions.

A la primera es va preparar el terreny: es va decidir l'abast, es va escriure el pla i es van preparar unes dades d'exemple. A la segona es va muntar l'equip d'agents, les regles, les proves i les dues primeres funcionalitats. A la tercera es van acabar les quatre que faltaven, es va automatitzar el bucle de tasques i es va escriure la documentació per a qui arriba nou.

Tres lliçons es repeteixen:

1. **Revisar no és validar.** Llegir codi dona una opinió; executar les proves dona un fet. Una tasca només està feta quan la suite sencera passa.
2. **Una dada, en un sol lloc.** L'estat de les tasques viu al tauler; les regles, al document de regles; les especificacions, als fitxers de tasca. Si una informació és a dos llocs, un quedarà desfasat.
3. **Un commit per tasca.** Barrejar canvis no relacionats fa que l'historial deixi d'explicar què va passar i per què.

La resta és història: els resums de cada sessió la conserven.

---

## Annex C — Extensió possible: un bootstrap guiat

Aquest guió es pot recórrer a mà, però també es pot convertir en una eina que el recorri amb tu. La forma més sòlida és separar-ho en tres peces, no en una de sola:

- Un **skill** amb el banc de preguntes, les opcions suggerides i les plantilles dels artefactes.
- Una **comanda** que encadena les fases, pregunta quan toca, escriu al final de cada fase i no deixa avançar fins que l'artefacte és verificable.
- Opcionalment, un **agent** propi amb el to i els permisos del muntatge, si els rols actuals es queden curts.

Dues condicions perquè funcioni: ha de **poder córrer sobre un repositori buit o amb codi**, sense sobreescriure res sense confirmació, i ha d'**acabar amb la suite en verd** i una primera tasca a punt per al cicle normal. Si comença a implementar funcionalitats en lloc d'escriure'n les especificacions, ha deixat de ser un bootstrap i ha esdevingut un generador d'aplicacions.

---

*Aquesta guia resumeix el mètode aplicat al projecte Lliuraments entre el 30 de novembre i el 7 de desembre de 2026. Els resums d'activitat 1, 2 i 3 contenen la crònica detallada de cada sessió.*
