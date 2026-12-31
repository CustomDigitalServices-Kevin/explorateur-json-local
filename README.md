# Explorateur JSON pour Power Automate

[English](#json-explorer-for-power-automate)

Collez une réponse HTTP, retrouvez une valeur dans l'arbre et copiez ce qu'il faut pour votre flux.
L'outil est gratuit et distribué sous [licence MIT](LICENSE).

1. Collez ou déposez le JSON, ou chargez l'[exemple fictif](examples/commandes.json). Une erreur est
   expliquée avec sa ligne et sa colonne.
2. Cherchez une clé ou une valeur, ou parcourez l'arbre à la souris ou au clavier.
3. Indiquez le nom de l'action source, puis copiez l'expression, le schéma Parse JSON ou le tableau.

Pour une liste, l'outil prépare l'entrée de chaque « Appliquer à chacun » et les expressions
`items('Nom_de_la_boucle')?['cle']`, y compris pour des listes imbriquées. Pour une seule liste, il
propose aussi l'action Sélectionner et le premier élément, sans boucle. Il peut enfin suivre une
expression de votre flux dans l'exemple et montrer l'étape où elle ne trouve rien ou arrête le flux. Un texte
qui contient du JSON donne l'expression `json(...)` qui le lit.

### Confidentialité

Le JSON est traité dans votre navigateur. Rien n'est envoyé et rien n'est mémorisé, sauf la langue de
l'interface dans `localStorage`. La politique de sécurité de la page bloque tout appel réseau.

### Limites connues

- 10 Mio, 500 000 valeurs et 256 niveaux au plus. Mesure du 23 décembre 2026 dans Chromium sur un PC
  portable : un document de 10,1 Mo s'ouvre en 0,9 s et la page n'est jamais bloquée plus de 0,1 s
  pendant l'ouverture. Sur les documents d'essai, la recherche bloque la page 0,1 s environ, le
  tableau 0,3 s au plus. Le schéma prend 0,1 s, ou 0,9 s avec 480 000 noms de propriétés différents.
- Au-delà de 200 000 caractères, le texte n'est plus modifiable dans la page.
- Les nombres gardent leur texte d'origine dans l'arbre, la mise en forme et les exports. Excel arrondit
  tout de même un nombre de plus de 15 chiffres quand il ouvre le CSV.
- Le schéma est écrit pour le champ Schéma de l'action Parse JSON, où `@` se double. Il décrit l'exemple fourni. Le schéma tolérant accepte aussi null, les propriétés absentes et les
  décimaux, mais une valeur qui change de type fait échouer Parse JSON.
- Le tableau garde 200 colonnes au plus. Dans la copie et le CSV, une propriété absente et une valeur
  null donnent une cellule vide, et un texte qui ressemble à une formule reçoit une apostrophe. En français,
  les décimales sont écrites avec une virgule : un Excel français lirait `1.5` comme un texte.
- Excel retire les zéros en tête d'un code comme `00123` quand il ouvre un CSV. Pour les garder, passez par
  Données, À partir d'un fichier texte/CSV, et choisissez le type Texte.
- Les expressions ont été évaluées avec le moteur Logic Apps de Microsoft exécuté en local, pas dans le
  service Power Automate. [Le détail des sources](docs/sources.md) dit ce qui reste non prouvé.

### Installation

Node 20.19 ou 22.12 et plus.

```bash
npm ci
npm run build
npm run serve:dist
```

L'outil s'ouvre sur http://127.0.0.1:4181/outils/explorateur-json/app/. Le dossier `dist` se publie sur
tout hébergement statique. `bash scripts/gates.sh` lance tous les contrôles.

## JSON Explorer for Power Automate

Paste an HTTP response, find a value in the tree and copy what your flow needs. Free, under the
[MIT license](LICENSE).

1. Paste or drop the JSON, or load the [fictional example](examples/orders-en.json). An error is
   explained with its line and column.
2. Search for a key or a value, or browse the tree with the mouse or the keyboard.
3. Enter the name of the source action, then copy the expression, the Parse JSON schema or the table.

For a list, the tool prepares the input of each "Apply to each" and the
`items('Loop_name')?['key']` expressions, nested lists included. For a single list, it also offers
the Select action and the first item, without a loop. It can also follow an expression from your flow in
the sample and show the step where it finds nothing or stops the flow. A text that holds JSON gives the
`json(...)` expression that reads it.

### Privacy

The JSON is processed in your browser. Nothing is sent and nothing is stored, except the interface
language in `localStorage`. The security policy of the page blocks every network call.

### Known limits

- 10 MiB, 500,000 values and 256 levels at most. Measured on December 23, 2026 in Chromium on a laptop:
  a 10.1 MB document opens in 0.9 s and the page never freezes for more than 0.1 s while opening. On the
  test documents, a search blocks the page for about 0.1 s and the table for 0.3 s at most. The
  schema takes 0.1 s, or 0.9 s with 480,000 different property names.
- Over 200,000 characters, the text can no longer be edited in the page.
- Numbers keep their original text in the tree, the formatting and the exports. Excel still rounds a
  number of more than 15 digits when it opens the CSV.
- The schema is written for the Schema field of Parse JSON, where `@` is doubled. It describes the sample. The tolerant schema also accepts null, absent properties and decimals,
  but a value that changes type makes Parse JSON fail.
- The table keeps 200 columns at most. In the copy and the CSV, an absent property and a null value give
  an empty cell, and text that looks like a formula gets an apostrophe.
- Excel removes the leading zeros of a code such as `00123` when it opens a CSV. To keep them, use Data,
  From Text/CSV, and choose the Text type.
- The expressions were evaluated with Microsoft's Logic Apps engine running locally, not in the Power
  Automate service. [The sources](docs/sources.md) say what is not proven.

### Installation

Node 20.19, or 22.12 and later. Run `npm ci`, `npm run build` and `npm run serve:dist`, then open
http://127.0.0.1:4181/outils/explorateur-json/app/. The `dist` folder works on any static host.
`bash scripts/gates.sh` runs every check.

## À propos / About

Outil conçu et maintenu par [Kevin Tomas](https://www.custom-digital-services.com/?utm_source=github&utm_medium=readme&utm_campaign=explorateur-json-local), freelance Power
Platform et IA Microsoft (Custom Digital Services). Version en ligne :
[www.custom-digital-services.com/outils/explorateur-json](https://www.custom-digital-services.com/outils/explorateur-json/?utm_source=github&utm_medium=readme&utm_campaign=explorateur-json-local).

Built and maintained by Kevin Tomas, freelance Power Platform and Microsoft AI consultant (Custom Digital
Services). Try it online:
[www.custom-digital-services.com/en-us/outils/explorateur-json](https://www.custom-digital-services.com/en-us/outils/explorateur-json/?utm_source=github&utm_medium=readme&utm_campaign=explorateur-json-local).

Microsoft, Excel et Power Automate sont des marques du groupe Microsoft. Outil indépendant, sans lien avec
Microsoft. Microsoft, Excel and Power Automate are trademarks of the Microsoft group of companies. This
independent tool is unaffiliated with Microsoft.
