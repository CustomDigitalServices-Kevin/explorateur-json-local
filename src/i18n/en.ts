import type { fr } from "./fr";
import type { Dictionary } from "./language";

export const en: Dictionary<typeof fr> = {
  title: "JSON Explorer for Power Automate",
  tagline: "Paste an HTTP response, find a value and copy the expression to use in your flow.",
  privacy:
    "Your JSON stays in this browser: nothing is sent or stored, except the interface language.",
  marks:
    "Independent tool by Custom Digital Services, unaffiliated with Microsoft. Microsoft and Power Automate are trademarks of the Microsoft group of companies.",
  input: {
    heading: "Your JSON response",
    label: "Paste the JSON or drop a file here",
    placeholder: '{ "value": [ ... ] }',
    browse: "Choose a file",
    example: "Try a fictional example",
    format: "Format",
    compact: "Put on one line",
    download: "Download formatted",
    clear: "Clear",
    large:
      "Large document ({size} characters), kept out of the text area so the page stays smooth.",
    file: "response.json",
  },
  status: {
    working: "Reading...",
    valid: "Valid JSON: {count} values.",
  },
  duplicates: {
    text: "Repeated keys: {count}. The tool uses the last value, as JavaScript does. Power Automate may behave differently: have the source fixed.",
    item: '"{key}", line {line}, column {column}',
    more: "And {count} more.",
  },
  error: {
    at: "Line {line}, column {column}:",
    go: "Go to the error",
    empty: "The document is empty.",
    tooLarge: "The document is over 10 MiB. Shorten the sample: a few items are enough.",
    tooManyValues:
      "The document has over 500,000 values. Shorten the sample: a few items are enough.",
    tooDeep: "The document has over 256 nesting levels.",
    encoding: "The file is not UTF-8 or UTF-16 text. Save it as UTF-8.",
    unreadable: "The browser could not read this file. Choose it again.",
    html: "This text starts like HTML or XML. The service may have returned an error page: check the address and the authentication.",
    unexpectedEnd: "The text ends too soon. A quotation mark, bracket or brace is missing.",
    unexpectedCharacter: "Unexpected character. A JSON value was expected.",
    extraContent: "The JSON is complete, but more text follows. Remove it.",
    trailingComma: "Extra comma before the closing bracket. Remove it.",
    expectedComma: "A comma, or the closing bracket or brace, is missing.",
    expectedColon: "The colon after the property name is missing.",
    expectedKey: "A property name in double quotation marks was expected.",
    invisible:
      "Invisible character here, often copied from a chat or an email. Remove it, or replace it with an ordinary space.",
    wrongQuote: 'JSON only accepts straight double quotation marks ("). Replace this one.',
    comment: "JSON does not accept comments. Remove this one.",
    badLiteral: "Unknown word. Write true, false or null in lowercase, or put the text in quotes.",
    badNumber:
      "Badly written number. No leading zero, plus sign or decimal comma, and a digit on each side of the point.",
    badEscape: "Unknown sequence after the backslash. Double it (\\\\) to write one.",
    controlCharacter: "Tab or control character inside a text. Write \\t or remove it.",
    openString: "Line break inside a text. Close the quotation marks or write \\n.",
  },
  tree: {
    heading: "Find the value",
    label: "JSON content",
    help: "Arrow keys to move, right and left to open and close, Enter to choose.",
    root: "Root",
    page: "Show items {from} to {to} of {total}",
    object: "object, {count} properties",
    array: "list, {count} items",
    emptyObject: "empty object",
    emptyArray: "empty list",
    duplicate: "replaced by a repeated key",
  },
  search: {
    label: "Search",
    scope: "Search in",
    all: "Keys and values",
    keys: "Keys",
    values: "Values",
    none: "No result.",
    count: "{count} results.",
    more: "More than {count} results, the first ones are shown. Refine the search.",
    results: "Search results",
  },
  check: {
    notBody:
      "The sample only holds the body of the response: the tool cannot check headers or the status code.",
    label: "Check an expression from your flow",
    placeholder: "body('HTTP')?['value']",
    found: "The value exists in this sample.",
    show: "Show in the tree",
    missing:
      "Nothing at step {at} in this sample. With the question mark, the expression returns null and the flow goes on.",
    missingIndex:
      "The list has no item at step {at} in this sample. With the question mark, the expression returns null and the flow goes on.",
    wrongStep:
      "Step {at} reads a property on a list or a text, or a number on an object: the flow would stop with an error, even with a question mark. For a list, name the item first, for example ?[0].",
    fails:
      "Nothing to read at step {at} in this sample, and this step has no question mark: the flow would stop with an error. Add ? before this step.",
    loop: "A loop expression depends on the current item. Check a full path instead.",
    syntax:
      "Expression not recognized. The tool checks paths that start with body('...'), outputs('...')?['body'] or ?['body/...'], triggerBody() or triggerOutputs()?['body'].",
  },
  source: {
    heading: "Copy for the flow",
    root: "Where does this JSON come from?",
    body: "Body of an action: body('...')",
    outputs: "Outputs of an action: outputs('...')?['body']",
    composed: "Compose action: outputs('...')",
    trigger: "Trigger of the flow: triggerBody()",
    action: "Name of the action in the flow",
    reference: "Name used in expressions: {name}",
    envelope:
      "This JSON looks like the whole outputs of the action (statusCode, headers, body). The expressions below already start from the body: keep only the body part.",
    keepBody: "Keep only the body",
    empty: "Enter the action name as shown in the flow.",
    tooLong: "An action name has 80 characters at most.",
    refused:
      "The Logic Apps designer refuses these characters in an action name: {characters} Check the name in the flow.",
  },
  result: {
    selected: "Chosen value",
    empty: "(empty text)",
    hidden:
      "Another key with the same name follows: the expression does not read this value, but probably the last one.",
    precision:
      "This number exceeds the precision of JavaScript and Excel. The tool keeps it as is; in the flow, check it or ask the source for a text.",
    views: "What do you want to copy?",
    expression: "Expression",
    schema: "Parse JSON schema",
    table: "Table",
    path: "Expression of the value",
    paste: "Paste it in the Power Automate expression editor.",
    tooLong: "Power Automate limits an expression to 8,192 characters. This one is longer.",
    nullNote: "The value is null in this sample. For a replacement value:",
    fallback: "Expression with a replacement value",
    fallbackText: "to define",
    embedded: "This text holds JSON: expression to read it",
    embeddedNote:
      "Add the steps after the parenthesis, such as ?['id']. To explore this content, copy it and paste it in step 1.",
    embeddedCopy: "Copy the content of the text",
  },
  loop: {
    repeated:
      "Two loops have the same name: items() would read the wrong one. Give each its own name.",
    mixed:
      "The items of this list do not all have the same shape: reading a property on a text, a number or a list stops the flow. Filter the list first.",
    noList:
      "In this sample, another item does not have this nested list: the loop would stop with an error. As the input of this loop, use coalesce(expression, json('[]')).",
    heading: "For each item of the list",
    headingNested: "For each item of the {count} nested lists",
    base: "Apply to each",
    name: "Name of loop {level}",
    nameOne: "Name of the loop",
    input: "Input of the {name} loop",
    value: "Value inside the loop",
    item: "Current item",
    fields: "Properties of the current item",
    more: "The first {count} properties are shown. For another one, choose it in the tree.",
    empty:
      "The list is empty in this sample: its properties are unknown. Paste a response with at least one item.",
    without: "Without a loop",
    selectNote:
      "The Select action returns a list with this value for each item. Switch the Map field to text mode.",
    from: "From field",
    map: "Map field",
    first: "First item only, or null if the list is empty",
  },
  schema: {
    note: "Schema inferred from the chosen value. A property is required if every item has it. A property that is always null accepts any type. A case missing from the sample can make the action fail: complete it if needed.",
    tolerant: "Tolerant schema: accept null, absent properties and decimals",
    tolerantNote:
      "No property is required, null is accepted everywhere and an integer can become a decimal. The action still fails when a value changes type, such as a text instead of a number.",
    truncated: "Limited preview. The copy and the file are complete.",
    copy: "Copy the schema",
    download: "Download the schema",
    file: "schema.json",
  },
  table: {
    caption: "{rows} rows, {columns} columns",
    item: "value",
    empty: "The list is empty: no table to show.",
    absent: "absent",
    limited:
      "Preview limited to {rows} rows and {columns} columns. The copy and the file hold everything.",
    omitted: "{count} columns after the 200th are ignored.",
    copy: "Copy for Excel",
    download: "Download as CSV",
    note: "An absent property and a null value both give an empty cell in the copy. Text that looks like a formula gets a leading apostrophe.",
    separator: ",",
    decimal: ".",
    file: "table.csv",
  },
};
