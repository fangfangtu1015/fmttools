/**
 * Category index copy. Each entry is specific to its column so the index
 * pages are not near-duplicates of one another, and the FAQ answers here are the
 * exact strings the FAQPage schema is generated from.
 */
import type { CategoryId } from '@/lib/site'

export type CategoryCopy = {
  indexTitle: string
  indexDescription: string
  heading: string
  intro: string
  angle: string[]
  faqs: { question: string; answer: string }[]
  reading: { name: string; path: string; blurb: string }[]
}

export const CATEGORY_COPY: Record<CategoryId, CategoryCopy> = {
  'json-tools': {
    indexTitle: 'JSON Tools - Formatter, Validator & Minifier | FmtTools',
    indexDescription:
      'Free in-browser JSON tools: format and pretty-print JSON, validate it against RFC 8259 with exact error positions, and minify it while keeping numeric precision.',
    heading: 'JSON tools',
    intro:
      'Three pages over the same parser: one that re-indents a document, one that explains why it will not parse, and one that removes every byte RFC 8259 calls insignificant. All of them keep numbers as the exact literal you pasted — no JavaScript Number round trip — which is the difference between a formatter you can trust on an API payload and one that quietly rewrites 9007199254740993 to 9007199254740992.',
    angle: [
      'The formatter prints from an abstract syntax tree, so key order, duplicate member names and numeric literals survive the rewrite.',
      'The validator reports line, column and byte offset for the first problem, then the rest in order — fixing the earliest one is what stops cascading false positions.',
      'The minifier measures its own result: byte savings, gzip comparison where the browser supports it, and a round-trip check that proves the value is unchanged.',
    ],
    faqs: [
      {
        question: 'Do these JSON tools send my data anywhere?',
        answer:
          'No. Parsing, formatting and validation run in JavaScript inside your browser tab, so a payload never leaves the machine and there is no server-side log of it. That is also why the pages work offline once loaded and why there is no size limit other than your own memory — a 20 MB response is handled locally instead of being uploaded to someone else\'s queue.',
      },
      {
        question: 'Why does my formatted JSON differ from the original file?',
        answer:
          'Only whitespace and, if you ask for it, key order change. RFC 8259 §2 defines object order as unspecified and §6 defines whitespace as insignificant, so a formatter is free to normalise both. These pages keep the order you pasted by default and escape forward slashes nowhere, because RFC 8259 §7 dropped the JSON://\/..\/ escaping that the older ECMAScript JSON.parse (RFC 4627) inherited from JavaScript string literals.',
      },
      {
        question: 'Which page should I use for a file that will not parse?',
        answer:
          'Start with the validator: it names the offending token and the offset, and it flags the things a plain JSON.parse hides, such as a UTF-8 BOM, comments, single quotes, trailing commas and newline-delimited JSON. If the source is a log or a config export, repair mode on the formatter turns JavaScript-style syntax into valid JSON and lists every mechanical change it made.',
      },
    ],
    reading: [
      { name: 'JSON: The Complete Specification Guide', path: '/learn/json/', blurb: 'Grammar, the number rules, duplicate names and the MIME type.' },
      { name: 'Tools for Debugging HTTP APIs', path: '/use-cases/api-debugging/', blurb: 'A workflow for a response that arrives as one 2 MB line.' },
      { name: 'NDJSON and log analysis', path: '/use-cases/log-analysis/', blurb: 'Why every line parses but the file does not.' },
    ],
  },
  'format-converters': {
    indexTitle: 'Format Converters - CSV, JSON & YAML Both Ways | FmtTools',
    indexDescription:
      'Convert CSV to JSON, JSON to CSV, JSON to YAML and YAML to JSON in your browser, with delimiter detection, auditable type inference and coercion warnings.',
    heading: 'Format converters',
    intro:
      'Conversion between JSON, CSV and YAML is where data actually gets lost, because the two formats disagree about everything that is not a string: CSV has no types, no nesting and no escape for a field that contains the delimiter unless you quote it, and YAML assigns types by a set of implicit rules that changed between version 1.1 and 1.2. Each page here shows the decisions it is making instead of hiding them, so a zip code that turns into 12345 is visible at conversion time rather than after the import.',
    angle: [
      'CSV parsing is a state machine over RFC 4180 §2 rules — quoted fields, doubled quotes, embedded newlines, CRLF and a leading BOM — never a split on the delimiter.',
      'Type inference is opt-in and reported column by column, with a guard on integers above 2^53 − 1 that cannot survive a JavaScript number.',
      'YAML output quotes any plain scalar a 1.1 reader could coerce — NO, on, yes, ~, a sexagesimal-looking 1:30, a version string like 1.10.',
    ],
    faqs: [
      {
        question: 'Why does my CSV import produce the wrong number of columns?',
        answer:
          'Splitting on a comma is only correct when no field ever contains a comma, which RFC 4180 §2 lists as a permitted case: a field containing the delimiter MUST be enclosed in double quotes, and a field may also contain line breaks and quotes inside that enclosure. A quoted field with an embedded newline spans several physical lines, so a line-by-line split gives ragged rows. These converters read character by character with the enclosure state tracked, and report rows whose field count differs from the header.',
      },
      {
        question: 'Is it safe to let the converter guess column types?',
        answer:
          'It is safe when the guess is reported, which is what these pages do: every column that coerces shows its inferred type and how many values failed the rule. The dangerous cases are identifiers with a leading zero, 15-plus-digit numbers that exceed the 2^53 − 1 exact-integer limit, ISO dates a spreadsheet reformats, and anything starting with =, + or @ that a spreadsheet evaluates as a formula. Leaving inference off and treating every cell as a string is the correct default for a migration.',
      },
      {
        question: 'Which converter should I use to move a Kubernetes manifest?',
        answer:
          'YAML to JSON first if you want to see how the file actually resolves — that page lists every scalar whose resolved type depends on the spec edition, and expands anchors and merge keys, which is the only way to catch a replicaCount: 010 becoming 8 through octal interpretation. JSON to YAML going the other way quotes the values a 1.1 parser would reinterpret, so country codes and version strings stay strings.',
      },
    ],
    reading: [
      { name: 'CSV: The Complete Format Guide', path: '/learn/csv/', blurb: 'RFC 4180 quoting rules, sniffing, BOM and Excel damage.' },
      { name: 'YAML: The Complete Guide', path: '/learn/yaml/', blurb: 'Implicit typing, the Norway problem, anchors and tabs.' },
      { name: 'Tools for migrating data between systems', path: '/use-cases/data-migration/', blurb: 'The pre-flight audit that stops silent corruption.' },
    ],
  },
  'encoders-decoders': {
    indexTitle: 'Base64 & URL Encoder Decoder Online Tools | FmtTools',
    indexDescription:
      'Encode and decode Base64, base64url and percent-escaped URLs in your browser. Flag non-canonical padding, JWT segments and wrong-component escapes.',
    heading: 'Encoders and decoders',
    intro:
      'Encoding is where "it works when I paste it" stops being good enough. Base64 has two alphabets, optional padding, a canonical-form rule most decoders ignore, and line wrapping that belongs to MIME and PEM rather than the data; percent-encoding depends entirely on which component of a URI you are writing into, so the same value needs different escapes in a path, a query value and a form body. Both pages make those differences visible instead of picking one behaviour silently.',
    angle: [
      'The decoder recognises base64url by its characters, unpacks JWT segments, reads the MIME type off magic bytes and warns when trailing bits are not zero (RFC 4648 §3.5).',
      'Percent-encoding offers component, path, query-value, whole-URI and form modes, because encodeURIComponent is wrong for a query value containing "&" and for a path containing "/".',
      'Both pages normalise rather than merely translate: uppercase hex digits and literal unreserved characters per RFC 3986 §6.2.2.1, so equivalent URLs compare equal.',
    ],
    faqs: [
      {
        question: 'Is base64 encryption?',
        answer:
          'No, and treating it as such is a recurring source of leaked secrets. RFC 4648 describes a binary-to-text encoding: a reversible, keyless transformation with 64 symbols, so any valid value decodes without credentials. It exists to carry bytes through a channel that only accepts text — an email part, a JSON string, a URL segment, a PEM block. Anything genuinely private needs an authenticated cipher; base64 only changes the character set.',
      },
      {
        question: 'Why did my URL stop working after encoding it?',
        answer:
          'Usually because delimiters were encoded, or were not. RFC 3986 §2.2 reserves : / ? # [ ] @ ! $ & \' ( ) * + , ; = for their structural roles, so a "?" inside a query value must become %3F or the value ends early, while the "?" that starts the query must stay raw or the whole URL becomes one path. Component mode escapes "/" and turns a route-style value into %2F, which IIS and Apache normalise before routing and therefore reject. Pick the mode that matches the component you are writing.',
      },
      {
        question: 'What is the difference between base64 and base64url?',
        answer:
          'Same 6-bit packing, two alphabets. RFC 4648 §4 uses "+" and "/"; both are unsafe in URLs and filenames — "+" decodes to a space in a query string — so §5 replaces index 62 with "-" and index 63 with "_". JWTs (RFC 7515) additionally omit the "=" padding. A decoder that assumes the standard alphabet corrupts any base64url value containing "-" or "_", which is why the decode tab detects the alphabet from the characters present.',
      },
    ],
    reading: [
      { name: 'Base64: The Complete Encoding Guide', path: '/learn/base64/', blurb: 'The bit maths, the alphabets, padding and overhead.' },
      { name: 'Encoding tools with security consequences', path: '/use-cases/encoding/', blurb: 'alg "none", double decoding and canonical-form tricks.' },
      { name: 'Tools for debugging HTTP APIs', path: '/use-cases/api-debugging/', blurb: 'Decoding a token and reading its claims safely.' },
    ],
  },
  'code-generators': {
    indexTitle: 'JSON to TypeScript, Go, Java, Python & More | FmtTools',
    indexDescription:
      'Turn one JSON sample into TypeScript interfaces, Go structs, Java or C# classes, Python dataclasses, Rust, Kotlin or Swift types. Optional and null fields are kept apart, and anything the sample cannot pin down is reported instead of guessed.',
    heading: 'Code generators',
    intro:
      'You have a real payload and you need it as types you can compile against. Every page here takes the same sample and writes it in one language, so you can compare what each language needs before you commit to a shape. The sample is the whole input: a field that never appears is not in the model, a key that holds a string in one record and a number in another cannot become two fields, and both situations are reported rather than smoothed over. That is the honest limit of generating types from an example, and it is why the pages show you the decisions as a list you can read.',
    angle: [
      'The only choice you make is the name of the root type; everything else — nested types, array item types, maps keyed by ID — follows from the sample and is shown, not hidden.',
      'Optional and null are distinct: a key missing from some records is optional, a key that is present but null is nullable, and each language gets the construct it actually has for the difference.',
      'Where the sample cannot decide — a field holding two unrelated types, an integer past 2^53 or int64 range, an empty object — the output says which type it fell back to and why.',
    ],
    faqs: [
      {
        question: 'Will the generated types validate my JSON at runtime?',
        answer:
          'No. Every page produces declarations only: interfaces, structs or classes with the fields and types your sample implies. It does not produce a parser, a validator, a schema or a decoder, and it does not check a payload against anything. Deserialisation is still your library\'s job — Jackson, System.Text.Json, kotlinx.serialization, serde, Codable synthesis — with the attributes those libraries read already placed on the fields where the JSON name had to change.',
      },
      {
        question: 'Why is a field that is sometimes missing typed the same as a field that is sometimes null?',
        answer:
          'They are not the same, and the output keeps them apart where the language allows it. A key absent from some objects is optional; a key present with the value null is nullable. TypeScript separates them with "?" versus "| null", Go uses omitempty versus a pointer, and Python, Rust, Kotlin, Swift and C# each get their own construct for the difference. What the tool cannot tell you is whether a field that is null today will hold a value tomorrow — that is a fact about your API, not about the sample you pasted.',
      },
      {
        question: 'What happens if two records give the same key different types?',
        answer:
          'The field cannot be given one precise type, so it degrades to the language\'s widest type and the page lists it under the decisions it had to make: unknown in TypeScript, any in Go, Object in Java and Kotlin, JsonElement in C#, serde_json::Value in Rust, Any in Python, and a JSONValue enum in Swift. That is a signal to look at the source — usually the field is a union the API documents, or one of the records is malformed — rather than a type to ship as-is.',
      },
    ],
    reading: [
      { name: 'JSON: The Complete Specification Guide', path: '/learn/json/', blurb: 'Why numbers and duplicate keys decide what a type can say.' },
      { name: 'Tools for debugging HTTP APIs', path: '/use-cases/api-debugging/', blurb: 'Reading a response before deciding its shape.' },
      { name: 'Tools for migrating data between systems', path: '/use-cases/data-migration/', blurb: 'Where inferred types stop matching the destination.' },
    ],
  },
  'markup-tools': {
    indexTitle: 'SQL, HTML & CSS Formatters and Converters | FmtTools',
    indexDescription:
      'Format or minify SQL, convert INSERT rows to JSON, move between HTML and Markdown, re-indent HTML and shrink CSS — every page states what it will not touch before you paste.',
    heading: 'Markup and query tools',
    intro:
      'Two kinds of text land here: queries you have to read before you dare run them, and markup you have to hand to someone else. The SQL pages re-indent a statement without altering what is inside quotes, reduce it to one line, or read INSERT rows out into a JSON array keyed by the declared columns. The markup pages move the other way: HTML to Markdown, Markdown back to an HTML fragment, an indented HTML copy with every tag reproduced exactly, and a CSS file with comments and dead whitespace removed but not one value rewritten. Where a converter cannot express something — a merged table cell, a raw HTML tag in Markdown source, an SQL expression that is not a literal — the page says so rather than approximating it.',
    angle: [
      'The SQL pages change only what is not quoted: string literals, comments and quoted identifiers print exactly as typed, and the minifier keeps MySQL /*! */ hints because the server executes them.',
      'The HTML pages never repair your markup: tags come back exactly as written, so a missing close tag stays missing instead of being silently invented.',
      'Markdown output follows CommonMark plus GFM tables, and raw HTML inside Markdown source is escaped rather than passed through, so the converted fragment cannot execute what the source contained.',
    ],
    faqs: [
      {
        question: 'Does the SQL formatter validate my query?',
        answer:
          'No. It re-indents tokens; it does not connect to a database, knows no dialect grammar and does not check table or column names. A misspelled keyword is printed as an ordinary word, and nothing is flagged. The one page that must parse structure is SQL to JSON, and it reports the line and column of each INSERT it cannot read rather than guessing.',
      },
      {
        question: 'What happens to HTML tables that Markdown cannot represent?',
        answer:
          'Merged cells lose their span: a cell with colspan or rowspan appears once in source order, and short rows are padded with empty cells. A table with no header row gets an empty header line, because a GFM pipe table is defined by its delimiter row. Anything inside a cell that Markdown has no syntax for is unwrapped to this text. For a table whose meaning depends on the merged cells, keep the HTML rather than replace it with pipes.',
      },
      {
        question: 'Does the CSS minifier shorten colours or drop units?',
        answer:
          'No. It removes comments and whitespace and nothing else: #ffffff stays #ffffff, 0px stays 0px, and url(...) and quoted strings come through byte for byte. The space before a colon is kept when a selector needs it, so a :hover and a:hover do not collapse into the same rule. Compressing values is left to build tools such as cssnano or Lightning CSS, which make those rewrites deliberately and can be configured.',
      },
    ],
    reading: [
      { name: 'JSON: The Complete Specification Guide', path: '/learn/json/', blurb: 'The number and string rules SQL rows are mapped onto.' },
      { name: 'Tools for debugging HTTP APIs', path: '/use-cases/api-debugging/', blurb: 'Where HTML arrives when you expected JSON.' },
      { name: 'Tools for reading structured logs', path: '/use-cases/log-analysis/', blurb: 'Turning line-delimited output into something queryable.' },
    ],
  },
}
