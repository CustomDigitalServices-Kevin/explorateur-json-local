# Sources des règles / Sources of the rules

Consultées le 23 décembre 2026, mesures du 31 décembre 2026. Read on December 23, measured on December 31, 2026.

Le code du concepteur Logic Apps est cité à la révision
[`d129575`](https://github.com/Azure/LogicAppsUX/tree/d12957518062935f8a39e64cca7915b4eb228437).
Il décrit le concepteur. Le comportement à l'exécution est mesuré avec le moteur (section suivante).

## Mesuré dans le moteur Logic Apps

Le 31 décembre 2026, les expressions ont été évaluées sur un PC avec le moteur d'expressions que Microsoft
livre pour le développement local de Logic Apps Standard (`Microsoft.Azure.Functions.ExtensionBundle.Workflows`
1.200.12). Les réponses enregistrées sont dans
[`acceptance/engine-paths.json`](../acceptance/engine-paths.json) et rejouées par les tests. Un essai sur des
documents aléatoires (plus de 14 000 expressions, 1 100 documents avec boucles, 1 200 schémas) ne donne aucun écart.

- `?[0]` sur une liste vide et `first()` d'une liste vide renvoient null.
- Une propriété lue sur une liste ou un texte, ou un numéro sur un objet, arrête l'expression en erreur,
  même avec `?`.
- Le nom exact est cherché d'abord, puis un nom qui ne diffère que par la casse, la composition Unicode ou un
  caractère invisible.
- `?['a/b']` lit la propriété `a/b` si elle existe, sinon `b` dans `a`. Le chemin n'entre pas dans une liste.
- Sur une valeur null, une étape avec `?` termine la lecture : les étapes suivantes sont ignorées.
- `?.cle` et `.cle` sont acceptés comme `?['cle']` et `['cle']`.
- Un nom de propriété qui commence par `@` est lu comme une expression dans la définition du flux : le schéma
  copié écrit donc `@@odata.etag`. Ailleurs dans un nom, `@{` devient `@@{`.
  Le générateur du concepteur Logic Apps applique la même règle :
  <https://github.com/Azure/LogicAppsUX/blob/main/libs/designer-ui/src/lib/workflow/schema/generator.ts>.
- `json()` lit un texte JSON ; il échoue sur null et sur un texte mal formé.
- Les listes de types du schéma (`["string", "null"]`) sont acceptées par la bibliothèque de validation du
  même paquet (`Newtonsoft.Json.Schema`), et `integer` y refuse 10.5.

Power Automate repose sur Logic Apps, mais aucun flux n'a été exécuté dans le service Power Automate lui-même.

## Prouvé par Microsoft Learn

| Règle                                                                                  | Source                                                                                                                           |
| -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `body('Action')` est le raccourci de `actions('Action').outputs.body`                  | [Fonctions d'expression, body](https://learn.microsoft.com/azure/logic-apps/expression-functions-reference#body)                 |
| `outputs('Action')` renvoie toutes les sorties, d'où `?['body']`                       | [outputs](https://learn.microsoft.com/azure/logic-apps/expression-functions-reference#outputs)                                   |
| `outputs('Action')?['body/title']`, propriété du corps en une seule étape              | [Codes d'erreur](https://learn.microsoft.com/power-automate/error-reference#runtime-expression-errors)                           |
| `triggerBody()` ne prend pas de nom                                                    | [triggerBody](https://learn.microsoft.com/azure/logic-apps/expression-functions-reference#triggerBody)                           |
| `items('Boucle')` : élément en cours de la boucle nommée ; `item()` : action en cours  | [items, item](https://learn.microsoft.com/azure/logic-apps/expression-functions-reference#items)                                 |
| `?` renvoie null si le parent est null ou si la propriété manque                       | [Opérateurs](https://learn.microsoft.com/azure/logic-apps/workflow-definition-language-schema#operators)                         |
| Sans `?`, une étape absente arrête le flux ; chemin `?['data']?['items']?[0]?['name']` | [Recettes d'expressions, 19](https://learn.microsoft.com/power-automate/expression-cookbook#json-and-objects)                    |
| `if(empty(liste), null, first(liste))`                                                 | [Recettes d'expressions, 14](https://learn.microsoft.com/power-automate/expression-cookbook#arrays-and-collections)              |
| `coalesce()` remplace null                                                             | [Champs null](https://learn.microsoft.com/troubleshoot/power-platform/power-automate/flow-run-issues/getting-errors-null-fields) |
| Les espaces du nom d'une action deviennent `_`                                         | [Codes d'erreur](https://learn.microsoft.com/power-automate/error-reference)                                                     |
| Nom d'action : 80 caractères au plus                                                   | [Limites Logic Apps](https://learn.microsoft.com/azure/logic-apps/logic-apps-limits-and-config#workflow-limits)                  |
| Expression : 8 192 caractères au plus                                                  | [Limites Power Automate](https://learn.microsoft.com/power-automate/limits-and-config)                                           |
| Select : `from`, `item()?['Txt']`, champ Map en mode texte                             | [Exemples d'opérations de données](https://learn.microsoft.com/azure/logic-apps/logic-apps-data-operations-code-samples)         |
| Forme du schéma Parse JSON (`type`, `properties`)                                      | [Analyser JSON](https://learn.microsoft.com/azure/logic-apps/logic-apps-perform-data-operations#parse-json-action)               |

Libellés français : « Appliquer à chacun » vient de
[la page de cette action](https://learn.microsoft.com/fr-fr/power-automate/apply-to-each), « Composer »,
« Sélectionner » et « De » de
[la page des opérations de données](https://learn.microsoft.com/fr-fr/power-automate/data-operations). Le nom
français du champ Map n'y figure pas : l'outil garde « Map ». Learn écrit aussi une fois « Appliquer à
chaque » : le nom de la boucle reste modifiable et doit être celui de votre flux.

## Prouvé par le code du concepteur Logic Apps seulement

- Seul l'espace est remplacé dans un nom d'action. Les autres caractères restent, et `: # < > % & \ ? /`
  sont refusés :
  [graph.ts](https://github.com/Azure/LogicAppsUX/blob/d12957518062935f8a39e64cca7915b4eb228437/libs/designer/src/lib/core/utils/graph.ts).
  L'outil avertit et ne transforme rien. Non prouvé pour le concepteur Power Automate.
- Une apostrophe dans un texte s'écrit `''` :
  [scanner.ts](https://github.com/Azure/LogicAppsUX/blob/d12957518062935f8a39e64cca7915b4eb228437/libs/logic-apps-shared/src/parsers/lib/expression/scanner.ts)
  et
  [expression.ts](https://github.com/Azure/LogicAppsUX/blob/d12957518062935f8a39e64cca7915b4eb228437/libs/logic-apps-shared/src/parsers/lib/common/helpers/expression.ts).
  Learn l'écrit pour
  [Data Factory](https://learn.microsoft.com/azure/data-factory/control-flow-expression-language-functions#escaping-single-quote-character),
  dont le langage est proche.

## Non prouvé

- L'affichage, dans le concepteur Power Automate, du contenu dynamique d'un schéma avec des listes de types.
- La valeur retenue par Power Automate quand une clé est en double.

## English summary

Expressions, `?`, `items()`, `first()`, `coalesce()`, Select and the limits come from Microsoft Learn.
Doubling an apostrophe and the refused characters in action names come from the Logic Apps designer source
code. On December 31, 2026, every kind of path was evaluated with the expression engine that Microsoft ships
for local Logic Apps development: an absent item gives null, a property read on a list or a text is an error
even with `?`, names ignore case when no exact name exists, `?['a/b']` can read `b` in `a`, and type lists are
accepted by the schema library. The recorded answers are in `acceptance/engine-paths.json`. Not proven: the
Power Automate designer with type lists, repeated keys, and a run in the Power Automate service itself.
