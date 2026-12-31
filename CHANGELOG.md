# Historique / Changelog

## 1.0.0 (2026-12-31)

- Validation avec ligne et colonne, clés en double signalées, mise en forme sans perte sur les nombres.
- Arbre au clavier, recherche par clé ou valeur, documents jusqu'à 10 Mio.
- Expressions Power Automate, boucles imbriquées, action Sélectionner, schéma Parse JSON et tableau.
- Vérification d'une expression sur l'exemple, conforme au moteur Logic Apps de Microsoft.
- Schéma tolérant, et expression `json(...)` pour un texte qui contient du JSON.
- Noms comme `@odata.etag` écrits `@@odata.etag` dans le schéma, comme l'exige la définition d'un flux.
- Avertissement quand une boucle échouerait sur un autre élément de la liste, ou quand le JSON collé est la
  sortie complète d'une action.
- Décimales écrites avec une virgule dans le tableau et le CSV en français.
- Sur téléphone, chaque ligne du tableau s'affiche en carte, sans défilement horizontal.

## English

- Validation with line and column, repeated keys reported, formatting that keeps every number as is.
- Keyboard tree, search by key or value, documents up to 10 MiB.
- Power Automate expressions, nested loops, Select action, Parse JSON schema and table.
- Check of an expression against the sample, in line with Microsoft's Logic Apps engine.
- Tolerant schema, and `json(...)` expression for a text that holds JSON.
- Names such as `@odata.etag` written `@@odata.etag` in the schema, as a flow definition requires.
- Warning when a loop would fail on another item of the list, or when the pasted JSON is the whole output of
  an action.
- Decimals written with a comma in the French table and CSV.
- On a phone, each table row is shown as a card, with no sideways scrolling.
