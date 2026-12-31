export const fr = {
  title: "Explorateur JSON pour Power Automate",
  tagline:
    "Collez une réponse HTTP, retrouvez une valeur et copiez l'expression à utiliser dans votre flux.",
  privacy:
    "Votre JSON reste dans ce navigateur : rien n'est envoyé ni mémorisé, sauf la langue de l'interface.",
  marks:
    "Outil indépendant de Custom Digital Services, sans lien avec Microsoft. Microsoft et Power Automate sont des marques du groupe Microsoft.",
  input: {
    heading: "Votre réponse JSON",
    label: "Collez le JSON ou déposez un fichier ici",
    placeholder: '{ "value": [ ... ] }',
    browse: "Choisir un fichier",
    example: "Essayer avec un exemple fictif",
    format: "Mettre en forme",
    compact: "Mettre sur une ligne",
    download: "Télécharger mis en forme",
    clear: "Vider",
    large:
      "Document volumineux ({size} caractères), gardé hors de la zone de texte pour que la page reste fluide.",
    file: "response.json",
  },
  status: {
    working: "Lecture en cours...",
    valid: "JSON valide : {count} valeurs.",
  },
  duplicates: {
    text: "Clés en double : {count}. L'outil retient la dernière valeur, comme JavaScript. Power Automate peut se comporter autrement : faites corriger la source.",
    item: "« {key} », ligne {line}, colonne {column}",
    more: "Et {count} de plus.",
  },
  error: {
    at: "Ligne {line}, colonne {column} :",
    go: "Aller à l'erreur",
    empty: "Le document est vide.",
    tooLarge: "Le document dépasse 10 Mio. Réduisez l'échantillon : quelques éléments suffisent.",
    tooManyValues:
      "Le document dépasse 500 000 valeurs. Réduisez l'échantillon : quelques éléments suffisent.",
    tooDeep: "Le document dépasse 256 niveaux d'imbrication.",
    encoding: "Le fichier n'est pas un texte UTF-8 ou UTF-16. Enregistrez-le en UTF-8.",
    unreadable: "Le navigateur n'a pas pu lire ce fichier. Choisissez-le de nouveau.",
    html: "Ce texte commence comme du HTML ou du XML. Le service a peut-être renvoyé une page d'erreur : vérifiez l'adresse et l'authentification.",
    unexpectedEnd:
      "Le texte s'arrête trop tôt. Il manque un guillemet, un crochet ou une accolade.",
    unexpectedCharacter: "Caractère inattendu. Une valeur JSON était attendue.",
    extraContent: "Le JSON est terminé, mais du texte suit. Supprimez-le.",
    trailingComma: "Virgule en trop avant la fermeture. Supprimez-la.",
    expectedComma: "Il manque une virgule, ou le crochet ou l'accolade de fermeture.",
    expectedColon: "Il manque les deux-points après le nom de la propriété.",
    expectedKey: "Un nom de propriété entre guillemets doubles est attendu.",
    invisible:
      "Caractère invisible à cet endroit, souvent copié depuis un message ou un e-mail. Supprimez-le, ou remplacez-le par une espace ordinaire.",
    wrongQuote: "JSON n'accepte que les guillemets doubles droits (\"). Remplacez ce guillemet.",
    comment: "JSON n'accepte pas les commentaires. Supprimez celui-ci.",
    badLiteral:
      "Mot inconnu. Écrivez true, false ou null en minuscules, ou mettez le texte entre guillemets.",
    badNumber:
      "Nombre mal écrit. Pas de zéro en tête, de signe plus ni de virgule décimale, et un chiffre de chaque côté du point.",
    badEscape: "Séquence inconnue après la barre oblique inverse. Doublez-la (\\\\) pour l'écrire.",
    controlCharacter:
      "Tabulation ou caractère de contrôle dans un texte. Écrivez \\t ou supprimez-le.",
    openString: "Retour à la ligne dans un texte. Fermez les guillemets ou écrivez \\n.",
  },
  tree: {
    heading: "Trouver la valeur",
    label: "Contenu du JSON",
    help: "Flèches pour parcourir, droite et gauche pour ouvrir et fermer, Entrée pour choisir.",
    root: "Racine",
    page: "Afficher les éléments {from} à {to} sur {total}",
    object: "objet, {count} propriétés",
    array: "liste, {count} éléments",
    emptyObject: "objet vide",
    emptyArray: "liste vide",
    duplicate: "remplacée par une clé en double",
  },
  search: {
    label: "Rechercher",
    scope: "Chercher dans",
    all: "Clés et valeurs",
    keys: "Clés",
    values: "Valeurs",
    none: "Aucun résultat.",
    count: "{count} résultats.",
    more: "Plus de {count} résultats, les premiers sont affichés. Précisez la recherche.",
    results: "Résultats de la recherche",
  },
  check: {
    notBody:
      "L'exemple ne contient que le corps de la réponse : l'outil ne peut pas vérifier les en-têtes ni le code d'état.",
    label: "Vérifier une expression de votre flux",
    placeholder: "body('HTTP')?['value']",
    found: "La valeur existe dans cet exemple.",
    show: "Afficher dans l'arbre",
    missing:
      "Rien à l'étape {at} dans cet exemple. Avec le point d'interrogation, l'expression renvoie null et le flux continue.",
    missingIndex:
      "La liste n'a pas d'élément à l'étape {at} dans cet exemple. Avec le point d'interrogation, l'expression renvoie null et le flux continue.",
    wrongStep:
      "L'étape {at} lit une propriété sur une liste ou un texte, ou un numéro sur un objet : le flux s'arrêterait en erreur, même avec un point d'interrogation. Pour une liste, indiquez d'abord l'élément, par exemple ?[0].",
    fails:
      "Rien à lire à l'étape {at} dans cet exemple, et cette étape n'a pas de point d'interrogation : le flux s'arrêterait en erreur. Ajoutez ? devant cette étape.",
    loop: "Une expression de boucle dépend de l'élément en cours. Vérifiez plutôt un chemin complet.",
    syntax:
      "Expression non reconnue. L'outil vérifie les chemins qui partent de body('...'), outputs('...')?['body'] ou ?['body/...'], triggerBody() ou triggerOutputs()?['body'].",
  },
  source: {
    heading: "Copier pour le flux",
    root: "D'où vient ce JSON ?",
    body: "Corps d'une action : body('...')",
    outputs: "Sorties d'une action : outputs('...')?['body']",
    composed: "Action Composer (Compose) : outputs('...')",
    trigger: "Déclencheur du flux : triggerBody()",
    action: "Nom de l'action dans le flux",
    reference: "Nom utilisé dans les expressions : {name}",
    envelope:
      "Ce JSON ressemble aux sorties complètes de l'action (statusCode, headers, body). Les expressions ci-dessous partent déjà du corps : gardez seulement la partie body.",
    keepBody: "Garder seulement le corps",
    empty: "Indiquez le nom de l'action, tel qu'il est affiché dans le flux.",
    tooLong: "Un nom d'action compte 80 caractères au plus.",
    refused:
      "Le concepteur Logic Apps refuse ces caractères dans un nom d'action : {characters} Vérifiez le nom dans le flux.",
  },
  result: {
    selected: "Valeur choisie",
    empty: "(texte vide)",
    hidden:
      "Une autre clé du même nom suit : l'expression ne lit pas cette valeur, mais probablement la dernière.",
    precision:
      "Ce nombre dépasse la précision de JavaScript et d'Excel. L'outil le garde tel quel ; dans le flux, vérifiez-le ou demandez à la source un texte.",
    views: "Que voulez-vous copier ?",
    expression: "Expression",
    schema: "Schéma Parse JSON",
    table: "Tableau",
    path: "Expression de la valeur",
    paste: "À coller dans l'éditeur d'expression de Power Automate.",
    tooLong: "Power Automate limite une expression à 8 192 caractères. Celle-ci est plus longue.",
    nullNote: "La valeur est null dans cet exemple. Pour une valeur de remplacement :",
    fallback: "Expression avec valeur de remplacement",
    fallbackText: "à définir",
    embedded: "Ce texte contient du JSON : expression pour le lire",
    embeddedNote:
      "Ajoutez les étapes après la parenthèse, par exemple ?['id']. Pour explorer ce contenu, copiez-le puis collez-le à l'étape 1.",
    embeddedCopy: "Copier le contenu du texte",
  },
  loop: {
    repeated:
      "Deux boucles portent le même nom : items() lirait la mauvaise. Donnez un nom différent à chacune.",
    mixed:
      "Tous les éléments de cette liste n'ont pas la même forme : lire une propriété sur un texte, un nombre ou une liste arrête le flux. Filtrez d'abord la liste.",
    noList:
      "Dans cet exemple, un autre élément n'a pas cette liste imbriquée : la boucle s'arrêterait en erreur. Comme entrée de cette boucle, utilisez coalesce(expression, json('[]')).",
    heading: "Pour chaque élément de la liste",
    headingNested: "Pour chaque élément des {count} listes imbriquées",
    base: "Appliquer à chacun",
    name: "Nom de la boucle {level}",
    nameOne: "Nom de la boucle",
    input: "Entrée de la boucle « {name} »",
    value: "Valeur dans la boucle",
    item: "Élément en cours",
    fields: "Propriétés de l'élément en cours",
    more: "Les {count} premières propriétés sont affichées. Pour une autre, choisissez-la dans l'arbre.",
    empty:
      "La liste est vide dans cet exemple : ses propriétés sont inconnues. Collez une réponse qui contient au moins un élément.",
    without: "Sans boucle",
    selectNote:
      "L'action Sélectionner (Select) renvoie une liste avec cette valeur pour chaque élément. Passez le champ Map en mode texte.",
    from: "Champ De (From)",
    map: "Champ Map",
    first: "Premier élément seulement, ou null si la liste est vide",
  },
  schema: {
    note: "Schéma déduit de la valeur choisie. Une propriété est obligatoire si elle est présente dans chaque élément. Une propriété toujours null accepte tout type. Un cas absent de l'exemple peut faire échouer l'action : complétez si besoin.",
    tolerant: "Schéma tolérant : accepter null, les propriétés absentes et les décimaux",
    tolerantNote:
      "Aucune propriété n'est obligatoire, null est accepté partout et un entier peut devenir décimal. L'action échoue encore si une valeur change de type, par exemple un texte à la place d'un nombre.",
    truncated: "Aperçu limité. La copie et le fichier sont complets.",
    copy: "Copier le schéma",
    download: "Télécharger le schéma",
    file: "schema.json",
  },
  table: {
    caption: "{rows} lignes, {columns} colonnes",
    item: "valeur",
    empty: "La liste est vide : aucun tableau à afficher.",
    absent: "absent",
    limited:
      "Aperçu limité à {rows} lignes et {columns} colonnes. La copie et le fichier contiennent tout.",
    omitted: "{count} colonnes au-delà de la 200e sont ignorées.",
    copy: "Copier pour Excel",
    download: "Télécharger en CSV",
    note: "Une propriété absente et une valeur null donnent toutes deux une cellule vide dans la copie. Un texte qui ressemble à une formule est précédé d'une apostrophe.",
    separator: ";",
    decimal: ",",
    file: "tableau.csv",
  },
};
