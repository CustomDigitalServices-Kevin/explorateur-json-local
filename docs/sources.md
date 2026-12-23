# Sources des règles / Sources of the rules

Consultées le 23 décembre 2026. Read on December 23, 2026.

Le code du concepteur Logic Apps est cité à la révision
[`d129575`](https://github.com/Azure/LogicAppsUX/tree/d12957518062935f8a39e64cca7915b4eb228437).
Il décrit le concepteur, pas le moteur d'exécution. Aucun flux réel n'a été exécuté pour cet outil.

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

- `"type": ["string", "null"]` dans Parse JSON : le concepteur lit les listes de types
  ([schemaprocessor.ts](https://github.com/Azure/LogicAppsUX/blob/d12957518062935f8a39e64cca7915b4eb228437/libs/logic-apps-shared/src/parsers/lib/common/schemaprocessor.ts)).
  L'acceptation à l'exécution ne vient que de la communauté
  ([exemple](https://manueltgomes.com/microsoft/power-platform/powerautomate/how-to-solve-the-invalid-type-error/)).
- `?[0]` sur une liste vide : Learn ne donne pas le résultat. L'outil propose donc `empty()` et `first()`.
- Une propriété lue avec `?` sur une liste ou un texte (`?['value']?['name']`), ou un numéro sur un objet :
  Learn ne décrit que le parent null et la propriété absente. L'outil le dit et demande un essai dans un flux.
- Plusieurs niveaux dans une même étape (`?['body/a/b']`) : Learn n'en montre qu'un.
- La valeur retenue par Power Automate quand une clé est en double.
- La précision des grands nombres dans un flux.

## English summary

Expressions, `?`, `items()`, `first()`, `coalesce()`, Select and the limits come from Microsoft Learn.
Doubling an apostrophe and the refused characters in action names come from the Logic Apps designer
source code. Not proven: type lists in Parse JSON at run time, `?[0]` on an empty list, a property read
on a list or a text, several levels in one step such as `body/a/b`, repeated keys and very large numbers
inside a flow. No real flow was run.
