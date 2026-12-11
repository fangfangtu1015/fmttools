/**
 * Editor copy for every tool page. Kept in one module so the visible
 * text and the JSON-LD (featureList, HowTo steps, FAQPage) are generated from
 * the same arrays and can never drift apart.
 *
 * Strings here are markdown-lite: [label](/path/), code spans in backticks
 * (a run of backticks matches a closing run of the same length, so
 * `` `col` `` renders a code span containing backticks), and **bold**.
 * `features` also feeds schema.org featureList (markdown stripped before
 * serialising) and the category-card chips, so keep each entry short.
 */

export type ToolCopy = {
  categoryName: string
  schemaCategory: string
  intro: string
  whatItDoesHeading: string
  whatItDoes: string[]
  featuresHeading: string
  features: string[]
  howHeading: string
  howIntro: string
  steps: { title: string; body: string }[]
  table?: { heading: string; caption: string; head: string[]; rows: string[][]; foot: string }
  privacyNote: string
  faqs: { question: string; answer: string }[]
  specs: { label: string; href: string; detail: string }[]
  guides: { path: string; name: string; blurb: string }[]
}

export const TOOL_COPY: Record<string, ToolCopy> = {
  'json-formatter': {
    categoryName: 'JSON tools',
    schemaCategory: 'Formatter',
    intro:
      'Paste minified or badly indented JSON and get back a document you can actually read — with key order, number literals and duplicate members preserved exactly as they were written, and every syntax problem pinned to a line and column.',
    whatItDoesHeading: 'A printer that re-indents without rewriting your data',
    whatItDoes: [
      'Most online formatters parse with `JSON.parse` and print with `JSON.stringify`. That silently changes your data: a 17-digit identifier becomes a rounded double, a repeated key disappears, and the order you depended on in a diff is gone. This tool parses the text into an abstract syntax tree that keeps each member and each numeric literal as written, then prints that tree. The only thing that changes is whitespace.',
      'Choose two spaces, four spaces, a tab, or a custom width, and the output is stable — run it twice and the second pass is byte-identical. That matters when a formatted file lands in version control, because an unstable printer produces churn in every review.',
      'When the input is not valid JSON, the formatter does not guess. It reports the first error position, the token it expected, and — where a fix is unambiguous — offers a repair pass that converts JavaScript-style object keys, single quotes, trailing commas, comments and unquoted strings into conforming JSON and lists every change it made.',
    ],
    featuresHeading: 'What the formatter does with your document',
    features: [
      'Two, four, tab or custom indentation with byte-stable output',
      'Key order preserved exactly as written',
      'Numeric literals kept verbatim, so big integers survive',
      'Duplicate member names retained rather than collapsed',
      'Unicode kept as-is or escaped to \\u sequences',
      'Optional key sorting ascending, descending or by first-seen',
      'Syntax errors pinned to line, column and byte offset',
      'Optional repair pass for JSON5-style input with a change log',
      'Drag-and-drop or pick a .json, .txt, .ndjson or .log file',
      'Download the result, copy it, or see size and node counts',
    ],
    howHeading: 'How to format a JSON string',
    howIntro: 'Three steps, all of them local to this tab.',
    steps: [
      {
        title: 'Paste or drop the JSON',
        body: 'Type into the input pane, paste a response body, or drag a file onto it. A minified single-line payload is fine — the parser works on characters, not lines.',
      },
      {
        title: 'Pick indentation and escaping',
        body: 'Two spaces is the convention for most JavaScript and API work; four is common in Python-adjacent configs; a tab suits documents reviewed in an editor with tab-width settings.',
      },
      {
        title: 'Read the diagnostics before you trust the output',
        body: 'Warnings tell you what a normal parser would have hidden: duplicate keys, integers above 2^53-1, a leading byte-order mark, or a file of newline-separated records rather than one document.',
      },
      {
        title: 'Copy or download the result',
        body: 'Copy to the clipboard or save as a .json file. The status bar reports characters, bytes, lines, depth and how many members were touched.',
      },
    ],
    table: {
      heading: 'Formatting options and what each one changes',
      caption: 'Every option in the toolbar, its default, and the effect on the printed document.',
      head: ['Option', 'Default', 'Effect'],
      rows: [
        ['Indent', '2 spaces', 'Width of one nesting level. Output is stable for any fixed value.'],
        ['Key order', 'Keep as written', 'Sorting is opt-in; keeping order preserves diffs and semantic ordering in JSON Schema `properties`.'],
        ['Number literals', 'Verbatim', 'Prints the exact characters from the input, so `9007199254740993` survives instead of becoming `9007199254740992`.'],
        ['Unicode', 'Kept raw', 'Switching to escapes turns `€` into `\\u20ac`, which is the same string but readable in a legacy transport.'],
        ['Repair mode', 'Off', 'Accepts single quotes, unquoted keys, comments, trailing commas and `NaN`, then logs each substitution.'],
        ['Line ending', 'LF', 'CRLF for Windows editors that insist on it.'],
      ],
      foot: 'Nothing in this table is configurable server-side; the options exist only in this tab and are not remembered between visits.',
    },
    privacyNote:
      'The text never leaves the tab. Parsing happens in JavaScript in your browser, so an offline machine with the page already loaded still formats successfully — there is no upload request to fail.',
    faqs: [
      {
        question: 'Does this formatter keep duplicate keys?',
        answer:
          'Yes. RFC 8259 §4 says names in an object SHOULD be unique but does not forbid repeats, and `JSON.parse` keeps only the last value for a duplicated name. This tool works from the parsed syntax tree, so printing preserves both members and the warning tells you the collision is there.',
      },
      {
        question: 'Why does my long ID change when I format it elsewhere?',
        answer:
          'Because that tool converted the number to an IEEE-754 double. Doubles hold 53 bits of mantissa, so integers above 9007199254740991 (2^53 − 1) lose their low bits. Here the digits are printed exactly as typed; see the [JSON validator](/json-tools/validator/) for the warning.',
      },
      {
        question: 'Can it format NDJSON or a log file?',
        answer:
          'A file where each line is its own JSON document is not one valid document, so the formatter detects that shape, reports the record count and formats each line, then joins them back with newlines rather than inventing an array you did not ask for.',
      },
      {
        question: 'What is the largest file it can handle?',
        answer:
          'Roughly a few hundred megabytes of text on a typical laptop, limited by the tab heap rather than any hard cap in the code. Above that, use a streaming parser such as `jq`, Go `json.Decoder` or Python `ijson`.',
      },
      {
        question: 'Does it sort keys alphabetically?',
        answer:
          'Only if you ask. Sorting is offered ascending, descending and numerically for object-like keys, because a sorted diff of a stable document is often more readable — but key order can carry meaning, so keeping it is the default.',
      },
      {
        question: 'Is formatted JSON slower to send over the network?',
        answer:
          'Yes, and measurably so: indentation is pure overhead. Format for reading and use the [JSON minifier](/json-tools/minify/) for transport; gzip typically shrinks the difference to a few percent, which is why pretty-printing in development is acceptable and in production is not.',
      },
      {
        question: 'What does this do that a paste box does not?',
        answer:
          'It parses to a syntax tree that keeps the literal characters of every number, so a snowflake ID such as `9007199254740993` prints with all sixteen digits instead of being rounded by the double-precision conversion `JSON.parse` performs before anything is printed. On top of that it reports duplicate names, marks the line and column of every syntax problem, recognises NDJSON, and cites the RFC 8259 clause behind each diagnostic so the message can be checked against the standard rather than taken on faith.',
      },
    ],
    specs: [
      {
        label: 'RFC 8259 §2 — JSON grammar',
        href: 'https://datatracker.ietf.org/doc/html/rfc8259#section-2',
        detail: 'The production the formatter accepts: array, object, number, string, true, false, null and the insignificant-whitespace set.',
      },
      {
        label: 'RFC 8259 §4 — Objects',
        href: 'https://datatracker.ietf.org/doc/html/rfc8259#section-4',
        detail: 'Names SHOULD be unique. The clause behind the duplicate-key warning and the decision to keep both members.',
      },
      {
        label: 'RFC 8259 §6 — Numbers',
        href: 'https://datatracker.ietf.org/doc/html/rfc8259#section-6',
        detail: 'Interoperability note that implementations may limit digit precision; the reason numeric literals are printed verbatim.',
      },
      {
        label: 'ECMA-404 — The JSON Data Interchange Syntax',
        href: 'https://www.ecma-international.org/publications-and-standards/standards/ecma-404/',
        detail: 'The identical grammar published as a European standard, referenced for the definition of a well-formed document.',
      },
    ],
    guides: [
      { path: '/learn/json/', name: 'JSON: the complete specification guide', blurb: 'Grammar, number rules, duplicate names and the errors parsers hide.' },
      { path: '/json-tools/validator/', name: 'JSON Validator', blurb: 'Diagnose a document that will not parse.' },
      { path: '/json-tools/minify/', name: 'JSON Minifier', blurb: 'Strip the whitespace again for transport.' },
    ],
  },

  'json-validator': {
    categoryName: 'JSON tools',
    schemaCategory: 'Validator',
    intro:
      'A validator that answers two questions a `JSON.parse` call cannot: exactly where the document stops being valid, and what a lenient parser would have quietly changed even when it succeeds.',
    whatItDoesHeading: 'Position-precise errors, plus the warnings that survive a successful parse',
    whatItDoes: [
      'The parser is written against the RFC 8259 grammar rather than delegated to `JSON.parse`, so an error carries a byte offset, a line, a column, the token found, the set of tokens expected, and a short note naming the clause. For a two-megabyte single-line response, that is the difference between a five-minute fix and an afternoon.',
      'A document can be valid and still be a problem. Duplicate member names, integers wider than the 53-bit mantissa, values that are `NaN` or `Infinity` in disguise, a leading byte-order mark, comments, and files of newline-delimited records all get flagged with the position and the consequence, not just a red cross.',
      'The result panel reports the shape of the document — depth, member count, array lengths, the largest collection, whether the root is an array — so you can see whether a payload has the structure your code expects before you write against it.',
    ],
    featuresHeading: 'What validation reports',
    features: [
      'Every syntax error with line, column and byte offset',
      'Expected-versus-found token description',
      'Duplicate member name detection with both positions',
      'Unsafe integer detection above 2^53 − 1',
      'BOM, comment, single-quote and trailing-comma diagnosis',
      'NDJSON and JSON text sequence recognition',
      'Control characters and lone surrogates inside strings',
      'Depth, member, node and array-length statistics',
      'Structural outline of the document before and after the error',
      'Repair suggestion when the deviation is mechanical',
    ],
    howHeading: 'How to validate JSON',
    howIntro: 'Validation runs as you type; nothing needs to be submitted.',
    steps: [
      { title: 'Paste the document', body: 'The status banner updates on every change. A green banner means the grammar is satisfied, not that the values are safe — read the warnings too.' },
      { title: 'Work down the diagnostics list', body: 'Errors are ordered by position. Fix the first one and re-read: a single missing comma can produce a cascade of later errors that were never real.' },
      { title: 'Check the statistics against your expectation', body: 'Depth, member count and the largest array tell you whether you are looking at one record, a page of them, or a dictionary keyed by ID.' },
      { title: 'Use the outline to find the path', body: 'The structural preview shows keys down to a chosen depth, which is how you locate the field a schema or a JSONPath expression should target.' },
    ],
    table: {
      heading: 'What each diagnostic means',
      caption: 'The codes this validator emits, whether they block parsing, and the practical consequence.',
      head: ['Diagnostic', 'Severity', 'Consequence'],
      rows: [
        ['Unexpected token', 'Error', 'The grammar is violated at that offset; nothing parses until it is fixed.'],
        ['Duplicate member name', 'Warning', 'Valid JSON, but `JSON.parse` keeps only the last value; one of the two is silently gone.'],
        ['Integer above 2^53 − 1', 'Warning', 'Valid JSON, but JavaScript arithmetic will round it. Quote the value or read it as a string.'],
        ['Byte-order mark', 'Warning', 'Parses in browsers, rejected by many strict back-end parsers, including some JSON libraries.'],
        ['Comments present', 'Error', 'Not JSON. It is JSON5 or a configuration dialect; convert before sending it to an API.'],
        ['Trailing comma', 'Error', 'Allowed in JavaScript literals, forbidden by RFC 8259 §2.'],
        ['One value per line', 'Info', 'NDJSON or an RFC 7464 JSON text sequence, not a single document.'],
        ['Unescaped control character', 'Error', 'Characters below U+0020 must be escaped inside a string per RFC 8259 §7.'],
      ],
      foot: 'Severity reflects the specification, not this tool: only Error rows make the document invalid JSON.',
    },
    privacyNote:
      'Validation is local by construction. The document is never posted anywhere, so a payload containing production credentials, personal data or unreleased API shapes stays on your machine.',
    faqs: [
      {
        question: 'Why is my JSON invalid when it parses in JavaScript?',
        answer:
          'Because the file is not JSON but a JavaScript object literal: unquoted keys, single quotes, trailing commas, comments, or values like `undefined` and `NaN`. `eval` tolerates those; a conforming parser must not. The validator names the exact offset where the divergence starts.',
      },
      {
        question: 'Is a duplicate key an error?',
        answer:
          'No — it is a warning. RFC 8259 §4 says names SHOULD be unique, which is advice, not a requirement, and the ABNF admits the duplicate. The practical risk is that every `JSON.parse` implementation you will meet keeps the last value, so the earlier one is lost. [JSON Formatter](/json-tools/formatter/) prints both.',
      },
      {
        question: 'What is the biggest integer JSON can hold exactly?',
        answer:
          'JSON itself imposes no limit on digits. The limit comes from the reader: an IEEE-754 double represents integers exactly up to 9007199254740991, so the validator warns above that because most consumers are JavaScript, and beyond it the value should be a string.',
      },
      {
        question: 'Can it check my JSON against a schema?',
        answer:
          'No. This tool answers "is this well-formed, and what would a parser do to it". Structural validation against a contract is a different problem — use a JSON Schema 2020-12 validator such as Ajv for that; see the [JSON guide](/learn/json/).',
      },
      {
        question: 'Why does it say my file is NDJSON?',
        answer:
          'Because it contains several complete JSON documents separated by newlines, which is a valid log and transport format but not one JSON document. Wrapping the lines in an array is what the formatter offers; RFC 7468 defines the sequence form with a record-separator character.',
      },
      {
        question: 'Does it validate UTF-8 encoding?',
        answer:
          'It reports lone surrogates and unescaped control characters inside strings, and detects a leading BOM. For byte-level encoding checks on a response, look at the `charset` header and the `content-encoding` claim, then decode with the [Base64 decoder](/encoders-decoders/base64/).',
      },
      {
        question: 'What does the report contain beyond pass or fail?',
        answer:
          'Every diagnostic carries a line, a column and a byte offset plus the rule it broke, and errors after the first are listed too, in source order, with a note that fixing the earliest one is usually what removes the rest. Alongside the errors it reports what a successful `JSON.parse` hides: duplicate names, integers outside 2^53 − 1, a leading BOM, comments, and a file that is actually NDJSON.',
      },
    ],
    specs: [
      {
        label: 'RFC 8259 §2 — Products',
        href: 'https://datatracker.ietf.org/doc/html/rfc8259#section-2',
        detail: 'The ABNF the validator implements, including which characters count as whitespace.',
      },
      {
        label: 'RFC 8259 §7 — Strings',
        href: 'https://datatracker.ietf.org/doc/html/rfc8259#section-7',
        detail: 'Requires escaping of the code points U+0000 through U+001F; the source of the control-character error.',
      },
      {
        label: 'RFC 8259 §8.1 — JSON text security',
        href: 'https://datatracker.ietf.org/doc/html/rfc8259#section-8.1',
        detail: 'Interoperability and duplicate-name considerations the warning list is built on.',
      },
      {
        label: 'RFC 7464 — JSON text sequences',
        href: 'https://datatracker.ietf.org/doc/html/rfc7464',
        detail: 'The record-separator framing this tool recognises when a file is a stream of values.',
      },
    ],
    guides: [
      { path: '/json-tools/formatter/', name: 'JSON Formatter', blurb: 'Re-indent a document you have just fixed.' },
      { path: '/learn/json/', name: 'JSON complete guide', blurb: 'What the grammar permits and what implementations do anyway.' },
      { path: '/use-cases/api-debugging/', name: 'API debugging tools', blurb: 'A triage order for unreadable responses.' },
    ],
  },

  'json-minify': {
    categoryName: 'JSON tools',
    schemaCategory: 'Compressor',
    intro:
      'Remove the whitespace that RFC 8259 calls insignificant, then show the byte delta, prove the round trip and keep every digit of every number intact.',
    whatItDoesHeading: 'Minification you can verify rather than trust',
    whatItDoes: [
      'Minifying correctly is harder than deleting spaces: whitespace inside a string is data. A naive regular expression that strips `\n` or collapses `\\s+` corrupts documents whose values contain line breaks, and it is a classic source of silently mangled templates and multi-line messages. This tool parses first and only removes whitespace that the grammar classifies as insignificant.',
      'The result panel reports input bytes, output bytes, the saving in bytes and percent, and — where the browser exposes the Compression Streams API — the size of both after gzip, because the interesting question is usually "is minifying before gzip still worth it" and the honest answer depends on how repetitive the document is.',
      'Minification is re-parsed and compared structurally against the input. If the two do not agree, the tool says so instead of handing you a smaller file that means something different.',
    ],
    featuresHeading: 'What the minifier reports and preserves',
    features: [
      'Whitespace removal that never touches string contents',
      'Byte and percentage savings against the original',
      'gzip comparison when the browser supports Compression Streams',
      'Numeric literals preserved exactly',
      'Duplicate members preserved rather than collapsed',
      'Optional escaping of non-ASCII to \\u sequences',
      'Round-trip verification against the parsed input',
      'Line and record counts before and after',
      'Download as .json with the byte count in the filename label',
      'NDJSON detected and reported instead of silently joined',
    ],
    howHeading: 'How to minify JSON',
    howIntro: 'The same three motions as any converter, with a verification step you should not skip.',
    steps: [
      { title: 'Paste the pretty-printed document', body: 'If you received it from the [JSON formatter](/json-tools/formatter/), paste that output directly — the minifier is the inverse pass.' },
      { title: 'Decide on non-ASCII handling', body: 'Leaving Unicode raw is smaller for UTF-8 payloads of Latin text; escaping to `\\u00e9` helps only when the transport cannot carry UTF-8.' },
      { title: 'Read the savings, not just the size', body: 'The panel shows bytes removed and percent. A document that was 90 percent indentation has nowhere near the same post-gzip gain as one with long repeated strings.' },
      { title: 'Confirm the round trip', body: 'The tool re-parses the minified output and compares it to the original tree. If verification fails, the input contained something the grammar does not allow.' },
    ],
    table: {
      heading: 'Where minification actually pays',
      caption: 'Approximate effect of removing whitespace before gzip, by document shape.',
      head: ['Document shape', 'Whitespace share', 'After gzip, minify still helps?'],
      rows: [
        ['Deeply nested, short keys, lots of structure', 'High — often 40-70%', 'Yes; structural tokens dominate and gzip cannot infer your indentation.'],
        ['Long repeated string values, log payloads', 'Low', 'Marginally; gzip already collapses the repetition.'],
        ['Array of many small records', 'High', 'Yes, and the win scales with record count.'],
        ['Base64 blobs in string fields', 'Very low', 'No; encoded payloads are near-incompressible and untouched by whitespace removal.'],
      ],
      foot: 'Shares are the ratio of insignificant whitespace in the formatted document, which the size report prints as a number you can check rather than a claim to take on faith.',
    },
    privacyNote:
      'Everything happens in the tab, including the gzip comparison, which uses the browser Compression Streams API rather than a server. If the API is unavailable, the gzip row is omitted instead of approximated.',
    faqs: [
      {
        question: 'Does minifying JSON change the data?',
        answer:
          'Not if it is done correctly. RFC 8259 §2 defines space, tab, LF and CR outside strings as insignificant. Minification becomes corruption the moment a naive implementation removes whitespace inside a string value, which is why this tool parses before it prints.',
      },
      {
        question: 'Should I minify before storing or before sending?',
        answer:
          'Sending, yes, if you are not already compressing the transport. Storing minified is usually a mistake: you lose readable diffs, and object storage or a database column costs you little per byte compared with the review time you will spend on an unreadable fixture.',
      },
      {
        question: 'Is minified JSON faster to parse?',
        answer:
          'Marginally, because the parser skips fewer characters, but the difference is dwarfed by allocation for large documents. If parse time is your bottleneck, the fix is a smaller payload or a different encoding, not fewer spaces.',
      },
      {
        question: 'Why is my minified file still large?',
        answer:
          'Because the size was data, not formatting. Check the whitespace share in the report: a document that shrinks 5 percent had almost no indentation to remove, and the next step is dropping fields or paginating.',
      },
      {
        question: 'Can it un-minify as well?',
        answer:
          'That is the [JSON formatter](/json-tools/formatter/), in the same column. Both directions operate on the same syntax tree, which is why a format-then-minify round trip is byte-identical to the original minified form.',
      },
      {
        question: 'How do I know minification left the data alone?',
        answer:
          'The output is re-parsed and compared member by member against the tree built from the input, so equality is proved on the value rather than assumed from the character count — and the number literals that survive are the characters you typed, not a double-precision approximation. The panel shows bytes before and after plus a gzip comparison of both, because whitespace removal is where the win is and re-encoding is where it usually is not.',
      },
    ],
    specs: [
      {
        label: 'RFC 8259 §2 — Whitespace',
        href: 'https://datatracker.ietf.org/doc/html/rfc8259#section-2',
        detail: 'Defines exactly which characters may be removed: space, tab, line feed and carriage return.',
      },
      {
        label: 'RFC 8259 §8.1 — Parsing security considerations',
        href: 'https://datatracker.ietf.org/doc/html/rfc8259#section-8.1',
        detail: 'Why duplicate names and precision loss must be preserved by a rewriter instead of normalised away.',
      },
      {
        label: 'RFC 9110 §8.4 — Content coding',
        href: 'https://datatracker.ietf.org/doc/html/rfc9110#section-8.4',
        detail: 'How gzip and the `Content-Encoding` header interact with a minified body.',
      },
    ],
    guides: [
      { path: '/json-tools/formatter/', name: 'JSON Formatter', blurb: 'The inverse operation, on the same tree.' },
      { path: '/use-cases/test-data/', name: 'Test data tools', blurb: 'Committing fixtures small enough to read.' },
      { path: '/learn/json/', name: 'JSON complete guide', blurb: 'What insignificant whitespace actually means.' },
    ],
  },

  'csv-to-json': {
    categoryName: 'Format converters',
    schemaCategory: 'Converter',
    intro:
      'A CSV reader that follows RFC 4180 rather than `split(",")`: quoted fields, embedded commas, newlines inside cells, doubled quotes, CRLF, BOM and a delimiter it works out from your data instead of assuming.',
    whatItDoesHeading: 'Parsing is a state machine, and typing is a decision',
    whatItDoes: [
      'RFC 4180 defines a CSV file as records of fields separated by commas, with an optional header row, fields that may be quoted, and quotes inside a quoted field escaped by doubling. Because a quoted field may contain a comma *and* a line break, no implementation that splits on newlines and then on commas is correct. This tool is a single-pass state machine over characters, which is why a cell containing `"Revenue, net\\r\\n2025"` arrives as one value.',
      'The delimiter is inferred by counting consistent occurrences of comma, tab, semicolon and pipe across the first records, and the reason it chose one is printed — so a semicolon file exported from a European locale is not silently converted into one enormous column.',
      'Turning text into typed JSON is where corruption happens, so it is explicit and auditable. Each column gets a reported inferred type, example values, a null count and a `mixed` flag when the column refuses to be one thing. Numbers above 2^53 − 1 are kept as strings regardless of the mode, because a JSON number that overflows a double is a data-loss event.',
    ],
    featuresHeading: 'Conversion controls and diagnostics',
    features: [
      'Automatic delimiter detection with the reason reported',
      'RFC 4180 double-quote escaping and a backslash alternative',
      'Header row on or off, with generated keys when off',
      'Array-of-objects, array-of-arrays or object-of-arrays output',
      'Type inference off, safe or aggressive',
      'Empty versus null controlled by an explicit null-token list',
      'Ragged row, duplicate header and blank header reporting',
      'Precision-loss guard for identifiers above 2^53 − 1',
      'Spreadsheet damage audit listing risky cells and the fix',
      'Row and column counts, plus a downloadable .json result',
    ],
    howHeading: 'How to convert CSV to JSON',
    howIntro: 'The order matters: look at the parse report before you look at the JSON.',
    steps: [
      { title: 'Drop the CSV file or paste its text', body: 'Drag a .csv or .tsv onto the input pane. Files opened in Excel and saved as CSV-US-ASCII frequently carry Windows-1252 bytes; the panel warns when high-bit characters appear without a UTF-8 BOM.' },
      { title: 'Confirm the delimiter and header settings', body: 'The detected delimiter is printed with its evidence. Override it only when your file legitimately looks ambiguous, such as a single-column export.' },
      { title: 'Choose how conservative typing should be', body: 'Safe mode types only unambiguous integers, floats and booleans and leaves anything that could be an identifier alone. Aggressive mode also converts date-like and leading-zero strings, which is exactly where zip codes go wrong.' },
      { title: 'Read the issues before downloading', body: 'Ragged rows, duplicate headers, cells that overflow the safe integer range and formula-looking values are each listed with row and column so the fix is in the source, not in the JSON.' },
    ],
    table: {
      heading: 'Type inference, mode by mode',
      caption: 'What each inference setting does to the same set of cell values.',
      head: ['Cell', 'None', 'Safe', 'Aggressive'],
      rows: [
        ['`42`', '`"42"`', '`42`', '`42`'],
        ['`0042`', '`"0042"`', '`"0042"`', '`42` — leading zeros lost'],
        ['`9007199254740993`', '`"9007199254740993"`', '`"9007199254740993"`', '`"9007199254740993"` — guard holds'],
        ['`N`', '`"N"`', '`"N"`', '`"N"`'],
        ['`2025-01-07`', '`"2025-01-07"`', '`"2025-01-07"`', '`"2025-01-07"` — never a bare number'],
        ['empty', '`""`', '`null`', '`null`'],
      ],
      foot: 'Aggressive mode is offered for machine-generated files with a known schema; for anything a human edited, Safe is the setting that keeps your identifiers intact.',
    },
    privacyNote:
      'The file is read with `FileReader` inside this tab and never sent anywhere. That is the property that makes it usable on exports containing personal data or customer identifiers.',
    faqs: [
      {
        question: 'Can I just split the file on commas?',
        answer:
          'No. RFC 4180 §2 permits a quoted field to contain commas and line breaks, so both the line split and the field split can be wrong. The only correct approach is a character state machine that tracks whether it is inside quotes; see the [CSV guide](/learn/csv/) for the two-stage grammar.',
      },
      {
        question: 'Why did my zip code lose its leading zero?',
        answer:
          'Something between you and the JSON converted the column to a number — usually Excel on open, or an inferring parser. Keep type inference on Safe and the value arrives as a string; the issues list flags columns where leading zeros appear at all.',
      },
      {
        question: 'What delimiter does it detect automatically?',
        answer:
          'Comma, tab, semicolon or pipe, chosen by which one splits every sampled record into the same field count most consistently. The reason string tells you the winner and the runner-up, so a wrong guess is visible rather than silent.',
      },
      {
        question: 'How do I get an array of arrays instead of objects?',
        answer:
          'Set the output shape to array-of-arrays, which keeps column order and emits no keys — useful for database `COPY` and `INSERT` statements. Object-of-arrays is the column-oriented shape that analytics tools prefer.',
      },
      {
        question: 'Does it handle huge CSV files?',
        answer:
          'Up to what your tab can hold: several hundred megabytes on a typical laptop. Above that the browser is the wrong tool and you want a streaming reader — Go `encoding/csv`, Python `csv` with an iterator, DuckDB `read_csv`, or `csvtk`.',
      },
      {
        question: 'What is the spreadsheet damage audit?',
        answer:
          'A pass over the parsed model that reports cells a spreadsheet application is likely to reinterpret: long numerics, values that look like formulas, strings resembling dates, and gene-symbol-style tokens. Each row names the risk and the fix, and it is the same check the [JSON to CSV](/format-converters/json-to-csv/) direction applies on the way out.',
      },
      {
        question: 'Why does the converter explain its delimiter and typing decisions?',
        answer:
          'Because neither is something the file can confirm. Candidate delimiters are scored on header and row consistency and the winner is named with a field-count histogram, so a wrong sniff is visible instead of silent — RFC 4180 only says commas, tabs and semicolons are common, and Excel localises the separator to ";" where the decimal mark is a comma. Every coerced column is listed with the rule applied and how many values satisfied or failed it, and integer strings longer than 15 digits or carrying a leading zero stay strings unless you override that.',
      },
    ],
    specs: [
      {
        label: 'RFC 4180 §2 — Syntax',
        href: 'https://datatracker.ietf.org/doc/html/rfc4180#section-2',
        detail: 'The seven field, record and quoting rules this parser implements.',
      },
      {
        label: 'RFC 4180 §3 — MIME media type',
        href: 'https://datatracker.ietf.org/doc/html/rfc4180#section-3',
        detail: 'text/csv registration and the charset guidance behind the encoding warnings.',
      },
      {
        label: 'RFC 3629 — UTF-8',
        href: 'https://datatracker.ietf.org/doc/html/rfc3629',
        detail: 'Why a BOM is allowed at the start of a UTF-8 file and must be stripped before the first header cell.',
      },
      {
        label: 'OWASP — CSV injection',
        href: 'https://owasp.org/www-community/attacks/CSV_Injection',
        detail: 'The formula-leading characters the audit reports on exported and imported files alike.',
      },
    ],
    guides: [
      { path: '/format-converters/json-to-csv/', name: 'JSON to CSV', blurb: 'The other direction, with flattening choices.' },
      { path: '/learn/csv/', name: 'CSV complete guide', blurb: 'Quoting rules, delimiters and the Excel problem.' },
      { path: '/use-cases/data-migration/', name: 'Data migration tools', blurb: 'Column typing decisions before a load, not after.' },
    ],
  },

  'json-to-csv': {
    categoryName: 'Format converters',
    schemaCategory: 'Converter',
    intro:
      'Flatten an array of objects — or a nested API response — into a rectangular file with a column set you can defend, quoting that satisfies RFC 4180, and a warning list for everything a spreadsheet will do to it afterwards.',
    whatItDoesHeading: 'Every flattening decision is a column you have to explain',
    whatItDoes: [
      'JSON is a tree; CSV is a grid, and there is no single correct projection between them. This tool makes the projection explicit. It accepts an array of objects, an array of arrays, a dictionary whose values are objects, or a single object, and reports the shape it detected before it commits to columns.',
      'Nested objects become composite columns — `address.city`, `address_city` or `address[city]` — to a depth you set, and arrays are handled three ways: indexed columns, joined with a separator, or JSON-encoded into one cell. There is no universally right choice, so the tool states which one it took and how many cells were affected.',
      'Ragged records are unioned rather than truncated: a key present in only one record still gets a column, and the count of records missing it is reported. On the way out, quoting is applied per RFC 4180 §2.6 — any field containing the delimiter, a quote or a line break is quoted, and internal quotes are doubled — plus the leading whitespace and formula-lookalike cases that a strict reading of the RFC leaves ambiguous.',
    ],
    featuresHeading: 'Flattening, ordering and safety controls',
    features: [
      'Array, dictionary and single-object roots detected automatically',
      'Dot, underscore, bracket or flattened column naming',
      'Configurable depth with a report of paths beyond it',
      'Array columns indexed, joined or JSON-encoded',
      'Column order first-seen, alphabetical or deepest-first',
      'Ragged key union with missing-value counts',
      'RFC 4180 quoting, minimal or quote-everything',
      'Optional UTF-8 BOM so Excel opens the file as Unicode',
      'LF or CRLF line endings per RFC 4180 §2.1',
      'Spreadsheet loss audit with per-cell fixes',
    ],
    howHeading: 'How to convert JSON to CSV',
    howIntro: 'Start from the shape report, because that is what determines the columns.',
    steps: [
      { title: 'Paste the JSON', body: 'The most common input is an array of objects from an API page. If your payload wraps records in a field such as `data.items`, extract that array first with the [JSON formatter](/json-tools/formatter/) outline, then paste it here.' },
      { title: 'Set the flattening depth and array style', body: 'Depth 1 keeps one level of nesting as columns; deeper flattening produces wide files. Joining arrays with a separator is readable; JSON-encoding them is lossless and round-trips back.' },
      { title: 'Decide quoting and BOM for your audience', body: 'Quote-everything is the safest for a file a human will open in Excel. The BOM is what stops a UTF-8 file full of accented names rendering as mojibake on Windows.' },
      { title: 'Check the loss audit before you send it', body: 'Values above 15 significant digits, date-like strings and formula-leading tokens are listed with the column and row. Those are the cells a spreadsheet will silently rewrite.' },
    ],
    table: {
      heading: 'What happens to each JSON value shape',
      caption: 'The default projection for every value type, and the alternative if the default does not suit.',
      head: ['JSON value', 'Default CSV cell', 'Alternative'],
      rows: [
        ['`"text"`', 'text', 'Quote-everything mode wraps it in double quotes.'],
        ['`42`', '42', 'Keep as text with a leading apostrophe when a consumer must not retype it.'],
        ['`null`', 'empty cell', 'A literal `NULL` token for database loads.'],
        ['`["a","b"]`', 'a,b', 'Indexed columns `tags.0`, `tags.1`, or JSON in one cell.'],
        ['`{"city":"Oslo"}`', 'address.city column', 'JSON-encoded single cell when the shape is unstable.'],
        ['`9007199254740993`', '9007199254740993', 'Reported as spreadsheet risk: Excel will store 9007199254740990.'],
      ],
      foot: 'The audit row for the last case is the reason this tool prints fixes rather than only warnings: the loss happens in the application that opens the file, not in the conversion.',
    },
    privacyNote: 'Conversion and auditing are entirely local, so a production export containing identifiers can be shaped here without an upload step.',
    faqs: [
      {
        question: 'How do I flatten nested JSON to CSV?',
        answer:
          'Set the flattening depth to cover the levels you want as columns and choose a separator — `address.city` reads well in a header row, an underscore style survives tools that treat dots as path syntax. Anything deeper than the limit is reported instead of silently dropped.',
      },
      {
        question: 'Why are my columns in a strange order?',
        answer:
          'By default columns appear in first-seen order, which follows your data rather than alphabet. Records that omit a key still contribute to the union, so a column can exist with mostly empty cells; that is reported as a missing count.',
      },
      {
        question: 'Can it handle an array of arrays?',
        answer:
          'Yes — a header row is synthesised as `column_1…column_n` unless you supply keys, and the shape report says so. Array-of-arrays input is common from spreadsheet copies and database exports.',
      },
      {
        question: 'Why does the CSV need a BOM for Excel?',
        answer:
          'Without one, Excel on Windows guesses the code page and non-ASCII characters break. The BOM is not part of RFC 4180, and strict parsers must strip it, which is why it is an option rather than the default.',
      },
      {
        question: 'Will opening the CSV in Excel corrupt my data?',
        answer:
          'Potentially, and the audit tells you which cells. The documented behaviours are a 15-significant-digit ceiling, scientific-notation conversion, date reinterpretation of strings like `2024-1-5`, and formula execution for values starting with `=`, `+`, `-` or `@` — see [CSV vs Excel](/compare/csv-vs-excel/).',
      },
      {
        question: 'Can I get the JSON back out of the CSV?',
        answer:
          'Round-trip is exact for JSON-encoded array cells and lossy for joined ones, because a separator inside a value becomes indistinguishable. The [CSV to JSON converter](/format-converters/csv-to-json/) reports column typing so you can see what survived.',
      },
      {
        question: 'What happens to the structures CSV cannot hold?',
        answer:
          'Nothing is dropped quietly. Nested objects become one column per leaf path, with the separator style under your control; arrays are either JSON-encoded into the cell, joined with a delimiter, or expanded by index, and the report counts which strategy each cell got. Ragged records contribute a union of every key rather than vanishing, with the sparse-row count stated, and the Excel audit then lists the cells a spreadsheet is likely to reinterpret — long numerics, formula-looking strings, date-shaped text — before you open the download.',
      },
    ],
    specs: [
      {
        label: 'RFC 4180 §2 — General format',
        href: 'https://datatracker.ietf.org/doc/html/rfc4180#section-2',
        detail: 'Record, field, quoting and header rules the writer implements, including the CRLF default.',
      },
      {
        label: 'RFC 4180 §2.7 — Fields with quotes',
        href: 'https://datatracker.ietf.org/doc/html/rfc4180#section-2',
        detail: 'A quote inside a field is represented as two consecutive quotes; the escaping the writer applies.',
      },
      {
        label: 'Microsoft — Excel specification limits',
        href: 'https://support.microsoft.com/en-us/office/excel-specifications-and-limits-1672b34d-7043-467e-8e27-269d656771c3',
        detail: 'The 1,048,576 row and 16,384 column ceilings and the 15-digit precision behaviour quoted in the audit.',
      },
    ],
    guides: [
      { path: '/format-converters/csv-to-json/', name: 'CSV to JSON', blurb: 'The reverse projection.' },
      { path: '/compare/csv-vs-excel/', name: 'CSV vs Excel', blurb: 'Exactly what double-clicking does to a file.' },
      { path: '/use-cases/data-migration/', name: 'Data migration tools', blurb: 'Reconciling rows before and after a load.' },
    ],
  },

  'json-to-yaml': {
    categoryName: 'Format converters',
    schemaCategory: 'Converter',
    intro:
      'Emit block-style YAML that a YAML 1.2 reader parses back to the same value — and, more importantly, that a YAML 1.1 reader does not misread as booleans, versions or sexagesimal numbers.',
    whatItDoesHeading: 'Safe output means quoting things a human would not suspect',
    whatItDoes: [
      'JSON has strings and numbers; YAML decides what a bare scalar is. `NO` is a boolean in YAML 1.1 and a string in 1.2, `1.10` is a float that prints as `1.1`, `017` is octal under one spec and a string under another, and `12:30` was sexagesimal 750 in YAML 1.1. Emitting a bare scalar for any of those is how a country code becomes `false` in a Kubernetes manifest.',
      'This writer tests every string against the resolver tables from both spec editions and quotes the ones where they disagree, then reports each protected value so you can see the decision. Multi-line strings become block scalars with an explicit chomping indicator rather than a quoted string full of `\\n`, which keeps a chart template or a README readable in review.',
      'Output is valid YAML 1.2 and deliberately unexciting: no anchors, no custom tags, no flow style except where a value is genuinely a flow collection, because configuration that needs cleverness is configuration that fails in a pipeline.',
    ],
    featuresHeading: 'What the YAML writer controls',
    features: [
      'Block style with 2, 3 or 4 space indentation',
      'YAML 1.1 and 1.2 safe scalar quoting decisions',
      'Block scalars for values containing newlines',
      'Explicit null representation: `null`, `~` or empty',
      'Numbers emitted so no reader retypes them',
      'Optional alphabetical key sorting for diff stability',
      'Document start marker and header comment for manifests',
      'LF or CRLF line endings',
      'Report of every value it chose to quote and why',
      'Round-trip check against the parsed JSON input',
    ],
    howHeading: 'How to convert JSON to YAML',
    howIntro: 'One decision — indentation — and then read the protection report.',
    steps: [
      { title: 'Paste the JSON', body: 'A manifest, a values file or an API response all work. If the input will not parse, fix it with the [JSON validator](/json-tools/validator/) first; this tool will not guess at malformed input.' },
      { title: 'Choose indentation to match the target project', body: 'Two spaces is the Kubernetes and Docker Compose convention. Three or four is legal YAML but produces longer diffs and trips linters configured for the ecosystem default.' },
      { title: 'Decide the null style', body: '`null` is unambiguous in every reader. `~` is idiomatic but invisible in a scan; the empty form is the one that creates accidental nulls when someone deletes a value and leaves the key.' },
      { title: 'Review the protected values list', body: 'Anything quoted that you would have expected bare was quoted deliberately: it is a value a YAML 1.1 parser — including older PyYAML and some Go libraries — would have retyped.' },
    ],
    table: {
      heading: 'Scalars the writer quotes rather than emit bare',
      caption: 'JSON string values, and what each would become if written without quotes.',
      head: ['Value', 'Bare output', 'Under YAML 1.1', 'Under YAML 1.2 core'],
      rows: [
        ['`"NO"`', 'NO', 'boolean false', 'string'],
        ['`"on"`', 'on', 'boolean true', 'string'],
        ['`"1.10"`', '1.10', 'float 1.1', 'float 1.1'],
        ['`"017"`', '017', 'integer 15 (octal)', 'string'],
        ['`"12:30"`', '12:30', 'integer 750', 'string'],
        ['`"2025-01-07"`', '2025-01-07', 'timestamp', 'timestamp'],
        ['`"y"`', 'y', 'boolean true', 'string'],
        ['`"~"`', '~', 'null', 'string'],
      ],
      foot: 'Quoting costs three characters. Each of these rows has been an outage in someone’s pipeline; the default is to quote all of them.',
    },
    privacyNote: 'The conversion runs in your tab, so a private Helm values file or a manifest containing secrets is never transmitted.',
    faqs: [
      {
        question: 'Why are my strings quoted in the YAML output?',
        answer:
          'Because bare scalars are typed by the reader, not the writer. The table above shows the cases: `NO`, `on`, `1.10`, `017`, `12:30` and date-like strings all resolve to something other than a string in at least one widely deployed parser. Quoting is the only portable spelling.',
      },
      {
        question: 'Does the output keep JSON comments?',
        answer:
          'No — JSON has no comments (see [RFC 8259 §3](https://datatracker.ietf.org/doc/html/rfc8259)), so a document with them is JSON5 or a config dialect and must be repaired first. YAML comments, going the other way, are destroyed by conversion because the data model has nowhere to put them.',
      },
      {
        question: 'Can it produce Kubernetes-ready manifests?',
        answer:
          'It produces the YAML that a `data` block converts to, with a document marker and two-space indentation as options. Field ordering, `apiVersion` correctness and schema validation remain yours — run `kubectl --dry-run=server -f` or kubeconform against the result.',
      },
      {
        question: 'What happens to very long strings?',
        answer:
          'Values containing newlines become block scalars with an explicit chomping indicator, which keeps a script or template readable. Long single-line values are not wrapped, because folding a scalar at a column width can alter trailing spaces inside the value.',
      },
      {
        question: 'Does YAML support the full JSON range?',
        answer:
          'The JSON schema of YAML 1.2 does, by design — JSON is a subset of YAML 1.2 (§6 of the spec, "JSON: YAML\'s Second Data Format"). What does not survive is `NaN` and `Infinity`, which are valid YAML floats but not JSON numbers, and those are reported as unrepresentable.',
      },
      {
        question: 'Should config be YAML or JSON?',
        answer:
          'Depends on who reads it. See [YAML vs JSON](/compare/yaml-vs-json/) for the failure modes each format produces in review, and [YAML vs TOML](/compare/yaml-vs-toml/) if the reason you are asking is indentation.',
      },
      {
        question: 'Why trust this emitter with a manifest that has to deploy?',
        answer:
          'Because it treats an unquoted value as a decision rather than a default. Anything a YAML 1.1 reader could retype — `NO`, `on`, `Off`, `~`, `1.10`, a sexagesimal look-alike, a date-shaped string — comes out quoted; non-finite numbers are reported as having no number form in the core schema instead of silently becoming `null`; multi-line text becomes a block scalar rather than one escaped line; and indentation is consistent spaces, which is the one thing YAML never forgives.',
      },
    ],
    specs: [
      {
        label: 'YAML 1.2.2 §6 — JSON: YAML’s second data format',
        href: 'https://yaml.org/spec/1.2.2/#6-json-yamls-second-data-format',
        detail: 'The subset relationship that makes JSON valid YAML input, and the clause this writer stays inside.',
      },
      {
        label: 'YAML 1.2.2 §10.2.1 — Resolved scalar tags',
        href: 'https://yaml.org/spec/1.2.2/#1021-plain-characters',
        detail: 'The core schema resolution table behind the quoting decisions and the protected-values report.',
      },
      {
        label: 'YAML 1.1 §5.3 — Character set and indentation',
        href: 'https://yaml.org/spec/1.1/',
        detail: 'Where the boolean and sexagesimal behaviours come from; still implemented by older parsers in circulation.',
      },
    ],
    guides: [
      { path: '/format-converters/yaml-to-json/', name: 'YAML to JSON', blurb: 'The reverse direction, with coercion reporting.' },
      { path: '/learn/yaml/', name: 'YAML complete guide', blurb: 'Implicit typing, anchors and the Norway problem.' },
      { path: '/use-cases/config-conversion/', name: 'Config conversion tools', blurb: 'Moving manifests between formats without surprises.' },
    ],
  },

  'yaml-to-json': {
    categoryName: 'Format converters',
    schemaCategory: 'Converter',
    intro:
      'Parse YAML 1.2 into JSON with the error position when it fails and, when it succeeds, a report of every scalar whose type is version-dependent or that a numeric round trip rewrites — the mechanism behind most YAML production incidents.',
    whatItDoesHeading: 'Conversion plus a disclosure of what the parser decided',
    whatItDoes: [
      'A YAML document is not a value; it is a set of instructions for producing one. Plain scalars are resolved against a schema, indentation carries structure, and anchors let one node appear in several places. Two readers on the same file can legitimately disagree, so this tool parses with YAML 1.2 rules and then lists the scalars whose resolution differs under YAML 1.1 — the values that will change meaning when an older library in the pipeline touches them.',
      'Errors are positional. Tab indentation, a mapping value that is not a mapping, an inconsistent indentation level, an unresolved alias, a duplicate key, and a document that is actually several documents separated by `---` each get a line and column with an explanation of the rule violated.',
      'Structure is preserved on the way out: sequences stay sequences, nested maps stay nested maps, and block scalars become strings with their newlines intact. Anchors and aliases are expanded into repeated values, because JSON has no aliasing; the report says how many were expanded, since an anchor used for a merge key is a design decision someone should see in review.',
    ],
    featuresHeading: 'What the YAML parser reports',
    features: [
      'YAML 1.2 core schema resolution with 1.1 divergence flags',
      'Errors with line, column and the violated rule',
      'Tab-indentation and inconsistent-indentation detection',
      'Duplicate key reporting with both positions',
      'Multiple document (`---`) recognition and count',
      'Anchor, alias and merge key counts after expansion',
      'Block scalar and flow collection statistics',
      'Tag (`!!str`, `!!int`) occurrences listed',
      'JSON output with configurable indentation',
      'Structural summary of the resulting document',
    ],
    howHeading: 'How to convert YAML to JSON',
    howIntro: 'Paste, read the coercion list, then use the JSON output where JSON is required.',
    steps: [
      { title: 'Paste the YAML', body: 'Manifests, workflows and compose files all work. If the file references external resources, only the local document is parsed — no fetches are performed.' },
      { title: 'Fix positional errors first', body: 'Tab characters in an indentation column are the single most common failure; the error names the line and explains that YAML indentation must be spaces.' },
      { title: 'Read the implicit-typing table', body: 'Each row is a plain scalar, what it resolved to, what a YAML 1.1 reader would produce, and the risk level. High rows are the ones that change a string into a boolean or a number.' },
      { title: 'Copy the JSON', body: 'Use it in a pipeline step that expects JSON input, or continue to the [JSON formatter](/json-tools/formatter/) to re-indent. Anchors are already expanded, so the JSON stands alone.' },
    ],
    table: {
      heading: 'The divergences that matter',
      caption: 'Values parsed differently by YAML 1.1 and YAML 1.2 readers, as reported by the coercion list.',
      head: ['Input', '1.2 core resolves to', '1.1 resolves to', 'Why it hurts'],
      rows: [
        ['`NO`', 'string "NO"', 'boolean false', 'Country code, answer column or flag becomes a boolean.'],
        ['`off`', 'string "off"', 'boolean false', 'A setting value that reads as false in one library and text in another.'],
        ['`1.10`', 'float 1.1', 'float 1.1', 'A version string that loses its trailing digit in every reader.'],
        ['`017`', 'string "017"', 'integer 15', 'Permissions and identifiers silently become numbers.'],
        ['`12:30`', 'string "12:30"', 'integer 750', 'Times and durations reinterpreted as integers.'],
        ['`2025-01-07`', 'timestamp', 'timestamp', 'Date becomes an object in some libraries, a string in others.'],
        ['`y`', 'string "y"', 'boolean true', 'Single-letter column values invert under 1.1.'],
      ],
      foot: 'The fix in every row is the same on the way out: quote the value, or convert to JSON where a string is unambiguous — see the [YAML guide](/learn/yaml/).',
    },
    privacyNote: 'Parsing is performed in this tab. Configuration files containing credentials or internal hostnames are never sent to a server.',
    faqs: [
      {
        question: 'Does it parse YAML 1.1 or 1.2?',
        answer:
          '1.2 core schema, with a report of where a 1.1 reader would resolve a scalar differently. That report is the useful part: the version your toolchain uses is often invisible, and the divergence list shows exactly which values are at risk.',
      },
      {
        question: 'What is the Norway problem?',
        answer:
          'Under YAML 1.1 the plain scalar `NO` — the ISO country code for Norway — resolves to boolean false, so a list of country codes silently becomes a list of booleans. It is a name people use for the whole class of implicit-typing surprises; quoting is the cure.',
      },
      {
        question: 'Why is my YAML rejected because of tabs?',
        answer:
          'YAML forbids tab characters in the indentation column (spec 1.2 §6.1), because tab width is not defined by the format. Tabs inside a scalar value are fine; the parser tells you which line has the offending indentation.',
      },
      {
        question: 'What happens to anchors and merge keys?',
        answer:
          'They are expanded into the values they refer to, since JSON has no reference mechanism. The parser reports how many anchors, aliases and merge keys were present, so you can see that the JSON is a copy rather than a shared node.',
      },
      {
        question: 'Can it handle multi-document YAML?',
        answer:
          'It detects `---` separators and reports the document count. JSON has no multi-document container, so the output is an array of documents with the count stated — which is also what a Kubernetes apply expects when a file holds several manifests.',
      },
      {
        question: 'Is YAML safe to parse from an untrusted source?',
        answer:
          'Only with a schema-limited parser. Historical deserialisation vulnerabilities in YAML libraries come from language-specific tags that construct objects — PyYAML’s `yaml.load` with its default loader is the standard example. Restrict to a safe or load API, which is why this tool only ever resolves to plain JSON values.',
      },
      {
        question: 'What does this report that a one-line parse call does not?',
        answer:
          'A failure arrives with a line, a column and the rule that was broken — tab indentation quoted to §6.1 and §8.4, an inconsistent sequence column, an unresolved alias, a duplicate key — rather than a truncated library message. On success it still reports: which plain scalars resolve differently under YAML 1.1 than under 1.2, how many anchors were expanded because JSON has no aliasing, and whether the file was really several documents behind `---` separators.',
      },
    ],
    specs: [
      {
        label: 'YAML 1.2.2 §6.1 — Whitespace and indentation',
        href: 'https://yaml.org/spec/1.2.2/#61-characters',
        detail: 'The rule that tab indentation is invalid and the basis of the most common parse error.',
      },
      {
        label: 'YAML 1.2.2 §10.3.2 — Resolving plain scalars',
        href: 'https://yaml.org/spec/1.2.2/#1032-differing-node-types',
        detail: 'The core-schema resolution table the coercion report is computed from.',
      },
      {
        label: 'YAML 1.2.2 §3.2 — Anchors and aliases',
        href: 'https://yaml.org/spec/1.2.2/#322-nodes-edges-and-paths',
        detail: 'How `&` and `*` share a node, and why expansion into JSON necessarily duplicates it.',
      },
    ],
    guides: [
      { path: '/format-converters/json-to-yaml/', name: 'JSON to YAML', blurb: 'Write safe YAML from JSON data.' },
      { path: '/learn/yaml/', name: 'YAML complete guide', blurb: 'Implicit typing, block scalars and the two spec editions.' },
      { path: '/compare/yaml-vs-json/', name: 'YAML vs JSON', blurb: 'Which format fails loudly in review.' },
    ],
  },

  base64: {
    categoryName: 'Encoders and decoders',
    schemaCategory: 'Encoder',
    intro:
      'RFC 4648 Base64 in standard, URL-safe and MIME framings, with a decoder that identifies what it decoded: a PNG, a JWT, a data URI, a PEM certificate, or text — plus the non-canonical encodings that break equality checks.',
    whatItDoesHeading: 'Three bytes become four characters, and the remainder is where bugs live',
    whatItDoes: [
      'Base64 maps each group of three input bytes to four characters drawn from a 64-character alphabet, six bits per character. When the input is not a multiple of three, one or two `=` characters pad the output. That padding is a length signal, not data, and it is the source of most of the pain: base64url, defined in RFC 4648 §5 and used by JWTs, swaps `+` and `/` for `-` and `_` and normally omits padding entirely.',
      'The encoder handles UTF-8 text correctly — the common failure with `atob` and `btoa` is that they operate on Latin-1 code units, so an accented character either throws or produces bytes that no longer decode to the original. Encoding goes through `TextEncoder`, so emoji and non-Latin scripts survive the round trip, and a hex input mode is offered for byte-exact work.',
      'The decoder does more than produce text. It reports the variant it accepted, whether the trailing bits were canonical, the decoded size and the size overhead, sniffs magic bytes to name the actual file type, splits a JWT into header, payload and claims with their registered names, unwraps a `data:` URI, recognises PEM armour and shows a hex dump of the first bytes so you can see what you are dealing with.',
    ],
    featuresHeading: 'Encoder and decoder capabilities',
    features: [
      'Standard and URL-safe alphabets with padding control',
      'MIME line wrapping at 64 or 76 characters with CRLF',
      'UTF-8, Latin-1 and hex input modes',
      'Exact size overhead and character-count reporting',
      'Canonical trailing-bit validation on decode',
      'Automatic standard versus base64url detection',
      'Magic-byte identification of PNG, JPEG, GIF, ZIP, PDF and more',
      'JWT header, payload and signature inspection with claim labels',
      'data: URI and PEM block recognition',
      'Hex dump preview and verified encode-decode round trip',
    ],
    howHeading: 'How to encode and decode Base64',
    howIntro: 'Two tabs, one tool: encode for the alphabet you are targeting, decode to find out what you were handed.',
    steps: [
      { title: 'Choose the tab: encode or decode', body: 'The tab is mirrored into the URL, so /encoders-decoders/base64/#decode opens directly on decoding and can be shared as a link.' },
      { title: 'Pick the alphabet and padding', body: 'Standard for MIME, email and data URIs; URL-safe for query parameters, path segments and JWT segments, where `+` and `/` must not appear. Padding is required for the standard alphabet and conventionally absent for base64url.' },
      { title: 'Paste the text or the encoded string', body: 'Files can be dropped onto the input pane; a file is read locally and encoded from its bytes, so binary content works without a text round trip.' },
      { title: 'Read the inspection panel', body: 'For a decoded value, the panel states what it found: image or archive type, JWT claims, data URI media type, PEM label, whether it is text, and whether re-encoding reproduces the input byte for byte.' },
    ],
    table: {
      heading: 'The variants, in one table',
      caption: 'Alphabets, padding and line handling for each Base64 flavour named in the options.',
      head: ['Variant', 'Alphabet tail', 'Padding', 'Line rules', 'Where you meet it'],
      rows: [
        ['Standard (RFC 4648 §4)', '`+` and `/`', 'Required `=`', 'Unfolded by default', 'JSON fields, data URIs, email attachments.'],
        ['base64url (§5)', '`-` and `_`', 'Usually omitted', 'Never wrapped', 'JWT segments, URL parameters, Content-ID strings.'],
        ['MIME (§3.5)', '`+` and `/`', 'Required', 'Wrapped at 76 with CRLF', 'PEM armour, multipart bodies.'],
        ['PEM', 'standard', 'Required', 'Wrapped at 64', 'Certificates and keys between BEGIN and END lines.'],
      ],
      foot: 'A string that decodes successfully in one variant can fail or produce different bytes in another, which is why the decoder reports the variant it settled on rather than accepting anything that looks like base64.',
    },
    privacyNote:
      'Tokens, keys and certificates are decoded in your browser tab and never transmitted. This matters most here: Base64 tooling on other sites is often a convenient way to ship a credential to somebody else’s logs.',
    faqs: [
      {
        question: 'Is Base64 encoding encryption?',
        answer:
          'No, and treating it as such is a recurring security mistake. Base64 is a reversible binary-to-text encoding with no key: any decoder, including this one, recovers the original bytes. It exists to move bytes through a channel that can only carry text. For confidentiality you need an actual cipher — see the [Base64 guide](/learn/base64/).',
      },
      {
        question: 'Why does my JWT have no = signs?',
        answer:
          'JWTs use base64url (RFC 7515 §2), which replaces `+` with `-` and `/` with `_` and strips padding, because the segments appear inside a URL-safe compact serialisation. Adding padding back changes the signature input, so never re-pad a segment before verifying.',
      },
      {
        question: 'Why does btoa() throw on my text?',
        answer:
          'Because `btoa` and `atob` accept only code points in the Latin-1 range, and characters above U+00FF raise `InvalidCharacterError`. The portable route is `TextEncoder` to bytes, then base64, which is what this tool does — no try/catch gymnastics required.',
      },
      {
        question: 'What is a non-canonical encoding?',
        answer:
          'When the final partial group has leftover bits that are not zero, several different inputs map to the same output. `Zm9` and `Zm5` both decode toward the same truncated byte pattern. If a system compares decoded values after re-encoding, two different secrets can appear equal; the decoder flags this explicitly.',
      },
      {
        question: 'How much bigger is Base64 than the original?',
        answer:
          'Always four characters per three bytes, so 33.3 percent overhead before padding, which adds up to two more characters. The panel reports the exact figure for your input, including where line wrapping adds further bytes.',
      },
      {
        question: 'Can I decode a binary file, like an image?',
        answer:
          'Yes. The decoder identifies the type from magic bytes and shows a hex dump, but it will not render the binary as text. If you need the file itself, a data URI can be opened directly, and the panel says when the payload is a data URI.',
      },
      {
        question: 'What does this tell me that atob() does not?',
        answer:
          'It chooses the alphabet from the characters present, so a base64url value containing "-" or "_" is decoded instead of throwing; unpacks the three JWS segments and prints header and claims; recognises a `data:` URI or a PEM block and names the payload from its magic bytes; applies the canonical trailing-bit rule from RFC 4648 §3.5 that most decoders skip; and separates the MIME conveniences — line wrapping, CRLF, ignored non-alphabet characters — from the encoding itself. That last point is the security-relevant one: two texts can decode to the same bytes, so a filter that inspects the decoded value is not looking at what a strict decoder will accept.',
      },
    ],
    specs: [
      {
        label: 'RFC 4648 §4 — Standard alphabet',
        href: 'https://datatracker.ietf.org/doc/html/rfc4648#section-4',
        detail: 'The 64-character table, padding rule and the statement that the encoding adds four characters per three bytes.',
      },
      {
        label: 'RFC 4648 §5 — Filename- and URL-safe alphabet',
        href: 'https://datatracker.ietf.org/doc/html/rfc4648#section-5',
        detail: 'The `-` and `_` substitution used by base64url and every JWT segment.',
      },
      {
        label: 'RFC 4648 §3.5 — Canonical encoding',
        href: 'https://datatracker.ietf.org/doc/html/rfc4648#section-3.5',
        detail: 'Why pad bits left non-zero produce several encodings for one payload, and what a decoder may reject for it.',
      },
      {
        label: 'RFC 2045 §6.8 — MIME base64',
        href: 'https://datatracker.ietf.org/doc/html/rfc2045#section-6.8',
        detail: 'MIME’s 76-character and PEM’s 64-character wrapping conventions with CRLF, and the rule that out-of-alphabet characters are ignored.',
      },
      {
        label: 'RFC 7515 §2 — JWT compact serialisation',
        href: 'https://datatracker.ietf.org/doc/html/rfc7515#section-2',
        detail: 'How the three base64url segments of a JWS are joined, and why padding never appears.',
      },
      {
        label: 'RFC 2397 — data URI scheme',
        href: 'https://datatracker.ietf.org/doc/html/rfc2397',
        detail: 'The `;base64` flag and media-type parameter this decoder recognises and unwraps.',
      },
    ],
    guides: [
      { path: '/learn/base64/', name: 'Base64 complete guide', blurb: 'The bit maths, alphabets, padding and every place the encoding appears.' },
      { path: '/encoders-decoders/url/', name: 'URL Encoder and Decoder', blurb: 'Percent-encoding, the other text-safety mechanism.' },
      { path: '/use-cases/api-debugging/', name: 'API debugging tools', blurb: 'Opening a JWT you received in a 401.' },
    ],
  },

  'url-encoder': {
    categoryName: 'Encoders and decoders',
    schemaCategory: 'Encoder',
    intro:
      'Percent-encoding with the context made explicit — component, path, query value, whole URI or form body — plus canonicalisation, double-encoding detection and a URL inspector that resolves every RFC 3986 part.',
    whatItDoesHeading: 'Correct escaping depends on where in the URL the text sits',
    whatItDoes: [
      'Percent-encoding replaces a character with `%` and two hex digits, but which characters may stay literal depends on the component. A `?` is legal inside a path segment and starts a query after it; `&` separates parameters and must be escaped inside a value; `+` means a literal space only in `application/x-www-form-urlencoded`, and never in a query value produced by `encodeURIComponent`. One escaping mode cannot be right for all five positions, which is why this tool makes you choose.',
      'Decoding is not the mirror image. A decoder that runs twice is a vulnerability: `%252e%252e%252f` decodes once to `../` and a second pass turns it into a traversal the filter never saw. The decoder therefore reports when the input itself contains an escape of a percent sign — a double-encoding signature — instead of quietly normalising it, and it can canonicalise escapes to uppercase and strip percent-encoding of unreserved characters, the normalisation that RFC 3986 §6.2.2 describes.',
      'The inspector splits any URL into scheme, authority, userinfo, host, port, path, query and fragment using the generic grammar of §3, lists each query parameter with its raw and decoded forms, marks repeated keys, and flags non-normal forms such as an empty port or a host that needs IDN encoding.',
    ],
    featuresHeading: 'Modes, normalisation and inspection',
    features: [
      'Five escaping modes: component, path, query value, URI, form body',
      'Uppercase or lowercase hex digits, with canonicalisation',
      'Unreserved-character escapes removed per RFC 3986 §2.3',
      '`+` treated as space only in form-body mode',
      'Double-encoding detection with the affected substring',
      'Invalid escape sequences reported rather than replaced',
      'URL decomposition into all RFC 3986 components',
      'Query parameter table with raw, decoded and repeated flags',
      'Browser-resolved absolute URL where the input can be parsed',
      'Encode and decode tabs deep-linked through the URL hash',
    ],
    howHeading: 'How to percent-encode a URL or a value',
    howIntro: 'Pick the position the text will occupy; that is the whole decision.',
    steps: [
      { title: 'Choose the mode', body: 'Component for a single path segment or a query value, path when slashes should survive, query value when `&` and `=` must not, form body for POST payloads where `+` means space, and whole URI when escaping an already-assembled URL.' },
      { title: 'Paste the text', body: 'The output shows how many characters were escaped and how the length changed, so an over-escaped value — a space becoming `%2520` — is visible immediately.' },
      { title: 'To decode, switch tabs and paste the escaped form', body: 'The decoder reports the escape count, whether the result still contains an encoded percent sign, and whether the string can be canonicalised without changing meaning.' },
      { title: 'Inspect a full URL in the analysis panel', body: 'Components, parameters and their decoded values are listed with any normalisation issues, which is how you find a query key that appears twice with different values.' },
    ],
    table: {
      heading: 'What each mode leaves literal',
      caption: 'Character handling by mode, with the most common mistake in each row.',
      head: ['Mode', 'Keeps literal', 'Escapes', 'Typical mistake if misused'],
      rows: [
        ['Component', "A-Z a-z 0-9 - . _ ~ ! * ' ( )", 'Everything else, including `/ ? & = #`', 'Paths look wrong because the slash became %2F.'],
        ['Path', 'sub-delims, `@`, `:`, `/`', '`? # %` and unsafe bytes', 'A `?` inside a segment starts a query in the reader.'],
        ['Query value', '`/ ?` and unreserved', '`& = + # %` and unsafe bytes', 'An unescaped `&` splits one value into two parameters.'],
        ['Form body', 'unreserved', 'Space becomes `+`, everything unsafe becomes `%XX`', 'Sending `+` in a query value where a literal plus was meant.'],
        ['Whole URI', 'structural delimiters `:/?#[]@&=+`', 'Only characters illegal in a URI', 'Fails to escape a value delimiter, so structure changes.'],
      ],
      foot: 'RFC 3986 §2.4 makes the point behind the table: a reserved character is indistinguishable from its percent-encoded form in meaning only when it stands for itself — which is a decision about position, not about the character.',
    },
    privacyNote: 'Encoding, decoding and analysis all run locally, so a URL containing a session token or an internal hostname is never requested or logged by this site.',
    faqs: [
      {
        question: 'What is the difference between encodeURI and encodeURIComponent?',
        answer:
          '`encodeURI` assumes the input is a complete URL and leaves the structural characters alone; `encodeURIComponent` assumes it is one component and escapes `#`, `?`, `&`, `/` and `+` too. This tool exposes the same distinction as five explicit modes, because the two JavaScript functions are the wrong granularity for query values.',
      },
      {
        question: 'Why is my space %20 in one place and + in another?',
        answer:
          'Percent-encoding of a space is `%20` everywhere. `+` as a space is a form-encoding convention from `application/x-www-form-urlencoded`, and it only means space in that context — in a path segment or an `OAuth` signature base string a `+` is a literal plus. Mixing the two is the classic signature-failure cause.',
      },
      {
        question: 'What is double encoding and why does it matter?',
        answer:
          'Encoding an already-encoded string turns `%20` into `%2520`. If a server decodes twice — for example a framework that normalises and then a handler that decodes again — input that a filter saw as harmless text becomes a control sequence. The decoder flags the `%25` signature so you can see it rather than discover it in a log.',
      },
      {
        question: 'Should uppercase or lowercase hex be used?',
        answer:
          'Uppercase. RFC 3986 §6.2.2.1 defines percent-encoded octet normalisation as uppercase hex, and treats an escape of an unreserved character as equivalent to the character itself. Canonical output makes comparisons and caches behave, which is why the tool offers it explicitly.',
      },
      {
        question: 'Do I need to encode already-unicode domains?',
        answer:
          'Yes, to punycode (RFC 3492) before the hostname goes into a URL; percent-encoding applies to the path, query and fragment, not to the host. The inspector labels an international host so you can see which transformation it still needs.',
      },
      {
        question: 'Why is my query parameter arriving as an array?',
        answer:
          'Because the key appears more than once — repeated keys are legal and most frameworks collect them. The parameter table marks repeated keys, which is the fastest way to spot an accidental duplicate from a form plus a hand-appended value.',
      },
      {
        question: 'Why five escaping modes instead of one button?',
        answer:
          'Because the same string has several correct answers and picking the wrong one is a bug, not a style choice. `encodeURIComponent` keeps `- _ . ! ~ * \' ( )` and escapes "/", so it breaks a path; `encodeURI` leaves the reserved characters that are legal as delimiters; a path segment may keep sub-delims while a query value must not, or the value can inject parameters; and a form body turns space into "+" where a path would need `%20`. Choose the mode, and the inspector splits the result into RFC 3986 components and flags a second pass of percent-encoding.',
      },
    ],
    specs: [
      {
        label: 'RFC 3986 §2.1 — Percent-encoded octets',
        href: 'https://datatracker.ietf.org/doc/html/rfc3986#section-2.1',
        detail: 'The `%HH` rule and the prohibition on using an encoding to signal a reserved character’s literal meaning.',
      },
      {
        label: 'RFC 3986 §2.2 — Reserved characters',
        href: 'https://datatracker.ietf.org/doc/html/rfc3986#section-2.2',
        detail: 'Gen-delims and sub-delims, and the reason escaping depends on the component the text lands in.',
      },
      {
        label: 'RFC 3986 §2.3 — Unreserved characters',
        href: 'https://datatracker.ietf.org/doc/html/rfc3986#section-2.3',
        detail: 'The four characters that must not be escaped, which canonicalisation removes encodings for.',
      },
      {
        label: 'RFC 3986 §3 — Generic syntax',
        href: 'https://datatracker.ietf.org/doc/html/rfc3986#section-3',
        detail: 'The scheme/authority/path/query/fragment grammar the inspector decomposes against.',
      },
      {
        label: 'RFC 3986 §6.2.2 — Syntax-based normalisation',
        href: 'https://datatracker.ietf.org/doc/html/rfc3986#section-6.2.2',
        detail: 'Case and percent-encoding normalisation rules the canonicalise option implements.',
      },
      {
        label: 'RFC 3492 — Punycode',
        href: 'https://datatracker.ietf.org/doc/html/rfc3492',
        detail: 'How an international host name is encoded, which is a separate step from percent-encoding.',
      },
    ],
    guides: [
      { path: '/encoders-decoders/base64/', name: 'Base64 Encoder and Decoder', blurb: 'The other way to make bytes URL-safe.' },
      { path: '/use-cases/encoding/', name: 'Encoding and security tools', blurb: 'Normalisation bugs with security labels on them.' },
      { path: '/use-cases/api-debugging/', name: 'API debugging tools', blurb: 'Signature failures usually start in the query string.' },
    ],
  },

  'json-to-typescript': {
    categoryName: 'Code generators',
    schemaCategory: 'Code generator',
    intro:
      'Paste the payload your API actually returns and get `export interface` declarations you can drop into a `.ts` file: keys missing from some records marked `?`, keys present but null typed `| null`, and anything the sample could not pin down typed `unknown` rather than guessed.',
    whatItDoesHeading: 'The sample decides the names, the optionality and the fallbacks',
    whatItDoes: [
      'Every object in the sample becomes an interface named from the key that held it, with array keys singularised — `projects` yields `Project`, `sessions` yields `Session`. A type is referenced by name wherever it appears again, so a payload that repeats the same object shape along one path produces one interface, not a copy at every level. Two sibling keys that happen to hold identical fields are kept as two interfaces, because nothing in the sample says they must stay identical.',
      'The difference between a key that is sometimes missing and a key that is sometimes null is the part hand-written types usually get wrong. Absent from at least one record gives `nickname?: string`; present with the value null gives `nickname: string | null`; both give `nickname?: string | null`. A field that has only ever been null is typed `unknown`, because there is no evidence for anything narrower — and `unknown` forces a check at the point of use instead of spreading like `any`.',
      'Keys that are not valid identifiers are quoted rather than rewritten: `"content-type": string` keeps the wire name visible in the type. An object whose keys are all numeric or UUID-shaped is treated as a dictionary, `Record<string, Session>`, instead of inventing a field per id; an empty object becomes `Record<string, unknown>`. A root that is not an object produces a single `export type` alias.',
    ],
    featuresHeading: 'What the TypeScript output contains',
    features: [
      'One exported interface per object shape in the sample',
      'A question mark for keys absent from at least one record',
      'A null union for keys present with a null value',
      'unknown for mixed, null-only and unrecognised values',
      'Quoted member names when a key is not a valid identifier',
      'Record<string, T> for objects keyed by numeric or UUID ids',
      'Parenthesised arrays when the item type is a union',
      'Type names singularised from array keys, suffixed on collision',
      'An export type alias when the root is an array, scalar or empty',
      'Type, field and optional-field counts beside the output',
    ],
    howHeading: 'How to generate TypeScript interfaces from JSON',
    howIntro: 'One input, one name, and a decisions list worth reading before you copy.',
    steps: [
      {
        title: 'Paste the payload',
        body: 'A response body, a fixture, or the sample from the API docs. If it will not parse, the editor names the first error with its line and column rather than generating types from half a document.',
      },
      {
        title: 'Name the root type',
        body: 'The only setting. `User` produces `User` from the top-level object and `Profile`, `Project`, `Session` from the keys inside it, so the names in your code follow the names in the JSON.',
      },
      {
        title: 'Read the decisions list',
        body: 'Fields that fell back to `unknown`, integers past 2^53 − 1 and objects modelled as dictionaries are each listed with the path that triggered them. That list is the part of the output that needs your judgement.',
      },
      {
        title: 'Copy the interfaces',
        body: 'Download `types.ts` or copy from the pane. If the payload wraps everything in a `data` object, paste the inner object instead to avoid a wrapper interface you would only unwrap once.',
      },
    ],
    table: {
      heading: 'What the sample becomes in the generated interface',
      caption: 'Member declarations for the slices of JSON that force a decision, and the reason for each.',
      head: ['Sample evidence', 'Generated member', 'Why'],
      rows: [
        ['Key absent from some records', '`nickname?: string`', '`?` marks absence, not null.'],
        ['Key present with the value null', '`avatarUrl: string | null`', 'Null is a value, so it needs the union.'],
        ['Absent in some records, null in others', '`bio?: string | null`', 'Both facts are kept; neither implies the other.'],
        ['Only null ever observed', '`metadata: unknown`', 'A field that never held a value has no type to infer.'],
        ['`1` in one record, `"many"` in another', '`count: unknown`', 'Two shapes cannot be one member.'],
        ['Key named `content-type`', '`"content-type": string`', 'A hyphen cannot appear in a bare property name.'],
        ['An empty object `{}`', '`Record<string, unknown>`', 'There are no keys to name.'],
        ['Every key is a UUID', '`Record<string, Session>`', 'A dictionary, not a type with 32 fields.'],
      ],
      foot: 'Each row is also reported under the output, so a type never changes for an unstated reason.',
    },
    privacyNote:
      'Interfaces are generated from text in this tab, so an unreleased response shape or a payload with customer fields never reaches a server — the page reads the file you drop onto it, not a request.',
    faqs: [
      {
        question: 'Does an optional field accept null?',
        answer:
          'No. `nickname?: string` says the key may be absent; its value, when present, must be a string. If the sample also shows null, the member becomes `nickname?: string | null`. Whether TypeScript enforces either depends on `strictNullChecks`, which is why the difference is written into the type instead of left to configuration.',
      },
      {
        question: 'Why unknown instead of any?',
        answer:
          'Because `unknown` is assignable to nothing until you narrow it, so a field the sample could not type forces one check at the point of use. `any` disables checking and propagates through every expression it touches. For a mixed or null-only field, `unknown` is the accurate description and the decisions list names the path.',
      },
      {
        question: 'Why did two identical-looking objects produce two interfaces?',
        answer:
          'Because naming is positional: `billing` and `shipping` become `Billing` and `Shipping` even when their fields match today. Merging by structure would couple the two types at the moment one of them gains a field, and the sample cannot tell you whether they are the same concept. Same path, same interface; different keys, different interfaces.',
      },
      {
        question: 'Can it emit a runtime validator, like a zod schema?',
        answer:
          'No, and no TypeScript output can. Interfaces are erased at build time, so nothing in the generated file checks a payload at runtime. If you need validation, keep this interface as the type your validator returns — the field names, optionals and null unions here are what the validator should enforce.',
      },
      {
        question: 'What happens to a 17-digit identifier?',
        answer:
          'The member is typed `number`, because TypeScript has no integer type and JSON has no width. The page warns that the literal is past 2^53 − 1, where a JavaScript consumer rounds it. A type cannot fix that — numbers that large have to travel as strings — so the warning names the path to change in the API, not in the interface.',
      },
      {
        question: 'Interface or type alias — which does it emit?',
        answer:
          'Interfaces for object shapes, including nested ones, because they read as declarations and can be extended. Only a root that is an array, a scalar or an empty object becomes an `export type` alias, since there is no object to declare. Every interface is exported, so the file can be imported without editing it.',
      },
    ],
    specs: [
      {
        label: 'TypeScript Handbook — Everyday Types',
        href: 'https://www.typescriptlang.org/docs/handbook/2/everyday-types.html',
        detail: 'How unions, the `?` modifier and `unknown` behave in the members this tool writes.',
      },
      {
        label: 'TypeScript Handbook — Object Types',
        href: 'https://www.typescriptlang.org/docs/handbook/2/objects.html',
        detail: 'Optional properties and index signatures; the `Record<string, T>` form used for id-keyed objects.',
      },
      {
        label: 'tsconfig — strictNullChecks',
        href: 'https://www.typescriptlang.org/tsconfig#strictNullChecks',
        detail: 'The flag that makes `?` and `| null` mean something instead of decoration.',
      },
      {
        label: 'RFC 8259 §6 — Numbers',
        href: 'https://datatracker.ietf.org/doc/html/rfc8259#section-6',
        detail: 'Why a JSON integer has no width, and why the generator warns above 2^53 − 1.',
      },
    ],
    guides: [
      { path: '/code-generators/json-to-go/', name: 'JSON to Go Struct', blurb: 'The same sample as structs with json tags.' },
      { path: '/learn/json/', name: 'JSON: the complete specification guide', blurb: 'Number precision and duplicate names, before you type them.' },
      { path: '/use-cases/api-debugging/', name: 'API debugging tools', blurb: 'Reading a response before you model it.' },
    ],
  },

  'json-to-go': {
    categoryName: 'Code generators',
    schemaCategory: 'Code generator',
    intro:
      'Turn a payload into Go structs whose tags match the JSON exactly: `int64` and `float64` chosen from the literal, pointers where a field can be null or absent, and `map[string]T` when an object is really a dictionary.',
    whatItDoesHeading: 'The tag is the wire contract; the exported name is the Go API',
    whatItDoes: [
      'Each key becomes an exported PascalCase field, and the original key is written into a `json` tag unchanged — `user_id` becomes `UserId` with `json:"user_id"`, so `encoding/json` finds it without help. Capitalising sidesteps the keyword problem: a key named `type` simply becomes `Type`, which is legal and exported. Names are tab-aligned so the struct reads like Go that was written by hand.',
      'Types come from the literal, not from a double: a plain integer is `int64`, a decimal or exponent is `float64`. Both are warned about where the JSON exceeds them — past 2^53 − 1 for interoperability, past the int64 range for the type itself — because JSON numbers carry no width and the sample says nothing about the values the field will hold tomorrow.',
      'Presence is the part Go makes you state. A scalar that is null or missing from some records becomes a pointer, since the zero value cannot be told apart from an absent key; slices and maps stay unpointered because nil already means absent. Optional keys also get `omitempty`, and that option cuts both ways: it lets decoding accept a missing key, and it makes encoding drop a field whose value is zero — an empty string, a false, a 0. The output keeps it only because a missing key is the more common case, and the table below shows what it costs.',
    ],
    featuresHeading: 'What the Go output contains',
    features: [
      'package main and one exported struct per object shape',
      'A json tag preserving each key exactly as written',
      'Exported PascalCase field names, tab-aligned',
      'int64 and float64 chosen from the source literal',
      'Pointer fields for nullable and sometimes-missing scalars',
      'omitempty on optional keys, with its encode-side effect stated',
      '[]T and map[string]T for arrays and id-keyed objects',
      'any for a field that holds more than one shape',
      'A comment instead of a type when the root has no fixed shape',
      'Struct, field and optional-field counts beside the output',
    ],
    howHeading: 'How to generate Go structs from JSON',
    howIntro: 'Paste, name the root, then read every pointer as a fact the sample reported.',
    steps: [
      {
        title: 'Paste the JSON',
        body: 'A response, a fixture or a config export. The parser names the first syntax error by line and column, and generation does not run on an invalid sample — half a document produces confidently wrong structs.',
      },
      {
        title: 'Set the root name',
        body: 'The struct for the top-level object. Nested structs take their key names with a numeric suffix when two keys collide, so the Go types map visibly onto the JSON you pasted.',
      },
      {
        title: 'Read the pointer and omitempty columns',
        body: 'Every `*T` is a field the sample saw as null or absent. Every `omitempty` is a key that was missing somewhere — check the table below for what that means when you marshal the struct back.',
      },
      {
        title: 'Copy or download models.go',
        body: 'The file declares no imports because struct declarations use none. Change `package main` to your package name and add it; nothing else in the file refers to the package.',
      },
    ],
    table: {
      heading: 'How each field shape is written, and what it does at marshal time',
      caption: 'Struct members for the JSON forms that force a decision in Go.',
      head: ['Sample', 'Generated member', 'Encode consequence'],
      rows: [
        ['`"user_id"` always present', '`UserId string` `json:"user_id"`', 'Encodes back to `user_id`.'],
        ['`"stars": 128`', '`Stars int64`', 'Values beyond int64 are warned about, not truncated.'],
        ['`"score": 1.5`', '`Score float64`', 'The decimal point, not the value, chose the type.'],
        ['`"avatar": null`', '`Avatar *string`', 'Null encodes as null; a pointer keeps it distinct from "".'],
        ['Key missing from some records', '`Nickname *string` `json:"nickname,omitempty"`', 'Absent decodes to nil, but a present `""` is also dropped.'],
        ['`"tags": ["a"]`', '`Tags []string`', 'A nil slice is the zero value; no pointer needed.'],
        ['Object keyed by UUIDs', '`Sessions map[string]Session`', 'A dictionary, not one field per id.'],
        ['`{}`', '`map[string]any`', 'There are no keys to name.'],
        ['Field holds `1` and `"many"`', '`any`', 'Needs a type assertion where it is read.'],
      ],
      foot: 'The omitempty row is the one to re-read: a struct round trip is only lossless when empty values are allowed to disappear.',
    },
    privacyNote:
      'Structs are generated from the text in this tab, so a payload carrying production identifiers can become types without leaving the machine. Nothing is uploaded and there is no request to log.',
    faqs: [
      {
        question: 'Why are optional numbers pointers?',
        answer:
          'Because `int64` has a zero value that is a real JSON value. Without a pointer, `{}` and `{"n":0}` decode identically, and code cannot tell "the client did not send it" from "the client sent zero". `*int64` preserves the difference; check for nil before dereferencing.',
      },
      {
        question: 'Does omitempty round-trip an empty string?',
        answer:
          'No, and this is the trap in the option. Decoding `{}` leaves the field nil, which is what you want; encoding a struct whose `Name` is `""` omits the key entirely, so `{"name":""}` does not survive. Keep omitempty only where the receiving side treats a missing key as "leave unchanged", and delete it when empty values are meaningful.',
      },
      {
        question: 'Why is there no import statement in the output?',
        answer:
          'Because struct declarations use no package. Your file will need `encoding/json` where it marshals, and perhaps `fmt`, but the generated types do not reference any import path. An import block would be dead code in every file that only declares models.',
      },
      {
        question: 'Why any rather than interface{}?',
        answer:
          'They are the same type — `any` is an alias introduced in Go 1.18. A member typed `any` needs a type switch or an assertion before use, which is the honest cost of a field the sample shows as two unrelated shapes. Fixing the producer is usually cheaper than guarding every read.',
      },
      {
        question: 'What happens to keys containing quotes or backslashes?',
        answer:
          'A struct tag is itself a quoted string literal, so those characters cannot appear in it without breaking the file. The generator strips them from the tag rather than emitting code that will not compile. If real keys contain them, decode into a `map[string]any` or write a custom unmarshal — a tag cannot express that key.',
      },
      {
        question: 'Why package main?',
        answer:
          'So the output parses as a complete file that a Go toolchain or playground accepts without edits. Replace it with your package clause when you add the file to a project; no declaration in the output refers to the package, so nothing else needs to change.',
      },
    ],
    specs: [
      {
        label: 'Go — encoding/json',
        href: 'https://pkg.go.dev/encoding/json',
        detail: 'How struct tags select keys, and what omitempty does on encode versus decode.',
      },
      {
        label: 'The Go Programming Language Specification — Struct types',
        href: 'https://go.dev/ref/spec#Struct_types',
        detail: 'Tag syntax and the exported-identifier rule that decides which fields encoding/json can set.',
      },
      {
        label: 'Effective Go — Names',
        href: 'https://go.dev/doc/effective_go#names',
        detail: 'The capitalisation rule behind every field name in the output.',
      },
      {
        label: 'RFC 8259 §6 — Numbers',
        href: 'https://datatracker.ietf.org/doc/html/rfc8259#section-6',
        detail: 'JSON numbers carry no width; the reason int64 and float64 are chosen from the literal and warned about.',
      },
    ],
    guides: [
      { path: '/code-generators/json-to-rust/', name: 'JSON to Rust', blurb: 'The same structs with serde attributes instead of tags.' },
      { path: '/learn/json/', name: 'JSON: the complete specification guide', blurb: 'Where JSON numbers stop being exact.' },
      { path: '/use-cases/api-debugging/', name: 'API debugging tools', blurb: 'Turning a live response into a contract.' },
    ],
  },

  'json-to-java': {
    categoryName: 'Code generators',
    schemaCategory: 'Code generator',
    intro:
      'Paste a payload and get Java classes with public fields, boxed types wherever a value can be null, and `@JsonProperty` on exactly the fields whose Java name had to differ from the JSON key.',
    whatItDoesHeading: 'Primitive or boxed is the nullability decision, written into the type',
    whatItDoes: [
      'Each key becomes a camelCase field. When the camelCase spelling differs from the key — `user_id` to `userId` — the field carries `@JsonProperty("user_id")` so Jackson still finds it; when nothing changed, as with `email`, no annotation is emitted at all. A key that lands on a Java keyword gets a trailing underscore (`class` becomes `class_`), which is also a rename and therefore also annotated. Camel-casing is unconditional, so `HTTPStatus` becomes `httpStatus`, not `hTTPStatus`.',
      'Primitive versus boxed is the nullable contract. An `int` that is present in every record is `long`; the same number null in one record, or absent from some, is `Long`. `double`/`Double` and `boolean`/`Boolean` follow the same rule, and `String` is a reference either way. That distinction survives deserialisation: a `long` field silently becomes 0 when the JSON is null, while `Long` holds null and lets you see it.',
      'Collections use the interface types: `List<T>` for arrays, `Map<String, T>` for objects keyed by ids, `Map<String, Object>` for `{}`, and `Object` for a field the sample shows as two shapes. Type arguments are always boxed, because `List<long>` does not compile. The root class is `public` and nested classes are package-private so that a single `Models.java` is legal Java; the workspace names the file after the root class, which is what javac requires.',
    ],
    featuresHeading: 'What the Java output contains',
    features: [
      'One class per object shape with public fields and no accessors',
      'camelCase names with JsonProperty only where the name changed',
      'A trailing underscore for keys that land on a Java keyword',
      'long, double and boolean primitives for always-present values',
      'Boxed Long, Double and Boolean for nullable or optional values',
      'List and Map interface types with boxed type arguments',
      'Object for mixed fields, Map of String to Object for an empty object',
      'Imports emitted only for types the file actually uses',
      'First class public, nested classes package-private, so one file compiles',
      'Type, field and optional-field counts beside the output',
    ],
    howHeading: 'How to generate Java classes from JSON',
    howIntro: 'Paste, name the root, then check which fields came out boxed before you wire up Jackson.',
    steps: [
      {
        title: 'Paste the JSON',
        body: 'One response, one fixture, or a sample from the docs. The parser reports the first syntax error by line and column; nothing is generated from an invalid document.',
      },
      {
        title: 'Set the root class name',
        body: 'It becomes the `public class` and the suggested filename, because javac refuses a public class that does not match its file. Nested classes take their key names.',
      },
      {
        title: 'Read the boxed fields',
        body: 'Every `Long`, `Double` and `Boolean` is a value the sample saw as null or absent. If you would rather have the primitive and a default, that is an edit you make knowingly — the generator will not hide the null.',
      },
      {
        title: 'Copy or download the file',
        body: 'The output is one compilation unit named after the root. Add the Jackson annotation dependency only if the file imports it; the import appears exactly when a field was renamed.',
      },
    ],
    table: {
      heading: 'What the sample turns into on a Java field',
      caption: 'Declarations for the JSON forms that force a decision, and why each looks the way it does.',
      head: ['Sample', 'Generated field', 'Why'],
      rows: [
        ['`"user_id"`', '`@JsonProperty("user_id") public String userId;`', 'Camel-casing changed the name, so Jackson needs the original.'],
        ['`"email"`', '`public String email;`', 'Nothing changed, so no annotation.'],
        ['`"class"`', '`@JsonProperty("class") public String class_;`', 'A keyword cannot be an identifier; the underscore is also a rename.'],
        ['Integer in every record', '`public long stars;`', 'Primitive; a JSON null would decode as 0.'],
        ['Integer null in one record', '`public Long stars;`', 'Boxed; null stays visible.'],
        ['Key absent from some records', '`public Long stars;`', 'Optional is nullable in Java, so the type is boxed.'],
        ['`"tags": ["a"]`', '`public List<String> tags;`', 'Interface type, boxed arguments.'],
        ['Object keyed by UUIDs', '`public Map<String, Session> sessions;`', 'A dictionary, not one field per id.'],
        ['`{}`', '`public Map<String, Object> metadata;`', 'There are no keys to name.'],
      ],
      foot: 'Gson does not read Jackson annotations: a renamed field needs its own Gson annotation or it decodes as null. The generated names and types still apply.',
    },
    privacyNote:
      'Classes are generated from text in this tab, so a payload holding production identifiers or customer fields never leaves the machine. There is no upload step and no server-side copy.',
    faqs: [
      {
        question: 'Why public fields and no getters or setters?',
        answer:
          'Because Jackson reads and writes public fields in its default configuration, so accessors would change nothing about deserialisation while tripling the file. Add them, or convert the class to a record, when your own code needs the encapsulation — the field names and annotations stay correct either way.',
      },
      {
        question: 'Will the output work with Gson?',
        answer:
          'The class shape does, the Jackson annotation does not. Gson matches by field name and ignores `@JsonProperty`, so every renamed field — `userId`, `class_`, `httpStatus` — deserialises to null unless you add `@SerializedName("user_id")`. If Gson is your library, replace the annotation rather than fight the names.',
      },
      {
        question: 'Why long instead of int?',
        answer:
          'JSON numbers have no width, and int stops at 2,147,483,647 — a value ordinary ids, timestamps in milliseconds and counters all exceed. `long` is the smallest Java integer type that cannot silently overflow a payload of that size, and even it is reported when a literal is larger.',
      },
      {
        question: 'Why is the file named after the root class?',
        answer:
          'Because javac requires a public class to live in a file with the same name; any other arrangement fails to compile. The nested classes are package-private for the same reason — a second public class in one file is not allowed — so the root name is the only one that can drive the filename.',
      },
      {
        question: 'What does Object mean for a field?',
        answer:
          'The sample showed more than one shape and no single Java type admits them all. Jackson will give you a String, a LinkedHashMap or a number depending on what arrived, so a cast or an instanceof check is unavoidable where you read it. The decisions list names the path so you can fix the producer instead.',
      },
      {
        question: 'Does it generate nested classes or separate files?',
        answer:
          'Separate top-level classes in one compilation unit, not static nested classes. That keeps each type at the same indentation level and avoids `Outer.Inner` names in your code. If you want them nested, it is a mechanical edit — the class bodies do not refer to each other by qualification.',
      },
    ],
    specs: [
      {
        label: 'Jackson — JsonProperty annotation',
        href: 'https://javadoc.io/doc/com.fasterxml.jackson.core/jackson-annotations/latest/com/fasterxml/jackson/annotation/JsonProperty.html',
        detail: 'The rename annotation emitted exactly on the fields whose Java name differs from the key.',
      },
      {
        label: 'Java Language Specification §3.9 — Keywords',
        href: 'https://docs.oracle.com/javase/specs/jls/se21/html/jls-3.html#jls-3.9',
        detail: 'The reserved words that force a trailing underscore on a field name.',
      },
      {
        label: 'Java Language Specification §5.1.7 — Boxing conversions',
        href: 'https://docs.oracle.com/javase/specs/jls/se21/html/jls-5.html#jls-5.1.7',
        detail: 'Why a Long can hold null where a long cannot, and why type arguments must be boxed.',
      },
      {
        label: 'RFC 8259 §6 — Numbers',
        href: 'https://datatracker.ietf.org/doc/html/rfc8259#section-6',
        detail: 'JSON numbers carry no width; the reason every Java integer field is long or Long.',
      },
    ],
    guides: [
      { path: '/code-generators/json-to-csharp/', name: 'JSON to C#', blurb: 'The same classes with attributes instead of annotations.' },
      { path: '/learn/json/', name: 'JSON: the complete specification guide', blurb: 'What a JSON number can and cannot promise.' },
      { path: '/use-cases/api-debugging/', name: 'API debugging tools', blurb: 'Reading the payload before you write the model.' },
    ],
  },

  'json-to-python': {
    categoryName: 'Code generators',
    schemaCategory: 'Code generator',
    intro:
      'Paste a payload and get `@dataclass` classes with type hints: required fields first, anything that can be missing annotated `Optional[T] = None`, names converted to snake_case — and a plain statement of what that conversion costs when you load JSON into them.',
    whatItDoesHeading: 'The hints describe the data; nothing enforces them at runtime',
    whatItDoes: [
      'Field order is decided by the language, not by taste: a dataclass raises TypeError at class-creation time when a field without a default follows one with a default. So each class lists the required fields first, then the optional ones with `= None`. Within each group the sample order is kept, but a key that appeared in the middle of the JSON can end up at the bottom of the class.',
      'Names are snake_cased (`userId` to `user_id`, `HTTPStatus` to `http_status`), Java-style keywords get a trailing underscore (`class` to `class_`), and a key starting with a digit gets an `n_` prefix (`2fa` to `n_2fa`). The generated file does not record the original key anywhere, because a dataclass has nowhere to put it. That is the honest limit of this page: `Cls(**json.loads(text))` works only where field name and key coincide, and where they differ you write the mapping yourself — typically a small `from_dict` classmethod. No other page here loses the wire name, and this one says so instead of implying a decoder ships with the file.',
      'Types stay narrow where the sample supports it: `str`, `int`, `float`, `bool`, `List[T]`, `Dict[str, T]`. A key that is null or absent becomes `Optional[T]`; an object keyed by ids becomes `Dict[str, T]`; `{}` becomes `Dict[str, Any]`; a field with two unrelated shapes becomes `Any` and is listed in the decisions panel. Annotations are advisory — constructing `Item(stars="many")` raises nothing.',
    ],
    featuresHeading: 'What the Python output contains',
    features: [
      'One dataclass per object shape, in dependency order',
      'from __future__ import annotations at the top of the file',
      'Required fields before optional ones, so the class imports at all',
      'Optional with a None default for keys that can be missing or null',
      'snake_case names, keyword escapes and a digit prefix',
      'List, Dict and Optional imported only when the file uses them',
      'Dict of String to Any for an empty object, Any for a mixed field',
      'A module-level alias when the root is not an object',
      'A decisions list for dictionary-shaped objects and empty ones',
      'Type, field and optional-field counts beside the output',
    ],
    howHeading: 'How to generate Python dataclasses from JSON',
    howIntro: 'Paste, name the class, then look at which fields the snake_case rename moved away from their keys.',
    steps: [
      {
        title: 'Paste the JSON',
        body: 'One record or a representative sample. The parser reports the first syntax error by line and column, and no class is generated from a document that does not parse.',
      },
      {
        title: 'Set the root class name',
        body: 'It is used as written if it is already a valid class name; otherwise it is converted to PascalCase. Nested classes take their key names.',
      },
      {
        title: 'Check which fields moved to the bottom',
        body: 'Anything with `= None` was absent from at least one record. Anything with `Optional[T]` but no default was present and null somewhere, so the key is required even though its value may be None.',
      },
      {
        title: 'Copy models.py, then choose how to load',
        body: 'If every key already equals its field name, `Cls(**data)` works. Otherwise write the mapping once — the file deliberately contains no loader that would fail on the first renamed key.',
      },
    ],
    table: {
      heading: 'Name and type for keys that do not survive snake_case',
      caption: 'Four awkward keys, the generated field, and what a naive dictionary load does with each.',
      head: ['JSON key', 'Generated field', 'On Cls(**data)'],
      rows: [
        ['`email`', '`email: str`', 'Works; name and key coincide.'],
        ['`userId`', '`user_id: str`', 'TypeError: unexpected keyword `userId`.'],
        ['`class`', '`class_: str`', 'Keyword avoided, but the load still fails.'],
        ['`HTTPStatus`', '`http_status: int`', 'Acronym split, so the key no longer matches.'],
        ['`2fa`', '`n_2fa: bool`', 'Digit prefix; a lookup by the original key misses.'],
        ['Key absent from some records', '`nickname: Optional[str] = None`', 'Absent argument means the default applies.'],
        ['Key present with null', '`avatar: Optional[str]`', 'Required keyword, value may be None.'],
        ['An empty object `{}`', '`metadata: Dict[str, Any]`', 'Typed as an open dictionary.'],
      ],
      foot: 'The first four rows are the reason the page does not claim to generate a decoder: the type is right, the binding between key and field is yours.',
    },
    privacyNote:
      'Classes are generated from text in this tab and never uploaded, so a payload from a production database or an internal API can be turned into models without leaving the machine.',
    faqs: [
      {
        question: 'Why is there no JSON decoder in the output?',
        answer:
          'Because a dataclass has no field-name mapping to generate from, and `Cls(**json.loads(text))` only works when every key equals its field name. Rather than ship a loader that fails on the first camelCase key, the file contains types only. Add a `from_dict` that renames, or a library that reads annotations, at the boundary.',
      },
      {
        question: 'Why Optional[X] rather than X | None?',
        answer:
          'Both mean the same thing. The file begins with `from __future__ import annotations`, so annotations are never evaluated at class creation and modern union syntax would work on 3.10+; `Optional` keeps the file readable to 3.8-era type checkers and matches the `typing` import list already needed for List and Dict.',
      },
      {
        question: 'Does the None default fill in a missing key automatically?',
        answer:
          'Only when the field is not supplied. With `Cls(**data)`, an absent key supplies no argument, so the default applies — which is exactly the reading of "this key is missing". A key present with an explicit null behaves the same way. A field with `Optional[T]` but no default is a required keyword that may be None.',
      },
      {
        question: 'Do the type hints validate anything?',
        answer:
          'No. Dataclasses perform no type checking, at construction or afterwards: `Item(stars="many")` is accepted, and nothing complains until your code does. If you need enforcement, put a check in `__post_init__` or deserialise through pydantic — the hints here are still the correct schema to validate against.',
      },
      {
        question: 'Why were the fields reordered?',
        answer:
          'Because Python requires it. A dataclass field without a default cannot follow one with a default, and the rule is enforced when the class body executes, so the import itself fails otherwise. Required fields are grouped first; within each group the sample order is preserved.',
      },
      {
        question: 'What does Any mean on a field?',
        answer:
          'The sample showed more than one shape and no single annotation admits both — a string in one record and an object in another, for instance. `Any` is the honest annotation, and the decisions list names the path. Narrow it in code once you know which shape your API actually promises.',
      },
    ],
    specs: [
      {
        label: 'Python — dataclasses',
        href: 'https://docs.python.org/3/library/dataclasses.html',
        detail: 'The default-ordering rule that forces required fields first, and the generated class syntax.',
      },
      {
        label: 'Python — typing.Optional',
        href: 'https://docs.python.org/3/library/typing.html#typing.Optional',
        detail: 'Optional[X] is shorthand for X or None; the annotation behind every nullable field.',
      },
      {
        label: 'PEP 484 — Type hints',
        href: 'https://peps.python.org/pep-0484/',
        detail: 'Hints describe the intended types; they are not enforced at runtime.',
      },
      {
        label: 'PEP 563 — Postponed evaluation of annotations',
        href: 'https://peps.python.org/pep-0563/',
        detail: 'What from __future__ import annotations changes in the generated file.',
      },
    ],
    guides: [
      { path: '/code-generators/json-to-kotlin/', name: 'JSON to Kotlin', blurb: 'Data classes where a missing key is a default, not a mismatch.' },
      { path: '/learn/json/', name: 'JSON: the complete specification guide', blurb: 'What the sample can and cannot tell you about a field.' },
      { path: '/use-cases/test-data/', name: 'Test data tools', blurb: 'Fixtures that match the models you just generated.' },
    ],
  },

  'json-to-rust': {
    categoryName: 'Code generators',
    schemaCategory: 'Code generator',
    intro:
      'Paste a payload and get serde structs: `Option<T>` with the attributes that make an absent key survive a round trip, raw identifiers for keywords, and `serde_json::Value` only where the sample leaves no narrower type.',
    whatItDoesHeading: 'Option alone is not enough — the serde attributes are what make absence work',
    whatItDoes: [
      'A key that was always present becomes a plain field, `pub id: i64`. A key missing from at least one record becomes `Option<T>` with `#[serde(default, skip_serializing_if = "Option::is_none")]`: `default` is what lets deserialisation accept the missing key, and `skip_serializing_if` is what stops a re-serialised record from gaining `"nickname": null` where the input had no key at all. A key present in every record but null somewhere is different — it becomes a bare `Option<T>` with no attributes, because null is allowed but the key itself is not optional, and serde will report an object that omits it.',
      'Names are snake_cased, and a `rename` attribute appears only when the Rust name differs from the key. A Rust keyword like `type` needs none: it becomes `r#type`, and serde serialises a raw identifier under its unprefixed name, so the wire key is already correct. A key starting with a digit is different — `2fa` becomes `n_2fa`, that is a genuine rename, and the attribute is emitted with the original key.',
      'Numbers are `i64` or `f64` by the literal; collections are `Vec<T>` and `HashMap<String, T>`; a field the sample shows as two shapes is `serde_json::Value`, and `{}` is `HashMap<String, Value>`. Every struct derives `Debug, Clone, Serialize, Deserialize`, and an import line is written only when the body mentions the type it brings in — a model with no maps contains no `HashMap` import to warn about.',
    ],
    featuresHeading: 'What the Rust output contains',
    features: [
      'One pub struct per object shape deriving Debug, Clone, Serialize, Deserialize',
      'Option with default and skip_serializing_if on keys that can be missing',
      'Option without attributes on keys that can be null',
      'serde rename only where the Rust name differs from the key',
      'Raw identifiers for Rust keywords, with no redundant rename',
      'i64 and f64 chosen from the source literal',
      'Vec, HashMap and serde_json::Value only where the sample needs them',
      'Imports derived from the emitted body instead of assumed',
      'A pub type alias when the root is not an object',
      'Type, field and optional-field counts beside the output',
    ],
    howHeading: 'How to generate Rust structs from JSON',
    howIntro: 'Paste, name the root, then read the two kinds of Option — they decode differently.',
    steps: [
      {
        title: 'Paste the JSON',
        body: 'A response or a representative fixture. Syntax errors arrive with a line and column, and nothing is generated until the document parses.',
      },
      {
        title: 'Set the root name',
        body: 'The top-level struct. Nested structs are named from their keys, singularised for array items, with a numeric suffix when two keys would collide.',
      },
      {
        title: 'Read which Options carry attributes',
        body: 'An Option with `default` tolerates a missing key; an Option without it requires the key to exist and only tolerates null. Both are `Option<T>` in the type system, so the difference lives entirely in the attribute — do not delete it when you tidy the file.',
      },
      {
        title: 'Copy models.rs into the crate',
        body: 'You need serde with the derive feature, and serde_json when the structs mention Value. If the file contains no rename, no default and no skip, the serde dependency is the only thing standing between it and plain Rust.',
      },
    ],
    table: {
      heading: 'How a field is annotated, by what the sample showed',
      caption: 'The serde attributes for each nullable and optional case, and what happens in both directions.',
      head: ['Sample evidence', 'Generated field', 'Round trip'],
      rows: [
        ['Always present, not null', '`pub id: i64,`', 'Key required on decode; always written on encode.'],
        ['Absent from some records', '`Option<i64>` with `default` and `skip_serializing_if`', 'Absent in, absent out.'],
        ['Present in every record, null somewhere', '`pub avatar: Option<String>,`', 'Null decodes; an object without the key is an error.'],
        ['Key `user_id`', '`pub user_id: String,`', 'Snake_case already matches, so no rename.'],
        ['Key `userId`', '`#[serde(rename = "userId")] pub user_id: String,`', 'The attribute keeps the wire name.'],
        ['Key `type`', '`pub r#type: String,`', 'A raw identifier serialises as `type`; no rename needed.'],
        ['Key `2fa`', '`#[serde(rename = "2fa")] pub n_2fa: bool,`', 'The digit prefix is a real rename.'],
        ['Two shapes in one field', '`pub value: Value,`', 'Match on it where it is read.'],
        ['An empty object `{}`', '`pub metadata: HashMap<String, Value>,`', 'An open dictionary.'],
      ],
      foot: 'Row three surprises people: without default, serde treats a missing key as an error even for an Option. The attribute is emitted only where the sample actually showed absence.',
    },
    privacyNote:
      'Structs are generated from text in this tab — a payload with production identifiers or internal field names never leaves the machine, and there is no upload to audit.',
    faqs: [
      {
        question: 'Why does the Option field also need serde(default)?',
        answer:
          'Because Option handles null, not absence. Serde requires every key to be present unless the field has a default; `default` supplies None when the key is missing. The two attributes cover opposite directions — `default` for decoding a missing key, `skip_serializing_if` for omitting a None on encode — and a field that was present-but-null deliberately gets neither, so a missing key still fails.',
      },
      {
        question: 'Why skip_serializing_if instead of just default?',
        answer:
          'Round-trip fidelity. With only `default`, parsing then serialising an object that never had the key writes `"nickname": null` into it, which some APIs reject and others interpret as an update. The skip attribute restores exactly the absence the input had, so a read-modify-write does not invent fields.',
      },
      {
        question: 'Does the output compile on its own?',
        answer:
          'As a module in a crate, yes, given `serde` with the derive feature and `serde_json` when a Value appears. The derive macros come from serde, so no extra import is required. Without those crates the attributes are unknown to rustc and the file will not build — the derives are the dependency.',
      },
      {
        question: 'Why r#type rather than a rename?',
        answer:
          'A raw identifier lets a keyword be a field name, and serde serialises `r#type` under the name `type`, so the key already matches and a rename would be redundant. A key that genuinely changes shape — `2fa` to `n_2fa`, or `userId` to `user_id` — does get the attribute, because there the identifier and the key differ.',
      },
      {
        question: 'When does a field become serde_json::Value?',
        answer:
          'When the sample shows two unrelated shapes in the same key, or only ever null. Value keeps whatever arrived without inventing a type, and every read then needs a match or an accessor with a fallback. It is the honest type for that evidence, and the decisions list names the JSON path.',
      },
      {
        question: 'Why i64 and f64 instead of i32 and f32?',
        answer:
          'JSON numbers carry no width, and i32 overflows on millisecond timestamps and on many identifiers, while f32 cannot represent all integers up to 2^24. Widening never corrupts a payload that fits; narrowing can. Literals beyond even the i64 range are reported instead of being silently clamped.',
      },
    ],
    specs: [
      {
        label: 'serde — Field attributes',
        href: 'https://serde.rs/field-attrs.html',
        detail: 'rename, default and skip_serializing_if — the three attributes this generator writes.',
      },
      {
        label: 'serde — Derive',
        href: 'https://serde.rs/derive.html',
        detail: 'What Serialize and Deserialize derive from the struct, and the crate feature they need.',
      },
      {
        label: 'serde_json — Value',
        href: 'https://docs.rs/serde_json/latest/serde_json/enum.Value.html',
        detail: 'The dynamic type used for mixed and null-only fields.',
      },
      {
        label: 'The Rust Reference — Identifiers',
        href: 'https://doc.rust-lang.org/reference/identifiers.html',
        detail: 'Raw identifiers and their unprefixed serialised name.',
      },
    ],
    guides: [
      { path: '/code-generators/json-to-go/', name: 'JSON to Go', blurb: 'Struct tags instead of serde attributes.' },
      { path: '/learn/json/', name: 'JSON: the complete specification guide', blurb: 'Number precision before it reaches i64.' },
      { path: '/use-cases/data-migration/', name: 'Data migration tools', blurb: 'Where an optional field becomes a required one.' },
    ],
  },

  'json-to-csharp': {
    categoryName: 'Code generators',
    schemaCategory: 'Code generator',
    intro:
      'Paste a payload and get C# classes for `System.Text.Json`: PascalCase properties, `[JsonPropertyName]` only where the name had to change, `long?` and `string?` where the sample allows null, and initialisers that keep strings and collections non-null.',
    whatItDoesHeading: 'Two naming systems, one attribute, and initialisers that decide the default',
    whatItDoes: [
      'Properties are PascalCase, and the original key goes into `[JsonPropertyName]` only when the two differ — `user_id` becomes `UserId` with the attribute, while `Email` stays `Email` with none. A key starting with a digit cannot be a C# identifier at all, so it gains an `N` prefix (`2fa` becomes `N2fa`), which is also a rename and also annotated. The attribute is what System.Text.Json matches on; the property name is only how your code refers to it.',
      'Nullability is written into the type: `long?`, `double?`, `bool?` and `string?` where the sample showed null or absence, plain `long`, `double`, `bool` and `string` otherwise. Then the initialisers close the remaining gap: a non-nullable `string` starts as `= "";` and a non-nullable `List<T>` or `Dictionary<...>` starts as `= new();`, so a missing key never leaves a null that throws on the first enumeration. If you need to tell "absent" from "empty", delete the initialiser — the class makes that choice visible instead of forcing it.',
      'Collections are `List<T>` and `Dictionary<string, T>`; a field the sample shows as two shapes is `JsonElement`, and `{}` is `Dictionary<string, JsonElement>`. Usings appear only for the namespaces the file actually uses: `System.Text.Json.Serialization` for the attribute, `System.Text.Json` for JsonElement, `System.Collections.Generic` for collections. A file with no rename and no collections begins directly with the class.',
    ],
    featuresHeading: 'What the C# output contains',
    features: [
      'One public class per object shape with get and set properties',
      'JsonPropertyName only where the C# name differs from the key',
      'An N prefix for keys that cannot start a C# identifier',
      'long, double and bool for values the sample never nulls',
      'Nullable value types and string? where the sample allows null',
      'Empty-string and new() initialisers on non-nullable members',
      'List and Dictionary for arrays and id-keyed objects',
      'JsonElement for mixed fields and for an empty object',
      'Usings emitted only for namespaces the file actually uses',
      'Type, field and optional-field counts beside the output',
    ],
    howHeading: 'How to generate C# classes from JSON',
    howIntro: 'Paste, name the root, then look at which members got an initialiser and which were left nullable.',
    steps: [
      {
        title: 'Paste the JSON',
        body: 'One response or a fixture. The parser reports the first error with line and column, and generation waits for a valid document.',
      },
      {
        title: 'Set the root class name',
        body: 'The top-level class. Nested classes are named from their keys, singularised for array items, with a numeric suffix on collision.',
      },
      {
        title: 'Check initialisers against nullable types',
        body: '`= ""` and `= new()` mean the member is non-nullable and a missing key leaves an empty value; `?` means null is expected. If you need the distinction between absent and empty for one field, declare that field nullable and drop its initialiser.',
      },
      {
        title: 'Copy or download Models.cs',
        body: 'Drop it into a nullable-enabled project. `[JsonPropertyName]` is a System.Text.Json attribute, so use that serializer rather than Newtonsoft without changing the attributes.',
      },
    ],
    table: {
      heading: 'What the generator writes for each shape',
      caption: 'Property declarations for the JSON forms that force a decision, and the value a missing key leaves behind.',
      head: ['Sample', 'Generated property', 'Missing key leaves'],
      rows: [
        ['`"user_id"`', '`[JsonPropertyName("user_id")] public string UserId { get; set; } = "";`', 'An empty string, not null.'],
        ['`"Email"`', '`public string Email { get; set; } = "";`', 'No attribute: the names already match.'],
        ['`"2fa"`', '`[JsonPropertyName("2fa")] public bool N2fa { get; set; }`', 'false, the default bool.'],
        ['Integer never null', '`public long Stars { get; set; }`', '0.'],
        ['Integer null somewhere', '`public long? Stars { get; set; }`', 'null.'],
        ['Key absent from some records', '`public long? Stars { get; set; }`', 'null; absence forces the nullable type.'],
        ['`"tags": ["a"]`', '`public List<string> Tags { get; set; } = new();`', 'An empty list rather than a null one.'],
        ['Object keyed by UUIDs', '`public Dictionary<string, Session> Sessions { get; set; } = new();`', 'An empty dictionary.'],
        ['Two shapes in one field', '`public JsonElement Value { get; set; }`', 'default JsonElement; check ValueKind.'],
      ],
      foot: 'The first and seventh rows are why the initialisers exist: a missing key produces an empty value instead of a NullReferenceException one line later.',
    },
    privacyNote:
      'Classes are generated from text in this tab. A payload with customer records or internal identifiers never reaches a server, and there is no request to log.',
    faqs: [
      {
        question: 'Does the = "" initialiser change deserialisation?',
        answer:
          'Yes, and deliberately. When the key is missing, System.Text.Json leaves the initialised value in place, so `Name` is an empty string rather than null. That is what keeps a non-nullable property honest without a constructor. If you need to distinguish absent from empty, declare the property `string?` and delete the initialiser.',
      },
      {
        question: 'Do I need nullable reference types enabled?',
        answer:
          'For the `string?` annotations to mean anything, yes — enable `<Nullable>enable</Nullable>`. Without it, `string` and `string?` are the same type to the compiler and you get a warning about the annotation instead of enforcement. With it enabled, properties typed as a nested class have no initialiser and will raise the usual non-nullable warning until you fill them or mark them `T?` — that warning is accurate, since a missing key really does leave them null.',
      },
      {
        question: 'Why classes rather than records?',
        answer:
          'A record implies value equality and, in the positional form, a constructor — design decisions about how the type is used rather than facts about the JSON. The properties and attributes carry over unchanged if you prefer `record`; replace `class` and keep the body.',
      },
      {
        question: 'Will this work with Newtonsoft.Json?',
        answer:
          'The class shape does; `[JsonPropertyName]` does not. Newtonsoft reads its own `[JsonProperty]` and ignores the System.Text.Json attribute, so every renamed property would deserialise as null. Pick one serializer and use its attribute instead of layering both.',
      },
      {
        question: 'What is JsonElement for?',
        answer:
          'A field whose sample showed two unrelated shapes, or only null. JsonElement keeps the raw value, so you inspect `ValueKind` and read the shape that actually arrived rather than guessing one. Every access needs that check, which is the cost the decisions list warns about by naming the path.',
      },
      {
        question: 'Why do collections get new() but numbers do not?',
        answer:
          'Because a null List throws on the first enumeration or Count, while a long that defaults to 0 is harmless and a bool that defaults to false is usually what an absent flag means anyway. The initialisers target the types where null is both plausible — a missing key — and immediately dangerous.',
      },
    ],
    specs: [
      {
        label: 'Microsoft Learn — JsonPropertyNameAttribute',
        href: 'https://learn.microsoft.com/en-us/dotnet/api/system.text.json.serialization.jsonpropertynameattribute',
        detail: 'The attribute this generator emits exactly on the properties whose names changed.',
      },
      {
        label: 'Microsoft Learn — System.Text.Json overview',
        href: 'https://learn.microsoft.com/en-us/dotnet/standard/serialization/system-text-json/overview',
        detail: 'How properties are matched by name and how missing members are left at their default.',
      },
      {
        label: 'Microsoft Learn — Nullable reference types',
        href: 'https://learn.microsoft.com/en-us/dotnet/csharp/nullable-references',
        detail: 'Why string? needs a nullable-enabled project to be enforced.',
      },
      {
        label: 'Microsoft Learn — JsonElement',
        href: 'https://learn.microsoft.com/en-us/dotnet/api/system.text.json.jsonelement',
        detail: 'The dynamic type used for mixed and null-only fields, and the ValueKind check it requires.',
      },
    ],
    guides: [
      { path: '/code-generators/json-to-java/', name: 'JSON to Java', blurb: 'The same classes with Jackson annotations.' },
      { path: '/learn/json/', name: 'JSON: the complete specification guide', blurb: 'What the sample proves, and what it does not.' },
      { path: '/use-cases/api-debugging/', name: 'API debugging tools', blurb: 'Reading a payload before you commit to its shape.' },
    ],
  },

  'json-to-kotlin': {
    categoryName: 'Code generators',
    schemaCategory: 'Code generator',
    intro:
      'Paste a payload and get `@Serializable` data classes for kotlinx.serialization: non-null required properties, `= null` defaults exactly where a key can be missing, `@SerialName` only where a name changed, and `JsonElement` for values that refuse one shape.',
    whatItDoesHeading: 'The default value is the switch that decides whether a key may be absent',
    whatItDoes: [
      'In kotlinx.serialization, a property without a default is required: decoding an object that omits the key throws. A property with `= null` is optional: the key may be missing and the value becomes null. The generator maps the sample onto those two facts directly — always present gives `val name: String`, absent from some records gives `val nickname: String? = null`. A key that is present in every record but null somewhere becomes `String?` with no default: null is accepted, absence is not. That difference is one `= null` wide, and it is the whole contract the decoder enforces.',
      'Names are camelCase. A Kotlin keyword such as `object` becomes a backticked identifier, which is not a rename — the serial name is the identifier without backticks, so no annotation appears. A name that really changed does get `@SerialName("user_id")`: `user_id` to `userId`, or a key beginning with a digit, which becomes `n2fa` because a Kotlin identifier cannot start with one.',
      'Types are `String`, `Long`, `Double`, `Boolean`, the read-only `List<T>` and `Map<String, T>`, and `JsonElement` for a field the sample shows as two shapes or only as null — `{}` is `Map<String, JsonElement>`. Imports are emitted for what the file uses: `Serializable` always, `SerialName` and `JsonElement` only when they appear in the body, so an unannotated model imports exactly one name.',
    ],
    featuresHeading: 'What the Kotlin output contains',
    features: [
      'One @Serializable data class per object shape',
      'Non-null properties for keys present in every record',
      'A null default exactly where the sample showed a missing key',
      'Nullable without a default where the key can be null but not absent',
      'SerialName only where the property name differs from the key',
      'Backticked identifiers for Kotlin keywords, without an annotation',
      'Long, Double and Boolean chosen from the source literal',
      'List, Map and JsonElement in read-only form',
      'Imports only for the serialization names the file mentions',
      'Type, field and optional-field counts beside the output',
    ],
    howHeading: 'How to generate Kotlin data classes from JSON',
    howIntro: 'Paste, name the root, then check which properties carry a default — that is the optionality contract.',
    steps: [
      {
        title: 'Paste the JSON',
        body: 'A response or a representative fixture. The parser reports the first syntax error by line and column; an invalid document produces no class.',
      },
      {
        title: 'Set the root class name',
        body: 'The top-level data class. Nested classes take their key names, singularised for array items, with a numeric suffix when two keys collide.',
      },
      {
        title: 'Check the defaults, not just the question marks',
        body: '`String? = null` accepts a missing key; `String?` without the default requires the key to be present even though it may hold null. Removing a default from a property is how you turn optional back into required, and it changes behaviour at decode time.',
      },
      {
        title: 'Copy Models.kt into the module',
        body: 'The serialization compiler plugin and runtime are required for `@Serializable` to do anything; the file itself needs no other dependency. If you encode with a Json configuration that omits defaults, a defaulted property equal to its default will not be written.',
      },
    ],
    table: {
      heading: 'The default value is the detection switch',
      caption: 'Property declarations for each presence case, and what the decoder does with a missing key.',
      head: ['Sample evidence', 'Generated property', 'Missing key decodes to'],
      rows: [
        ['String in every record', '`val name: String,`', 'An error: the property is required.'],
        ['Absent from some records', '`val nickname: String? = null,`', 'null.'],
        ['Present in every record, null once', '`val avatar: String? ,`', 'An error — the key is required, its value may be null.'],
        ['Key `user_id`', '`@SerialName("user_id") val userId: String,`', 'The annotation carries the original key.'],
        ['Key `object`', 'The property `object`, typed `String`', 'Backticks are syntax, not part of the name; no annotation.'],
        ['Key `2fa`', '`@SerialName("2fa") val n2fa: Boolean,`', 'The digit prefix is a real rename.'],
        ['`"tags": ["a"]`', '`val tags: List<String>,`', 'An error: the list itself is required.'],
        ['Object keyed by UUIDs', '`val sessions: Map<String, Session>,`', 'An error: required, but the map may be empty.'],
        ['Two shapes in one field', '`val value: JsonElement,`', 'An error unless defaulted; decode it where used.'],
      ],
      foot: 'The third row is the one that looks wrong at a glance: a nullable property without a default is still required. In kotlinx.serialization the default, not the question mark, is what makes a key optional.',
    },
    privacyNote:
      'Classes are generated from text in this tab, so a payload from a production service — tokens included, if they are in the sample — never leaves the machine.',
    faqs: [
      {
        question: 'Does this compile without the serialization plugin?',
        answer:
          'No. `@Serializable` is consumed by the kotlinx.serialization compiler plugin, which generates the serializer class at build time; without the plugin the annotation is inert and a call to decode the type does not compile. Add the plugin and the runtime dependency to the module, then the file works as written.',
      },
      {
        question: 'Why Map and List rather than HashMap and ArrayList?',
        answer:
          'kotlinx.serialization fills these properties with read-only implementations and the interface types describe what the model promises: no mutation through the property. If your code needs to add entries, copy into a mutable map at the boundary rather than widening the model.',
      },
      {
        question: 'Missing key versus null value — what exactly does the decoder do?',
        answer:
          'A property with `= null` accepts both: the key may be absent or explicitly null. A nullable property without a default accepts null but throws when the key is absent. So the question mark only widens the value; the default is what makes the key optional, which is why the generator emits defaults only for keys the sample showed missing.',
      },
      {
        question: 'Will a defaulted property be written when I encode?',
        answer:
          'That depends on the Json configuration, not on the class. kotlinx.serialization can omit values equal to their defaults or write them, and the model does not pin a policy. Decide it where you build the Json instance, because the same class will encode differently under different configurations.',
      },
      {
        question: 'Why JsonElement for a mixed field?',
        answer:
          'Because a value the sample shows as two unrelated shapes has no single Kotlin type, and JsonElement decodes any of them without failing. You read the concrete shape where you consume it. The decisions list names the path, so the fallback is a known compromise rather than a surprise.',
      },
      {
        question: 'Why are some property names wrapped in backticks?',
        answer:
          'Because the key is a Kotlin keyword, and backticks let it stand as an identifier. The serial name is the identifier without the backticks, so `object` maps to the JSON key `object` with no annotation needed. Only a genuine spelling change — `user_id` to `userId` — gets @SerialName.',
      },
    ],
    specs: [
      {
        label: 'kotlinx.serialization — Guide',
        href: 'https://kotlinlang.org/docs/serialization.html',
        detail: 'Required and optional properties, and what the compiler plugin generates from @Serializable.',
      },
      {
        label: 'kotlinx.serialization — SerialName',
        href: 'https://kotlinlang.org/api/kotlinx.serialization/kotlinx-serialization-core/kotlinx.serialization/-serial-name/',
        detail: 'The rename annotation this generator emits only on properties whose names differ from their keys.',
      },
      {
        label: 'Kotlin — Keywords and backticked identifiers',
        href: 'https://kotlinlang.org/docs/keyword-reference.html',
        detail: 'The reserved words that force backticks on a property name.',
      },
      {
        label: 'kotlinx.serialization — JsonElement',
        href: 'https://kotlinlang.org/api/kotlinx.serialization/kotlinx-serialization-json/kotlinx.serialization.json/-json-element/',
        detail: 'The dynamic type used for mixed and null-only fields.',
      },
    ],
    guides: [
      { path: '/code-generators/json-to-swift/', name: 'JSON to Swift', blurb: 'Codable structs, where absence and null are the same optional.' },
      { path: '/learn/json/', name: 'JSON: the complete specification guide', blurb: 'What a sample can establish about optionality.' },
      { path: '/use-cases/api-debugging/', name: 'API debugging tools', blurb: 'Capturing a response worth generating from.' },
    ],
  },

  'json-to-swift': {
    categoryName: 'Code generators',
    schemaCategory: 'Code generator',
    intro:
      'Paste a payload and get `Codable` structs that decode with the synthesised conformance: camelCase properties, `CodingKeys` only when a key could not become a Swift name, and one small `JSONValue` enum for fields whose type varies.',
    whatItDoesHeading: 'Synthesised Codable is the target — and it has one limitation worth knowing',
    whatItDoes: [
      'Each object becomes a `struct` conforming to `Codable` with `let` properties, and decoding works through the initialiser the compiler synthesises — no hand-written parsing. A key that is absent from some records, or null somewhere, becomes an optional such as `String?`: Swift\'s synthesis reads optionals with `decodeIfPresent`, so both cases arrive as nil. The type system cannot say "the key must exist but may be null" without a custom initialiser, so this page emits the type that decodes without failing and says plainly that it cannot tell the two apart.',
      'Properties are camelCase. When any key cannot be used as a Swift name, the struct gains a `CodingKeys` enum — and Swift requires that enum to list every property once it exists, so the whole mapping is written with unchanged cases bare and only the changed ones given a raw string. A key that is a Swift keyword, `self` for instance, becomes a backticked property and needs no case of its own, because the coding key is the identifier without the backticks.',
      'Types are `String`, `Int`, `Double`, `Bool`, `[T]` for arrays and `[String: T]` for objects keyed by ids; `{}` becomes `[String: JSONValue]`. A field the sample shows as two shapes is typed `JSONValue`, a small enum emitted after the structs with its own Codable implementation — synthesis needs one static type per property, so this is the only way to let a heterogeneous field decode. Dates and UUIDs stay strings; no decoding strategy is assumed for you.',
    ],
    featuresHeading: 'What the Swift output contains',
    features: [
      'One struct conforming to Codable per object shape',
      'let properties for values the decoder fills once',
      'Optionals for keys that can be missing or null',
      'CodingKeys only when a key had to change, listing every property',
      'Backticked property names for Swift keywords, without a mapping',
      'Int, Double, Bool and String chosen from the source literal',
      'Array and dictionary syntax instead of generic wrappers',
      'A JSONValue enum with a Codable implementation for mixed fields',
      'A typealias when the root is an array, scalar or empty object',
      'Type, field and optional-field counts beside the output',
    ],
    howHeading: 'How to generate Swift structs from JSON',
    howIntro: 'Paste, name the root, then check whether a CodingKeys block appeared and why.',
    steps: [
      {
        title: 'Paste the JSON',
        body: 'A response or a fixture. The parser names the first syntax error by line and column, and no struct is generated from a document that does not decode.',
      },
      {
        title: 'Set the root name',
        body: 'The top-level struct. Nested structs take their key names, singularised for array items, with a numeric suffix when two keys would produce the same type name.',
      },
      {
        title: 'Check the optionals and the CodingKeys block',
        body: 'Every `T?` is a value the sample saw as null or absent. A CodingKeys enum means at least one key had to change; read which case carries a raw string — that is the field whose wire name differs.',
      },
      {
        title: 'Copy Models.swift into the target',
        body: 'The file imports Foundation and needs no package dependency: Codable is in the standard library. Decode with `JSONDecoder()`; there is no configuration to match, because no decoding strategy is assumed.',
      },
    ],
    table: {
      heading: 'What decoding does to each shape',
      caption: 'Property declarations for the JSON forms that force a decision, and what the synthesised decoder produces.',
      head: ['Sample evidence', 'Generated property', 'Result for a missing key'],
      rows: [
        ['String in every record', '`let name: String`', 'Decoding fails — the key is required.'],
        ['Absent from some records', '`let nickname: String?`', 'nil.'],
        ['Present in every record, null once', '`let avatar: String?`', 'nil — indistinguishable from absent.'],
        ['Key `user_id`', '`let userId: String` plus `case userId = "user_id"`', 'Mapped through CodingKeys.'],
        ['Key `self`', 'The property `self`, typed `String`', 'Backticks are syntax; no mapping needed.'],
        ['Key `2fa`', '`let n2fa: Bool` plus `case n2fa = "2fa"`', 'Mapped through CodingKeys.'],
        ['Two shapes in one field', '`let value: JSONValue`', 'Decodes; switch on the case where used.'],
        ['An empty object `{}`', '`let metadata: [String: JSONValue]`', 'An empty dictionary.'],
        ['`"tags": ["a"]`', '`let tags: [String]`', 'An empty array.'],
      ],
      foot: 'Rows two and three are the same type on purpose: a custom init(from:) is the only way to treat a missing key differently from a null one in Swift.',
    },
    privacyNote:
      'Structs are generated from text in this tab, so a payload containing production data or private API shapes never leaves the machine — the file you drop onto the editor is read locally.',
    faqs: [
      {
        question: 'Does Swift keep missing and null apart?',
        answer:
          'Not in this output. The synthesised decoder reads an optional property with `decodeIfPresent`, so a key that is absent and a key that is explicitly null both produce nil. When the difference matters — a PATCH body where "leave unchanged" is not the same as "set to null" — write a custom `init(from:)` that checks `container.contains(.key)` before decoding.',
      },
      {
        question: 'Why does CodingKeys list every property?',
        answer:
          'Because Swift requires it. Once a CodingKeys enum exists, any property it omits is excluded from Codable and the struct stops conforming. One renamed key therefore means every case is listed, with the unchanged ones bare and only the changed ones carrying a raw string.',
      },
      {
        question: 'Why is JSONValue hand-written?',
        answer:
          'Because Codable synthesis needs one static type per property and the sample shows two. The enum has cases for string, number, bool, object, array and null, and an initialiser that tries them in a fixed order. It exists only when a field needs it, so most models do not carry it.',
      },
      {
        question: 'What about dates and UUIDs?',
        answer:
          'They stay `String`, because JSON has no date or UUID type and the sample cannot tell an RFC 3339 timestamp from a string that looks like one. If every date in your payload is ISO 8601, set `dateDecodingStrategy = .iso8601` on the decoder and change the property to `Date` — doing only one of the two makes decoding fail.',
      },
      {
        question: 'Why let properties instead of var?',
        answer:
          'Because the decoder fills them once and the model is read-only afterwards, which is the safer default and lets the compiler catch an accidental reassignment. Change a property to `var` where your code genuinely mutates a copy of the struct.',
      },
      {
        question: 'Do the structs need to be public?',
        answer:
          'Only if they cross a module boundary. Swift\'s default internal access is correct for an app target, and making a struct public would also require public members and a public initialiser — which is why the output leaves access control aside rather than half-applying it.',
      },
    ],
    specs: [
      {
        label: 'Apple — Codable',
        href: 'https://developer.apple.com/documentation/swift/codable',
        detail: 'The composition of Encodable and Decodable that every generated struct conforms to.',
      },
      {
        label: 'Apple — CodingKey',
        href: 'https://developer.apple.com/documentation/swift/codingkey',
        detail: 'The protocol behind the CodingKeys enum and its raw string values.',
      },
      {
        label: 'Apple — Decodable',
        href: 'https://developer.apple.com/documentation/swift/decodable',
        detail: 'The synthesised init(from:) and what it does with optional properties.',
      },
      {
        label: 'The Swift Programming Language — The Basics',
        href: 'https://docs.swift.org/swift-book/documentation/the-swift-programming-language/thebasics/',
        detail: 'Optionals, nil and why the type cannot express presence without a value.',
      },
    ],
    guides: [
      { path: '/code-generators/json-to-kotlin/', name: 'JSON to Kotlin', blurb: 'A sibling where the default really does track absence.' },
      { path: '/learn/json/', name: 'JSON: the complete specification guide', blurb: 'What a JSON sample can and cannot prove.' },
      { path: '/use-cases/test-data/', name: 'Test data tools', blurb: 'Payloads that exercise the optionals you just declared.' },
    ],
  },

  'sql-formatter': {
    categoryName: 'Markup and query tools',
    schemaCategory: 'Formatter',
    intro:
      'Paste a query that arrived as one line — or five different indentation styles in one file — and read it clause by clause: every clause starts a line, joins and their conditions sit one level in, and a `CASE` expression lines its branches up under the `CASE`. Strings, comments and quoted identifiers come back exactly as typed, and formatting the output a second time changes nothing.',
    whatItDoesHeading: 'Whitespace changes; the text inside quotes does not',
    whatItDoes: [
      'The layout follows the statement. `SELECT` keeps its list one level in, `FROM` starts a line, each `JOIN` and its `ON`/`USING` condition sit one level under `FROM`, `WHERE` is followed by its `AND` and `OR` lines, and `GROUP BY`, `ORDER BY` and `SET` put their columns or assignments one level in. A `CASE` expression indents `WHEN` and `ELSE` one level deeper and returns `END` to the line that opened the `CASE`, so a conditional buried in a select list still shows where it ends. `INSERT` writes one tuple per line under `VALUES`, and `UNION`/`UNION ALL` start a new block.',
      'Nothing between quotes is touched. Single-quoted strings keep their content and their doubled quotes; double-quoted, backtick and bracketed identifiers keep theirs; a PostgreSQL dollar-quoted body is treated as one opaque value; line and block comments stay attached where they were written. The output is stable — a second pass produces the same text — and the keyword-case option rewrites only words on a fixed keyword list, so `upper` and `lower` change clause words while `preserve` leaves the file exactly as typed, including a column that happens to be named `key` or `set`.',
      'It does not check the query. There is no connection, no dialect grammar and no catalog: a misspelled keyword is laid out like an ordinary word, `SELCT` is not flagged, and a table that does not exist raises nothing. What was broken before is broken after, only easier to read. DDL is re-spaced but not laid out clause by clause — a `CREATE TABLE` stays on one line with its columns — and vendor syntax it does not recognise is spaced as tokens, not interpreted.',
    ],
    featuresHeading: 'What the formatted output guarantees',
    features: [
      'One clause per line: FROM, WHERE, GROUP BY, ORDER BY, SET',
      'Joins and their ON conditions indented one level in',
      'CASE branches indented; END returned to the CASE line',
      'Subqueries indented one level inside their parentheses',
      'INSERT tuples printed one per line under VALUES',
      'String, identifier and dollar-quoted content untouched',
      'Both comment styles preserved where they were written',
      'Keyword case: upper, lower or exactly as written',
      'Indent with 2 spaces, 4 spaces or a tab',
      'Byte-stable: formatting the output a second time changes nothing',
    ],
    howHeading: 'How to format a SQL query',
    howIntro: 'Three steps, and one check that proves nothing else changed.',
    steps: [
      {
        title: 'Paste the statement',
        body: 'One query or a migration file with several statements. Line breaks in the input do not matter; the formatter decides them from the tokens.',
      },
      {
        title: 'Choose keyword case and indentation',
        body: 'Upper-case keywords make clause boundaries visible in a long query; `preserve` is for a file whose existing case must not churn in review. Two spaces is the common default; a tab suits editors that render tabs at your preferred width.',
      },
      {
        title: 'Read the result for structure',
        body: 'Each line should begin with the clause it belongs to. A word standing where you expected a clause keyword is the misspelling the formatter will not flag.',
      },
      {
        title: 'Copy or download the file',
        body: 'The output goes to the clipboard or a .sql download. Because formatting is stable, running the same settings twice produces identical text, so it can sit in a pre-commit step without creating diffs of diffs.',
      },
    ],
    table: {
      heading: 'Where each construct lands',
      caption: 'The indent levels the formatter applies, using the default two-space indent.',
      head: ['Construct', 'Position', 'Example line'],
      rows: [
        ['SELECT list', 'one level in', '`  u.email,`'],
        ['JOIN and ON', 'one level in under FROM', '`  LEFT JOIN orders o` / `  ON o.user_id = u.id`'],
        ['WHERE conditions', 'AND and OR one level in', '`  AND u.vip = TRUE`'],
        ['CASE', 'WHEN and ELSE one level deeper than CASE', '`    WHEN u.active THEN \'yes\'`'],
        ['GROUP BY, ORDER BY, SET', 'columns one level in', '`  u.id,`'],
        ['Subquery', 'one level in inside the parentheses', '`  SELECT` / `    id`'],
        ['CREATE TABLE', 'statement type not split into clauses', '`CREATE TABLE t(id int, ...)` stays one line'],
      ],
      foot: 'Indent width changes the number of spaces, not the structure; the relative levels are the same with 2, 4 or a tab.',
    },
    privacyNote:
      'The statement is formatted in this tab and never sent anywhere. A proprietary query, a schema fragment or a production access key pasted by mistake stays on the machine — there is no upload to intercept.',
    faqs: [
      {
        question: 'Does the formatter validate SQL?',
        answer:
          'No. It has no connection, no dialect grammar and no catalog of tables or columns, so it cannot tell a typo from a custom keyword. It lays out what it reads and reports nothing about correctness. If you need validation, run the query against the database or a dialect parser — this page answers only "what does the text say".',
      },
      {
        question: 'Can formatting change what my query does?',
        answer:
          'The output is the input tokens in the same order with different whitespace and, if you asked for it, rewritten case on known keywords. Nothing inside a string, identifier or comment is edited, and no token is added or removed. The one way to change behaviour is the keyword-case option on an identifier that collides with a keyword, such as a column named `key` or `set` — if your schema does that, use `preserve`.',
      },
      {
        question: 'Why does CREATE TABLE stay on one line?',
        answer:
          'Because the layout is defined for query statements — SELECT, INSERT, UPDATE, DELETE and their clauses. DDL is re-spaced but not broken into a column-per-line form, so a long CREATE TABLE is readable only as far as the statement itself is short. Format the DDL by hand, or split the columns one per line before pasting.',
      },
      {
        question: 'What happens to comments?',
        answer:
          'They stay where they were: a trailing `-- note` remains at the end of its line, and a block comment between tokens keeps its position on the line it shared. A comment on its own line in the source is not moved next to a clause, because guessing which clause it belonged to would be an edit, not formatting.',
      },
      {
        question: 'Does it handle dollar-quoted PostgreSQL bodies?',
        answer:
          'Yes. `$tag$ ... $tag$` is recognised as one value and printed exactly as written, including newlines inside it, so a function body or a dynamic SQL string is never re-indented. A single `$1` placeholder is not a dollar quote and is printed as the token it is.',
      },
      {
        question: 'Why is there no dialect selector?',
        answer:
          'Because the layout rules used here — keyword lines, join indentation, CASE indentation — are the same across the common dialects. Where dialects disagree, the formatter does not decide: it preserves the original token text. The option that does change text, keyword case, applies to a fixed list of words that all of these dialects share.',
      },
    ],
    specs: [
      {
        label: 'PostgreSQL — Lexical Structure',
        href: 'https://www.postgresql.org/docs/current/sql-syntax-lexical.html',
        detail: 'String constants, quoted identifiers, dollar quoting and comments: the token boundaries the layout is not allowed to cross.',
      },
      {
        label: 'PostgreSQL — SELECT',
        href: 'https://www.postgresql.org/docs/current/sql-select.html',
        detail: 'The clause order the output follows, from WITH through LIMIT and OFFSET.',
      },
      {
        label: 'MySQL — Comments',
        href: 'https://dev.mysql.com/doc/refman/8.4/en/comments.html',
        detail: 'The `--`, `#` and `/* */` forms that are recognised as comments and kept in place.',
      },
      {
        label: 'MySQL — String Literals',
        href: 'https://dev.mysql.com/doc/refman/8.4/en/string-literals.html',
        detail: 'Quoting and escape rules — the reason a backslash inside a string is never interpreted here.',
      },
    ],
    guides: [
      { path: '/markup-tools/sql-minify/', name: 'SQL Minify', blurb: 'Take the formatted statement back to a single line for transport.' },
      { path: '/markup-tools/sql-to-json/', name: 'SQL to JSON', blurb: 'Read INSERT rows out of the same file as JSON objects.' },
    ],
  },

  'sql-minify': {
    categoryName: 'Markup and query tools',
    schemaCategory: 'Minifier',
    intro:
      'A formatted SQL file — a migration script, a seed file, a query built by an ORM — carries indentation, comments, and line breaks that a database engine does not need. This tool strips them and returns one line: the same tokens in the same order, with whitespace reduced to the minimum that keeps tokens separate. Strings, identifiers, and keyword case are never touched. Two comment forms that engines act on — MySQL executable comments and optimizer hints — are preserved; everything else is removed.',
    whatItDoesHeading: 'What is removed, what is preserved, and why the distinction matters',
    whatItDoes: [
      'The minifier removes three things: line comments (`-- …` and MySQL `# …`), block comments (`/* … */`), and whitespace runs between tokens. A space is kept only when removing it would merge two separate tokens into one — between two keywords (`SELECT FROM` cannot become `SELECTFROM`), between a number and a following word, and after a quoted value when the next token could attach to it (a string followed by `N\'x\'` or another string). Around operators, commas, parentheses, and semicolons, the spaces go: `a = 1` becomes `a=1`, `a, b` becomes `a,b`, `WHERE (x = 1)` becomes `WHERE(x=1)`. When a comment sat between two words, one space remains in its place, so `SELECT/**/1` becomes `SELECT 1`, not `SELECT1`.',
      'Quoted values are opaque to the minifier. Single-quoted strings (`\'text\'`), double-quoted identifiers (`"col"`), MySQL backtick identifiers (`` `col` ``), SQL Server bracket identifiers (`[col]`), and PostgreSQL dollar-quoted bodies (`$fn$ … $fn$`) are copied byte for byte. A semicolon, a `--`, or a `/*` inside a string cannot truncate the statement or start a comment, because the minifier tracks quoting state and does not interpret characters inside it. This matters for function definitions, which in PostgreSQL are often dollar-quoted and contain semicolons, comment syntax, and nested quotes — all of which must survive intact.',
      'Two comment forms are preserved because SQL engines treat them as instructions, not commentary. A MySQL executable comment — `/*! … */` or `/*!50100 … */` — is parsed and executed by the MySQL server as if the `/* */` wrapper were absent; removing it would drop real SQL from the statement. An optimizer hint — `/*+ … */` — changes the execution plan in MySQL 8 and Oracle; removing it would silently alter performance. Both are kept exactly as written. Every other comment is removed and counted. The minifier does not rewrite the script: statements stay in their original order, each keeps its own semicolon, and nothing is combined or re-terminated. A statement with a syntax error comes out smaller and still broken — minification is not validation.',
    ],
    featuresHeading: 'What the minifier changes and what it leaves untouched',
    features: [
      'Line comments (`-- …`, `# …`) and block comments (`/* … */`) removed',
      'MySQL executable comments (`/*! … */`) preserved — the server runs the contents',
      'Optimizer hints (`/*+ … */`) preserved — they change the execution plan',
      'Whitespace collapsed to the minimum that keeps tokens separate',
      'A space left between two words that a comment separated, so `a/**/b` becomes `a b`',
      'String literals, identifier names, and keyword case copied verbatim',
      'Dollar-quoted PostgreSQL bodies treated as opaque — semicolons and comments inside survive',
      'Semicolons kept at the end of every statement; multi-statement files become one line',
      'Statements not combined, reordered, or re-terminated',
      'Input and output byte counts reported so the saving is measured, not estimated',
    ],
    howHeading: 'Minify a SQL file in three steps',
    howIntro: 'Paste the script, check the byte count and statement count, copy the line.',
    steps: [
      {
        title: 'Paste the SQL',
        body: 'One query or a whole migration file. Comments and indentation are what will be removed; line breaks inside quoted strings are part of the string and are preserved. If the file mixes dialects — MySQL executable comments alongside PostgreSQL dollar-quoted functions — both are handled correctly.',
      },
      {
        title: 'Verify the statement count',
        body: 'Each semicolon outside quotes survives, so the number of semicolons in the output should match the input. If it does not, a string or comment in the source ended early and swallowed a delimiter — go back and check the quoting. The byte count tells you the actual saving, which depends on how much of the file was comments and indentation.',
      },
      {
        title: 'Copy the minified line',
        body: 'The output is one line by design: it is meant for a transport payload, a fixture file, or a size comparison. For code review or debugging, read the formatted original — a single line of minified SQL is hard to scan and that is the point.',
      },
    ],
    table: {
      heading: 'How each token type is handled',
      caption: 'The complete rule set. The first group is removed; the second is preserved because engines act on it; the third is copied verbatim because it carries data or identity.',
      head: ['Token type', 'What the minifier does'],
      rows: [
        ['`-- line comment` and MySQL `# line comment`', 'Removed. One space left if it separated two words.'],
        ['`/* block comment */`', 'Removed. Same space guard as line comments.'],
        ['`/*! … */` or `/*!50100 … */`', 'Preserved exactly. MySQL executes the contents as SQL — removing it would drop code.'],
        ['`/*+ … */`', 'Preserved exactly. An optimizer hint that changes the execution plan in MySQL 8 and Oracle.'],
        ['Single-quoted string `\'text\'`', 'Copied byte for byte. A `;`, `--`, or `/*` inside is content, not syntax.'],
        ['Double-quoted identifier `"col"`', 'Copied byte for byte. Treated as an identifier, not a string.'],
        ['Backtick identifier `` `col` `` (MySQL)', 'Copied byte for byte.'],
        ['Bracket identifier `[col]` (SQL Server)', 'Copied byte for byte.'],
        ['Dollar-quoted body `$tag$ … $tag$` (PostgreSQL)', 'Copied byte for byte. Used in function definitions; may contain semicolons and nested quotes.'],
        ['Keywords and identifiers', 'Case and spelling preserved. `SELECT` stays `SELECT`, `select` stays `select`.'],
        ['Whitespace between tokens', 'Collapsed to one space where tokens would merge, removed everywhere else.'],
        ['Statement semicolons', 'Kept. Multi-statement output: `SELECT 1;SELECT 2;`'],
      ],
      foot: 'The minifier never changes a character that carries meaning — not a keyword, not an identifier, not a byte inside a string. The only characters removed are whitespace and comments that no engine acts on. If a character appears in the output, it appeared in the input in the same position with the same value.',
    },
    privacyNote:
      'Minification runs entirely in this browser tab. The SQL text — which may contain credentials, internal host names, or customer data in string literals — is not uploaded, and no network request is made.',
    faqs: [
      {
        question: 'Is the minified SQL safe to run against a database?',
        answer:
          'Yes, as long as the script did not rely on a comment form the minifier removes. The token stream and its order are unchanged, so the statement means the same thing. The two comment forms that engines act on — MySQL executable comments `/*! … */` and optimizer hints `/*+ … */` — are preserved. If your script used a different comment-based directive — a PostgreSQL `/* … */` hint, for example — it was treated as an ordinary comment and removed. Check the source if you are unsure.',
      },
      {
        question: 'Why is there a space between my string and the next token?',
        answer:
          'Because removing it could merge two tokens into one. Two adjacent single-quoted strings separated by a space would, without the space, look like one string with an escaped quote in the middle. A string followed immediately by `N\'x\'` or another prefixed literal would change meaning. The minifier keeps a single space wherever a token boundary would otherwise disappear — between two words, between a number and a word, and after a quoted value when the next character could extend it.',
      },
      {
        question: 'How does it handle a file with multiple statements?',
        answer:
          'The entire file becomes one line: `SELECT 1;SELECT 2;INSERT INTO t VALUES(3);`. Semicolons inside quoted strings are not statement separators, because the minifier tracks quoting state — a string like `\'a;b\'` passes through with its semicolon intact. Nothing is added between statements and nothing is removed; each keeps its own semicolon and its own position in the sequence.',
      },
      {
        question: 'Why are MySQL /*! */ comments kept but ordinary /* */ comments removed?',
        answer:
          'Because MySQL treats `/*! … */` as executable SQL, not as a comment. The server strips the `/* */` wrapper and runs the contents — it is a way to write MySQL-specific syntax that other servers ignore. Removing it would drop real SQL from your statement. The same logic applies to `/*+ … */` optimizer hints: MySQL 8 and Oracle read them and adjust the execution plan. An ordinary `/* … */` comment is ignored by every engine, so it is safe to remove.',
      },
      {
        question: 'Does it change keyword case or normalise identifiers?',
        answer:
          'No. If the source writes `SELECT` in one place and `select` in another, the output has `SELECT` and `select` in the same places. SQL is case-insensitive for keywords, but changing case is a formatting decision, not a minification one — it would make the output harder to compare against the source. Identifier case is preserved for the same reason, and because PostgreSQL folds unquoted identifiers to lowercase while MySQL preserves case, so a case change could alter which table or column the query targets.',
      },
      {
        question: 'Will it handle PostgreSQL function definitions with dollar quoting?',
        answer:
          'Yes. A PostgreSQL function body written as `$fn$ … $fn$` is treated as an opaque string and copied verbatim. The body often contains semicolons, comment syntax, and nested quotes — all of which survive because the minifier recognises the dollar-quote delimiter and does not interpret characters inside it. The `CREATE FUNCTION` statement around it is minified normally; the body between the dollar tags is not.',
      },
    ],
    specs: [
      {
        label: 'MySQL — Comments',
        href: 'https://dev.mysql.com/doc/refman/8.4/en/comments.html',
        detail: 'The `--`, `#`, and `/* */` forms, and the `/*! … */` executable comment that is preserved because the server runs its contents.',
      },
      {
        label: 'PostgreSQL — Lexical Structure',
        href: 'https://www.postgresql.org/docs/current/sql-syntax-lexical.html',
        detail: 'String constants, quoted identifiers, and dollar quoting — the boundaries that the minifier must track to avoid interpreting characters inside them.',
      },
      {
        label: 'MySQL — String Literals',
        href: 'https://dev.mysql.com/doc/refman/8.4/en/string-literals.html',
        detail: 'Why strings are treated as opaque: MySQL backslash escapes differ from PostgreSQL, and none are applied during minification.',
      },
    ],
    guides: [
      { path: '/markup-tools/sql-formatter/', name: 'SQL Formatter', blurb: 'The readable version for review and debugging — the reverse direction of this tool.' },
      { path: '/markup-tools/sql-to-json/', name: 'SQL to JSON', blurb: 'Turn the INSERT statements inside a seed file into JSON objects for a fixture or an application.' },
    ],
  },

  'sql-to-json': {
    categoryName: 'Markup and query tools',
    schemaCategory: 'Converter',
    intro:
      'Database seed files, test fixtures, and migration scripts often live as SQL INSERT statements. When the application or the test harness needs the same rows as JSON, retyping them by hand is slow and error-prone. This converter reads the column names and literal values straight from the INSERT syntax and writes a JSON array — one object per row, one key per column — with types mapped by the SQL standard, not guessed. If a value cannot be determined from the text alone, the converter names the row and stops rather than inventing a replacement.',
    whatItDoesHeading: 'The mapping, the refusals, and the precision boundary',
    whatItDoes: [
      'Each INSERT into one table produces one JSON array. The column list written after the table name becomes the keys of every object, in the order they were declared. Each tuple in the VALUES clause becomes one object in that array. String literals become JSON strings, with SQL\'s doubled-quote escaping collapsed — `\'O\'\'Brien\'` becomes `"O\'Brien"`. The keywords `TRUE` and `FALSE` become JSON booleans regardless of letter case; `NULL` becomes JSON `null`, which is a distinct value from the string `"NULL"`. Numeric literals are written back with their exact characters: `1.50` keeps the trailing zero, `1e3` stays `1e3`, and a 19-digit integer keeps all 19 digits rather than passing through a floating-point representation that would round it. When the input contains INSERTs for several different tables, the output is a single JSON object whose property names are the table names and whose values are the row arrays.',
      'The converter reads only what is written down. A value that the database would compute — `now()`, `CURRENT_TIMESTAMP`, `1 + 2`, `DEFAULT`, a hex literal like `0x1F`, or a number with a leading zero like `012` — is rejected with the line number where it appears, because any value the converter might substitute would be fabricated. An INSERT with no column list is rejected because there are no keys to assign. `INSERT ... SELECT` and `INSERT ... DEFAULT VALUES` have no literal tuples and are rejected for the same reason. A file that mixes INSERTs with other statements — `CREATE TABLE`, `SET`, `LOCK TABLES` — is rejected at the first non-INSERT line rather than silently skipping ahead, because a partial conversion of a dump file would be missing rows without any indication. A tuple whose value count does not match its column list is rejected with the row number.',
      'The converter produces no output until every statement has been read and every value verified. A file with one bad row yields the error list and nothing else — no partial array to paste into a fixture by accident. Two SQL dialects disagree about backslash escapes inside strings: standard SQL treats a backslash as an ordinary character, MySQL treats `\\n` as a newline, and PostgreSQL\'s behaviour depends on the `standard_conforming_strings` setting. The converter follows standard SQL and leaves backslashes as written, so a MySQL dump that relied on escapes will carry them into the JSON as literal characters. Decode them in the database or in a post-processing step that knows the source dialect. When an integer exceeds 2^53 − 1 (9007199254740991), the converter emits it with every digit but adds a warning: JavaScript\'s `JSON.parse` and most JSON libraries store numbers as IEEE 754 doubles and will round the last digits, so a large identifier should be treated as a string by the consumer.',
    ],
    featuresHeading: 'What is converted, what is rejected, and what is warned',
    features: [
      'Column list after the table name becomes the JSON keys, in declared order',
      'Each VALUES tuple becomes one object; multiple tuples produce an array',
      'String literals mapped to JSON strings; doubled single quotes collapsed to one',
      'TRUE and FALSE (any case) mapped to JSON booleans true and false',
      'NULL mapped to JSON null — distinct from the string "NULL"',
      'Numeric literals preserved with exact digits: trailing zeros, exponents, all integer digits',
      'Multiple INSERTs into one table merged into a single array',
      'INSERTs into different tables grouped under one object keyed by table name',
      'Expressions (now(), 1+2, DEFAULT), hex literals, and leading zeros rejected with line numbers',
      'INSERTs without a column list, INSERT ... SELECT, and INSERT ... DEFAULT VALUES rejected',
      'Non-INSERT statements rejected at the first occurrence — no silent skipping',
      'Integers exceeding 2^53 − 1 emitted with all digits, with a precision warning',
    ],
    howHeading: 'Convert INSERT statements to JSON in four steps',
    howIntro: 'Paste the SQL, resolve every error the converter names, then take the JSON array into your application or fixture.',
    steps: [
      {
        title: 'Paste the INSERT statements',
        body: 'A seed file, a fixture, or rows copied from a database client. Comments between statements are fine. If the file contains other statement types — CREATE TABLE, SET, LOCK TABLES — extract just the INSERT blocks first, because the converter stops at the first non-INSERT line rather than filtering them out.',
      },
      {
        title: 'Resolve every error before looking at the output',
        body: 'Each error names the line and the problem: an expression the converter cannot evaluate, a value count that does not match the column list, a non-INSERT statement, or a missing column list. The converter produces no partial output, so a clean error list is the signal that the entire file was read successfully.',
      },
      {
        title: 'Check the output shape',
        body: 'One table produces a JSON array of objects. Multiple tables produce a JSON object whose properties are the table names, each holding an array. If you need a single array from a multi-table file, convert one table at a time. Empty input produces nothing — not an empty array.',
      },
      {
        title: 'Copy the JSON and validate it',
        body: 'The output is RFC 8259 JSON. If it is going into a test fixture or a config file, validate it with the [JSON validator](/json-tools/validator/). If you need the same rows in a spreadsheet, pass the JSON through the [JSON to CSV converter](/format-converters/json-to-csv/). If the warning about large integers appeared, check whether the consumer treats them as numbers or strings.',
      },
    ],
    table: {
      heading: 'How SQL literals map to JSON values',
      caption: 'The complete type mapping, grouped by SQL category. The third column states what the converter does at the boundary of each type — whether it maps, rejects, or warns.',
      head: ['SQL category', 'Example values', 'What the converter does'],
      rows: [
        ['String literals', '`\'hello\'`, `\'O\'\'Brien\'`, `\'a\\nb\'`', 'Mapped to JSON strings. Doubled quotes collapsed to one. Backslashes left as written — standard SQL treats them as ordinary characters, and the MySQL/PostgreSQL escape behaviour differs.'],
        ['Integer literals', '`42`, `-7`, `9007199254740993`', 'Mapped to JSON numbers with every digit. Values past 2^53 − 1 carry a warning that JavaScript and most libraries will round them when parsing.'],
        ['Decimal and float literals', '`3.14`, `1.50`, `1e3`, `-0.5`', 'Mapped to JSON numbers with exact characters. `1.50` keeps the trailing zero; `1e3` stays exponential. Never routed through a float during conversion.'],
        ['Boolean keywords', '`TRUE`, `FALSE`, `True`, `false`', 'Mapped to JSON `true` and `false`. Letter case does not affect the mapping.'],
        ['NULL keyword', '`NULL`, `Null`, `null`', 'Mapped to JSON `null`. This is the JSON null value, not the string `"NULL"`.'],
        ['Function calls and expressions', '`now()`, `CURRENT_DATE`, `1 + 2`, `uuid()`', 'Rejected with the line number. The value does not exist in the text; any replacement would be fabricated.'],
        ['DEFAULT keyword', '`DEFAULT`', 'Rejected with the line number. The default value is defined by the table schema, which the converter does not read.'],
        ['Hex and octal-style literals', '`0x1F`, `0b101`, `012`', 'Rejected. JSON has no hex or octal number syntax, and a leading zero has no standard meaning in a JSON number.'],
        ['Non-literal INSERT forms', '`INSERT ... SELECT`, `INSERT ... DEFAULT VALUES`', 'Rejected. No literal tuples to read; the rows come from a query or from column defaults.'],
      ],
      foot: 'Every rejection is a data-integrity decision. A fabricated timestamp, a truncated identifier, or a guessed default in a fixture is a bug that surfaces later in a test or in production — and by then it is hard to trace back to the conversion. An error with a line number tells you exactly which row to fix, and the absence of partial output means no bad data slips through unnoticed.',
    },
    privacyNote:
      'The conversion runs entirely in this browser tab. The SQL text — which may contain customer rows, internal identifiers, or seed data — is not uploaded to any server, and no network request is made during the conversion.',
    faqs: [
      {
        question: 'Why does the converter refuse expressions like now() or 1 + 2 instead of evaluating them?',
        answer:
          'Because the result of `now()` depends on when the database executes the statement, not on what is written in the file. `1 + 2` depends on the numeric types of the columns, which the INSERT text does not carry. `DEFAULT` depends on the table schema, which the converter does not read. Any value the converter might substitute would be a guess, and a guessed value in a fixture or a migration script is a silent bug. The converter names the line and lets you replace the expression with the literal value you intend.',
      },
      {
        question: 'What happens when I paste a full mysqldump or pg_dump file?',
        answer:
          'The converter stops at the first line that is not an INSERT — typically a `CREATE TABLE` or a `SET` statement near the top. It does not skip ahead to the next INSERT, because a dump file with some statements dropped would be missing data without any indication. Extract the INSERT blocks from the dump first — most editors can do this with a search for lines starting with `INSERT INTO` — and paste those. If the file has INSERTs for multiple tables, the output groups them under one object keyed by table name.',
      },
      {
        question: 'Why does my large integer come through with a warning?',
        answer:
          'RFC 8259 allows a JSON number to carry any number of digits, and the converter writes them all. But JavaScript\'s `JSON.parse`, Python\'s `json.loads` with default settings, and most JSON libraries store numbers as IEEE 754 double-precision floats, which can only represent integers exactly up to 2^53 − 1 (9007199254740991). Beyond that, the last digits are rounded. The converter warns you so you can decide: if the value is an identifier that the consumer compares by string, it is safe; if the consumer does arithmetic on it, you need a big-number library or a string representation.',
      },
      {
        question: 'Why are backslashes in my strings not converted to newlines or tabs?',
        answer:
          'Because standard SQL does not define backslash escape sequences — a backslash is an ordinary character inside a single-quoted string. MySQL extends the standard with escapes like `\\n` and `\\t`, and PostgreSQL\'s behaviour depends on the `standard_conforming_strings` configuration. The converter follows the standard and leaves backslashes as written, so the JSON contains the literal characters `\\n` (backslash followed by n), not a newline. If your input is a MySQL dump that relied on escapes, decode them in a step that knows the source dialect.',
      },
      {
        question: 'Can I convert INSERTs for several tables at once?',
        answer:
          'Yes. The output is a JSON object whose property names are the table names and whose values are arrays of row objects. For example, INSERTs into `users` and `orders` produce `{ "users": [...], "orders": [...] }`. If you need a single flat array, convert one table at a time. The converter preserves the order of tables as they appear in the input and the order of rows within each table.',
      },
      {
        question: 'What if two columns in the same INSERT have the same name?',
        answer:
          'The converter rejects the statement with an error naming the duplicate column. Two columns with the same name cannot both become the same JSON key without one value overwriting the other, and choosing which one wins would be a silent data loss. Fix the INSERT in the source — a table with duplicate column names is itself a schema error in most databases — and convert again.',
      },
      {
        question: 'Does the converter preserve the order of columns and rows?',
        answer:
          'Yes. Keys in each object appear in the order of the declared column list, and objects in the array appear in the order of the VALUES tuples. JSON does not assign meaning to key order or array order, but preserving it makes a diff between two converted files readable — which is usually the reason for converting a seed file in the first place. If the source INSERT lists columns in a different order than the table schema, the JSON follows the INSERT, not the schema.',
      },
    ],
    specs: [
      {
        label: 'PostgreSQL — INSERT Statement',
        href: 'https://www.postgresql.org/docs/current/sql-insert.html',
        detail: 'The column list and VALUES syntax the converter reads, and the clauses (SELECT, DEFAULT VALUES) it rejects because they have no literal tuples.',
      },
      {
        label: 'MySQL — INSERT Statement',
        href: 'https://dev.mysql.com/doc/refman/8.4/en/insert.html',
        detail: 'The same statement shape as PostgreSQL. The column list and tuple syntax are shared across both engines; the backslash-escape behaviour is where they differ.',
      },
      {
        label: 'RFC 8259 — The JSON Data Interchange Syntax',
        href: 'https://datatracker.ietf.org/doc/html/rfc8259',
        detail: 'The grammar the output must satisfy. Section 6 defines numbers as carrying any precision, which is why the converter emits large integers with all digits — and why the warning about 2^53 − 1 exists for consumers that do not honour that precision.',
      },
      {
        label: 'PostgreSQL — Numeric Types',
        href: 'https://www.postgresql.org/docs/current/datatype-numeric.html',
        detail: 'The exact and floating-point types on the database side, and why a database column can hold more digits than a JSON consumer that parses into a double will keep.',
      },
    ],
    guides: [
      { path: '/learn/json/', name: 'JSON: the complete specification guide', blurb: 'Numbers, precision, and what a JSON consumer will do to a value that exceeds 2^53 − 1.' },
      { path: '/json-tools/validator/', name: 'JSON Validator', blurb: 'Validate the converted array before it goes into a fixture or a config file.' },
      { path: '/format-converters/json-to-csv/', name: 'JSON to CSV', blurb: 'Take the same rows into a spreadsheet once they are JSON.' },
    ],
  },
  'html-to-markdown': {
    categoryName: 'Markup and query tools',
    schemaCategory: 'Converter',
    intro:
      'You have an HTML page — documentation, a blog post, a wiki article — and you need it as Markdown for a README, a static-site repo, or a notes app that stores `.md` files. Paste the HTML source and get Markdown back: headings, lists, tables, links, and code blocks keep their structure; classes, IDs, inline styles, and wrapper divs disappear because Markdown has nowhere to write them. The prose survives; the presentation does not.',
    whatItDoesHeading: 'What converts, what unwraps, what is dropped',
    whatItDoes: [
      'Elements with a Markdown equivalent are translated directly. `h1`–`h6` become ATX headings with `#` to `######`. `strong` and `b` become `**bold**`; `em` and `i` become `*italic*`; `del` and `s` become `~~struck~~`. `a` becomes `[text](url)`, keeping `href` and `title` and dropping every other attribute. `img` becomes `![alt](src)`, keeping `alt` and `src`. `pre`/`code` becomes a fenced block, and a `language-` or `lang-` class on the code element becomes the info string after the backticks. Lists become `-` or numbered items, with nesting preserved by indenting child items to the parent marker width. `blockquote` becomes `>`, `hr` becomes `---`, and `br` becomes two trailing spaces — the CommonMark hard break, because a plain newline in Markdown renders as a space.',
      'Elements with no Markdown equivalent are unwrapped: the tag disappears and its text content stays in place. A `<div class="card">`, a `<span style="color:red">`, a `<button>`, a `<section>` — all become their inner text. The converter never emits raw HTML in the output, because a raw tag would be rendered as markup by some Markdown renderers and shown as text by others, making the result depend on where it lands. Attributes other than `href`, `src`, `alt`, `title`, and the code language class have no destination in Markdown and are not carried. This is the fundamental trade-off: Markdown is a narrower language than HTML, and the conversion is lossy by design.',
      'Elements that are not prose are removed with their contents: `script`, `style`, `head`, `title`, `meta`, `link`, `base`, `template`, `noscript`, `iframe`, `object`, and `embed` never reach the output. HTML comments are dropped. Link and image targets using `javascript:`, `vbscript:`, or `data:` — except `data:image/` for inline images — keep their text but lose the URL. Entities are decoded: `&amp;` becomes `&`, `&copy;` becomes ©. Characters that would start Markdown syntax are backslash-escaped, so a literal `*` stays `\*` and a paragraph line beginning with `#` does not silently become a heading.',
    ],
    featuresHeading: 'What survives and what does not',
    features: [
      'Headings h1–h6 become ATX `#` headings; id and class attributes are dropped',
      'strong/b, em/i, del/s become bold, italic, and strikethrough markers',
      'Links keep href and title; target, rel, and other attributes are dropped',
      'Images keep src and alt; width, height, and loading are dropped',
      'Fenced code blocks tagged with the language from a `language-` or `lang-` class',
      'Inline code wrapped in enough backticks to survive backticks in the content',
      'Ordered lists keep a non-default start number; `reversed` and `type` are dropped',
      'Nested lists indented to the parent marker width',
      'GFM pipe tables with alignment from `align` or `text-align`',
      'Blockquotes, horizontal rules, and hard line breaks (`<br>` → two trailing spaces)',
      'Elements with no Markdown equivalent unwrapped to their text content',
      'script, style, head, iframe, object, embed, and comments removed entirely',
    ],
    howHeading: 'Convert HTML to Markdown in four steps',
    howIntro: 'Paste the source markup — not the rendered text — check what survived, fix what could not, copy.',
    steps: [
      {
        title: 'Paste the HTML source',
        body: 'Use View Source, or copy `outerHTML` from the browser inspector. Selecting text on the rendered page copies only the words and loses every tag — there is nothing to convert. A full page or a fragment both work; the converter reads whatever tags it is given.',
      },
      {
        title: 'Check the heading outline',
        body: 'Headings convert without loss, so they are the fastest way to confirm the parser saw the page you expected. If the outline is missing or flat, you probably pasted a single element instead of its container — paste the parent and try again.',
      },
      {
        title: 'Review tables and wrapper elements',
        body: 'Two conversions change meaning. A `colspan` or `rowspan` becomes a single cell, shifting everything after it left — rebuild those rows by hand if the merge carried information. A table with no `<th>` gets an empty header row, because GFM requires one. If the first row was meant to be the header, mark its cells as `th` in the source and convert again.',
      },
      {
        title: 'Copy the Markdown',
        body: 'The output is a fragment: no front matter, no file title, no wrapper. Paste it under the heading structure your repository or notes app already uses, or save it as a `.md` file. If your editor strips trailing whitespace on save, check that hard breaks (two trailing spaces) survived — some editors remove them silently.',
      },
    ],
    table: {
      heading: 'HTML input, Markdown output, and what was lost',
      caption: 'Each row is a real HTML fragment, the Markdown the converter writes for it, and the information that had no destination in Markdown. The lost column is the point of the table: this conversion is lossy, and knowing what disappears is how you decide whether the output is good enough.',
      head: ['HTML you paste', 'Markdown you get', 'What did not survive'],
      rows: [
        ['`<h2 id="install">Install</h2>`', '`## Install`', 'The `id` attribute. Markdown headings have no anchor syntax in CommonMark.'],
        ['`<strong class="warn">note</strong>`', '`**note**`', 'The `class` attribute. Bold carries the emphasis; the class does not.'],
        ['`<a href="/docs/" target="_blank" rel="noopener">read</a>`', '`[read](/docs/)`', '`target` and `rel`. The link works; it no longer opens in a new tab.'],
        ['`<img src="a.png" alt="Arch" width="400" />`', '`![Arch](a.png)`', '`width` and `height`. The image displays; its size hint is gone.'],
        ['`<pre><code class="language-js">const x = 1;</code></pre>`', '```` ```js\\nconst x = 1;\\n``` ````', 'Any highlighting markup inside the block. The language tag survives; the colours do not.'],
        ['`<ol start="3" reversed><li>a</li><li>b</li></ol>`', '`3. a\\n4. b`', '`reversed`. The start number survives; the countdown direction does not.'],
        ['`<td colspan="2">x</td><td>y</td>`', '`| x | y |`', 'The colspan. `x` fills one cell; `y` shifts left into the second column.'],
        ['`<table>` with no `<th>` row', 'A pipe table with an empty header line `|  |  |`', 'The fact that there was no header. GFM requires one, so an empty row is inserted.'],
        ['`<div class="card" style="border:1px solid red">text</div>`', '`text`', 'The wrapper, the class, and the inline style. Only the text content survives.'],
        ['`<br>` inside a paragraph', 'Two trailing spaces before the newline', 'Nothing — this is the CommonMark hard break. But editors that strip trailing whitespace will remove it.'],
        ['`<script>alert(1)</script>`', '(removed entirely)', 'The script and its content. Never reaches the output.'],
        ['`&amp;` in text', '`&` in text', 'Nothing — the entity is decoded to the character it represents.'],
      ],
      foot: 'The lost column is not a bug list; it is the shape of the conversion. Markdown is a narrower language than HTML — it has no attributes, no wrapper elements, no cell spans, no script. Everything in that column is information that Markdown cannot express, and the converter drops it rather than guessing at a replacement. If you need it, keep the HTML.',
    },
    privacyNote:
      'Conversion runs entirely in this browser tab. The HTML source is not uploaded, no network request is made, and internal pages or unpublished templates never leave your device.',
    faqs: [
      {
        question: 'Why did my div and span disappear but the text stayed?',
        answer:
          'Because `div` and `span` have no Markdown equivalent. The converter unwraps them: the tag is removed and the text content stays in place. The same happens to `section`, `article`, `button`, and any other element Markdown has no syntax for. The converter never emits raw HTML in the output, because a raw tag would be rendered as markup by some Markdown renderers and shown as literal text by others — the result would depend on which renderer reads it. The text always survives; the tag does not.',
      },
      {
        question: 'Why does my table have an empty first row?',
        answer:
          'Because GFM pipe tables require a header row — the delimiter row (`|---|---|`) must sit below one. If your HTML table had no `<th>` cells, the converter inserts an empty header row above your data to satisfy the syntax. The alternative — dropping the table entirely — would lose the data, which is worse. If the first row of your data was meant to be the header, change those `<td>` cells to `<th>` in the source and convert again.',
      },
      {
        question: 'What happens to colspan and rowspan?',
        answer:
          'They are dropped, not redistributed. A `<td colspan="2">x</td>` counts as one cell, so the cells after it shift one column left and the row is padded with an empty cell at the end. Under a three-column header, `<td colspan="2">x</td><td>y</td>` becomes `| x | y |  |`. Rowspan is handled the same way — the span is ignored and each row stands on its own. If the merged cells carried structural meaning, rebuild those rows in the Markdown after conversion.',
      },
      {
        question: 'Is the output safe if the HTML came from an untrusted source?',
        answer:
          'Against script injection, yes. `script`, `style`, `iframe`, `object`, `embed`, and `noscript` are removed with their contents. Link and image URLs using `javascript:`, `vbscript:`, or non-image `data:` schemes are stripped while keeping the text. HTML comments never reach the output. Against misleading content, no — a link with harmless text can still point at a hostile domain, and a heading can say anything. The converter prevents code execution; it does not judge the prose.',
      },
      {
        question: 'Why did my line break turn into a space?',
        answer:
          'Because in both HTML and Markdown, a newline between words is whitespace — it renders as a space, not a line break. Only a `<br>` element creates a hard break, and the converter writes it as two trailing spaces before the newline, which is the CommonMark hard-break syntax. The catch: many code editors strip trailing whitespace on save, which silently removes the hard break. If your paragraphs merge after saving, check your editor\'s whitespace settings or use a different hard-break form.',
      },
      {
        question: 'What happens to HTML entities and characters that look like Markdown?',
        answer:
          'Entities are decoded to the characters they represent: `&amp;` becomes `&`, `&copy;` becomes ©, `&#8217;` becomes \'. Then, characters that would start Markdown syntax are backslash-escaped so they stay literal. A `*` in your text becomes `\*` so it is not read as emphasis. A line beginning with `#` becomes `\#` so it is not read as a heading. A `[` becomes `\[` so it is not read as a link. The text reads the same; the markers do not trigger.',
      },
      {
        question: 'Can I get back the same HTML if I convert the Markdown back?',
        answer:
          'Not exactly. The round trip is lossy in both directions. HTML to Markdown drops attributes, wrapper elements, and cell spans. Markdown to HTML does not reconstruct them, because the information is gone — Markdown has no syntax for `class`, `id`, `style`, or `colspan`. What survives the round trip is the prose: the headings, list items, paragraphs, link text, and code content. If you need the attributes, keep the original HTML; if you need the prose, the Markdown is enough.',
      },
    ],
    specs: [
      {
        label: 'CommonMark 0.31.2',
        href: 'https://spec.commonmark.org/0.31.2/',
        detail: 'The target syntax: headings, lists, links, images, code blocks, emphasis, and hard breaks. Defines what the converter can express.',
      },
      {
        label: 'CommonMark 0.31.2 — Hard line breaks',
        href: 'https://spec.commonmark.org/0.31.2/#hard-line-breaks',
        detail: 'Why `<br>` becomes two trailing spaces: a single newline is a soft break (a space) in CommonMark.',
      },
      {
        label: 'GFM — Tables',
        href: 'https://github.github.com/gfm/#tables-extension-',
        detail: 'The pipe-table syntax the converter targets, including the required header row and the alignment colons.',
      },
      {
        label: 'WHATWG HTML — Syntax',
        href: 'https://html.spec.whatwg.org/multipage/syntax.html',
        detail: 'The input syntax: what counts as a tag, an attribute, a comment, and an entity on the HTML side.',
      },
    ],
    guides: [
      { path: '/markup-tools/markdown-to-html/', name: 'Markdown to HTML', blurb: 'The reverse direction. What survives the round trip and what does not — the two converters lose different things.' },
      { path: '/markup-tools/html-formatter/', name: 'HTML Formatter', blurb: 'Make the HTML source readable before converting it, so you can see what you are pasting.' },
    ],
  },
  'markdown-to-html': {
    categoryName: 'Markup and query tools',
    schemaCategory: 'Converter',
    intro:
      'You have Markdown — a README, a blog draft, documentation written in CommonMark — and you need the HTML that a browser will render. Paste it here and get a fragment back: headings become h1–h6, pipes become tables, checkboxes become inputs, fenced code keeps its language tag. The output is markup you can drop into a page, a template, or a CMS rich-text field.',
    whatItDoesHeading: 'Which Markdown it understands and what it does with your HTML',
    whatItDoes: [
      'The converter implements CommonMark 0.31.2 plus the GitHub Flavored Markdown extensions that most editors and platforms ship today. From CommonMark: ATX and setext headings, paragraphs, blockquotes, ordered and unordered lists with arbitrary nesting, fenced code blocks in backticks or tildes, four-space indented code, emphasis and strong emphasis, inline and reference links with titles, images, code spans, and angle-bracket autolinks. From GFM: pipe tables with alignment, task list items, and strikethrough. An ordered list starting at 3 keeps `start="3"`; a task item keeps its checked state; a table delimiter row of `:--` and `--:` sets left and right alignment on the cells.',
      'The output is a fragment, not a page. There is no doctype, no `html` or `head`, no `body`, and no stylesheet. A fenced code block carries its language as a `class="language-js"` tag so whatever highlighter the destination page loads — Prism, highlight.js, Shiki — can find it, but no colours are applied here. No heading IDs are generated, no table of contents is built, and no classes are added to elements. The fragment is plain structural HTML, ready to be styled by the page it lands in.',
      'Raw HTML in the Markdown source is escaped, not passed through. A pasted `<div>` arrives in the output as `&lt;div&gt;`, visible as text on the page. This is the single most important security decision the converter makes: Markdown allows embedded HTML by design, and that is the primary channel through which a Markdown file injects script, iframes, or event handlers into a page. Link and image targets using `javascript:`, `vbscript:`, or `data:` — except `data:image/` for inline images — are stripped of their `href` or `src` while keeping the link text. With both rules in place, nothing written in the Markdown can execute script in the output. The fragment is safe to render from untrusted input, with one caveat: link text can still point at a hostile domain, so treat the prose the way you treat any user-submitted content.',
    ],
    featuresHeading: 'What the converter supports and what it deliberately does not',
    features: [
      'ATX headings (`#` to `######`) and setext headings (underlined with `=` or `-`)',
      'Ordered and unordered lists with nesting; ordered lists keep a non-default start number',
      'GFM pipe tables with column alignment from the delimiter row',
      'Task list items (`- [x]` and `- [ ]`) rendered as disabled checkboxes',
      'Strikethrough (`~~text~~`) rendered as `<del>`',
      'Fenced code blocks in backticks or tildes, tagged with a `language-` class',
      'Four-space indented code blocks',
      'Inline and reference links in full, collapsed, and shortcut form',
      'Images, code spans, emphasis, and strong emphasis',
      'Angle-bracket autolinks (`<https://…>`) for URL and email schemes',
      'Raw HTML in the source escaped to visible text — no script injection',
      '`javascript:`, `vbscript:`, and non-image `data:` URLs stripped from links and images',
    ],
    howHeading: 'Convert Markdown to HTML in four steps',
    howIntro: 'Paste the source Markdown — not a rendered copy — check the output, then place the fragment where it needs to live.',
    steps: [
      {
        title: 'Paste the Markdown source',
        body: 'The raw text with its markers, not a copy from a rendered preview. Text copied from a rendered page has already lost its `#`, `*`, and `|` characters, and will come back as plain paragraphs with no structure.',
      },
      {
        title: 'Read the output for structure',
        body: 'Headings, lists, tables, and code blocks should appear in the order you wrote them. If a construct you expected — a footnote, a definition list — shows up as literal text, that is the signal it was not interpreted. The converter does not guess at syntax it does not implement.',
      },
      {
        title: 'Check links and any HTML you had in the source',
        body: 'A raw `<div>` should be visible as escaped text, not live markup. A `javascript:` link should have lost its `href`. Both are deliberate. If you need real HTML in the output, edit the fragment directly — do not try to smuggle it through the Markdown.',
      },
      {
        title: 'Copy the fragment into your page',
        body: 'Paste it inside an existing `body`, a template slot, or a CMS field. There is no doctype or `head`, so it adds markup to a page; it does not replace one. If the page loads a syntax highlighter, fenced code blocks will pick up their language class automatically.',
      },
    ],
    table: {
      heading: 'Markdown syntax and the exact HTML written for it',
      caption: 'Each row is a construct the converter implements, the HTML it produces, and the rule or spec behind that output. Constructs not in this table are not implemented — their syntax stays as literal text.',
      head: ['Markdown you write', 'HTML you get', 'What decides the output'],
      rows: [
        ['`# Heading`', '`<h1>Heading</h1>`', 'ATX heading syntax; six levels from `#` to `######`.'],
        ['`Heading\\n=======`', '`<h1>Heading</h1>`', 'Setext heading; `---` gives h2. Both forms are CommonMark.'],
        ['`**bold**` or `__bold__`', '`<strong>bold</strong>`', 'Strong emphasis; asterisks and underscores are equivalent.'],
        ['`*italic*` or `_italic_`', '`<em>italic</em>`', 'Emphasis; same equivalence.'],
        ['`~~struck~~`', '`<del>struck</del>`', 'GFM strikethrough extension.'],
        ['`[text](/url "title")`', '`<a href="/url" title="title">text</a>`', 'Inline link with optional title.'],
        ['`[text][ref]` with a `[ref]: /url` line', '`<a href="/url">text</a>`', 'Reference link; the definition is consumed, not printed.'],
        ['`![alt](photo.png)`', '`<img src="photo.png" alt="alt" />`', 'Image; self-closing in the output.'],
        ['`` `code` ``', '`<code>code</code>`', 'Code span; backticks of any length, matched.'],
        ['```` ```js\\nconst x = 1;\\n``` ````', '`<pre><code class="language-js">const x = 1;</code></pre>`', 'Fenced code; language becomes a class for a highlighter to find.'],
        ['`> quoted`', '`<blockquote><p>quoted</p></blockquote>`', 'Blockquote; nestable with `>>`.'],
        ['`- [x] done`', '`<li><input type="checkbox" disabled="" checked="" /> done</li>`', 'GFM task list; checkbox is disabled, state is fixed at conversion time.'],
        ['`| Left | Right |\\n|:-----|------:|\\n| a    | b      |`', '`<table>` with `<th style="text-align:left">` and `<th style="text-align:right">`', 'GFM table; the delimiter row sets column count and alignment.'],
        ['`<https://example.com>`', '`<a href="https://example.com">https://example.com</a>`', 'CommonMark autolink; requires angle brackets.'],
        ['`https://example.com` (no brackets)', '`<p>https://example.com</p>`', 'Bare URLs are not autolinks in CommonMark; they stay text.'],
        ['`<div>hi</div>`', '`<p>&lt;div&gt;hi&lt;/div&gt;</p>`', 'Raw HTML is escaped to text. This is the security rule, not a limitation.'],
      ],
      foot: 'Footnotes, definition lists, heading IDs, tables of contents, smart quotes, and math are not in this table because they are not implemented. Footnotes and definition lists have no agreed syntax in CommonMark or GFM; the others are presentation choices with competing conventions. Their syntax stays visible as text, so nothing is silently dropped — you can see what was not interpreted.',
    },
    privacyNote:
      'Conversion runs entirely in this browser tab. The Markdown source is not uploaded, no network request is made, and unpublished drafts or internal documentation never leave your device.',
    faqs: [
      {
        question: 'Why is my embedded HTML showing up as text instead of rendering?',
        answer:
          'Because the converter escapes raw HTML instead of passing it through. A `<div>` in your Markdown becomes `&lt;div&gt;` in the output, visible as text on the page. This is a security decision: raw HTML pass-through is the main way a Markdown file smuggles script, iframes, or event handlers into a page. If you need real HTML in the output, edit the generated fragment directly or wrap it in a template that inserts the markup server-side.',
      },
      {
        question: 'Why isn\'t my bare URL turned into a clickable link?',
        answer:
          'CommonMark only defines autolinks with angle brackets: `<https://example.com>` becomes a link, but `https://example.com` on its own stays text. Turning bare URLs into links is a per-renderer extension — GFM adds it for some contexts, but the behaviour is not consistent across renderers, and it produces false positives on text like `version 1.0.0` that happens to look like a domain. The converter sticks to the angle-bracket form that every CommonMark renderer agrees on.',
      },
      {
        question: 'Is there syntax highlighting in the code blocks?',
        answer:
          'No. The converter writes `<pre><code class="language-js">` and stops there. Highlighting requires a library and a theme — Prism, highlight.js, Shiki — and the right one depends on the page the fragment lands in. Adding colours here would ship a highlighter into pages that may already have one, or may not want one. The `language-` class is the standard hook that every highlighter looks for; load one on the destination page and the code blocks light up.',
      },
      {
        question: 'Can I click the task list checkboxes?',
        answer:
          'No. They are rendered as `<input type="checkbox" disabled>`, which is how GitHub renders task items in read-only views. The checked or unchecked state is fixed at conversion time, based on whether you wrote `[x]` or `[ ]`. Making them interactive requires somewhere to store the change — a database, a state object — and that is an application feature, not a conversion step.',
      },
      {
        question: 'What Markdown features are deliberately not supported?',
        answer:
          'Footnotes (`[^1]`), definition lists, heading IDs (`# Heading {#id}`), tables of contents, smart quotes (curly quotes from straight ones), and math (`$...$` or `$$...$$`). The first four have no agreed syntax in CommonMark or GFM — every renderer that supports them uses its own extension, and the outputs differ. Smart quotes and math are presentation choices with several competing conventions. When the converter meets syntax it does not implement, it leaves it as literal text, so you can see exactly what was not interpreted.',
      },
      {
        question: 'Is the output safe to render from untrusted Markdown?',
        answer:
          'Against script injection, yes. Raw HTML is escaped, and `javascript:`, `vbscript:`, and non-image `data:` URLs are stripped from links and images, so the Markdown cannot introduce executable markup. Against social engineering, no: a link can have legitimate text and point at a hostile domain, an image can have a misleading alt text, and a heading can say anything. The fragment is safe from code execution but not from misleading content — treat the prose the way you treat any user-submitted text.',
      },
      {
        question: 'Why is the output a fragment and not a full HTML page?',
        answer:
          'Because the fragment is meant to be placed inside an existing page — a blog post body, a CMS rich-text field, a template slot. A full page would bring its own `doctype`, `head`, and `body`, which would conflict with the page it lands in. If you need a standalone page, wrap the fragment in your own shell: `<!DOCTYPE html><html><head>…</head><body>` + fragment + `</body></html>`.',
      },
    ],
    specs: [
      {
        label: 'CommonMark 0.31.2',
        href: 'https://spec.commonmark.org/0.31.2/',
        detail: 'The base syntax: headings, lists, code blocks, links, images, emphasis, autolinks. Every construct in the output that is not a GFM extension is defined here.',
      },
      {
        label: 'GFM — Tables',
        href: 'https://github.github.com/gfm/#tables-extension-',
        detail: 'The pipe-table syntax, including the delimiter row that sets column count and alignment.',
      },
      {
        label: 'GFM — Task list items',
        href: 'https://github.github.com/gfm/#task-list-items-extension-',
        detail: 'The `- [x]` and `- [ ]` syntax that becomes disabled checkboxes.',
      },
      {
        label: 'GFM — Strikethrough',
        href: 'https://github.github.com/gfm/#strikethrough-extension-',
        detail: 'The `~~text~~` syntax that becomes `<del>`.',
      },
    ],
    guides: [
      { path: '/markup-tools/html-to-markdown/', name: 'HTML to Markdown', blurb: 'The reverse direction: which HTML structures survive the round trip and which do not.' },
      { path: '/markup-tools/html-formatter/', name: 'HTML Formatter', blurb: 'Lay out the generated fragment with readable indentation before it goes into a template.' },
      { path: '/markup-tools/css-minifier/', name: 'CSS Minifier', blurb: 'Shrink the stylesheet that styles the page the fragment lands in.' },
    ],
  },
  'html-formatter': {
    categoryName: 'Markup and query tools',
    schemaCategory: 'Formatter',
    intro:
      'You have a wall of HTML — minified output, a template you did not write, or markup that lost its indentation in a copy-paste — and you need to read it. Paste it here and get the same tags back, one element per line, indented to show the nesting. The structure does not change; the rendering does not change; only the whitespace you never see in the browser changes.',
    whatItDoesHeading: 'What gets reformatted and what is left alone',
    whatItDoes: [
      'The formatter walks the markup and writes each block-level element on its own line, indenting its children one level deeper. Inline elements stay in the text flow of their parent, because putting a span or a link on its own line would add line breaks that were not in the original. Between elements and inside text, runs of spaces, tabs, and newlines are collapsed to a single space — which is exactly how a browser renders them, so no visible content changes. The tags themselves are printed from the characters in your input: attribute order, quote style, self-closing slashes, and letter case all appear exactly as you wrote them.',
      'The tool does not fix HTML. A missing `</div>`, an extra `</span>`, a `<p>` inside a `<p>` — all are laid out as found. No tag is inserted, removed, renamed, or moved. The only reports are three lexical errors that stop the formatter from reading characters: an unterminated comment, a `<` that does not become a tag, and an unterminated closing tag. Each gives the line where it opens. Structural validity is a different job — run the output through the W3C validator if you need that.',
      'Five element types are treated as raw text, and their content is copied verbatim: `pre`, `textarea`, `script`, `style`, and `title`. This is not a preference; it is a requirement. Adding indentation inside `pre` renders as extra spaces on the page. Adding it inside `textarea` changes the value the form submits. Re-indenting a `script` can break a template literal or an ASI-sensitive statement. The surrounding tags are placed on their own lines, but the bytes between them are not touched. Comments and the doctype are moved to their own lines and otherwise left as written.',
    ],
    featuresHeading: 'What the formatter changes and what it preserves',
    features: [
      'Block-level elements placed one per line, children indented under their parent',
      'Inline elements kept in the surrounding text flow, not broken onto their own lines',
      'Whitespace runs in text collapsed to a single space — matching browser rendering',
      'Tags reproduced with original attribute order, quoting, case, and self-closing slashes',
      '`pre` and `textarea` content copied verbatim — whitespace there is visible content',
      '`script`, `style`, and `title` content copied verbatim — whitespace there is code or data',
      'Comments and the doctype placed on their own lines, content unchanged',
      'Void elements (`br`, `img`, `input`, etc.) never open an indentation level',
      'No tags inserted, removed, renamed, or reordered',
      'Output is stable: formatting the result again at the same indent setting produces identical bytes',
      'Three lexical errors reported with line numbers: unterminated comment, dangling `<`, unterminated closing tag',
    ],
    howHeading: 'Reformat HTML in four steps',
    howIntro: 'Paste, choose an indent width, check for errors, copy. Everything runs in this tab — the markup never leaves your browser.',
    steps: [
      {
        title: 'Paste the markup',
        body: 'A full page, a fragment, a template, or minified output from a build tool. The input needs complete comments and complete tags so the formatter can read it — it does not need valid nesting.',
      },
      {
        title: 'Choose 2 spaces, 4 spaces, or a tab',
        body: 'This sets how many characters one nesting level takes. The choice is purely cosmetic; at any given setting the output is canonical, so the same input always produces the same bytes.',
      },
      {
        title: 'Check the issue list',
        body: 'If the formatter hit a lexical problem — an unterminated comment, a `<` that never becomes a tag, or an unterminated closing tag — it reports the line where the construct opens. An empty list means the markup was read successfully, not that it is valid HTML.',
      },
      {
        title: 'Copy the formatted result',
        body: 'Only whitespace outside raw-text elements has changed. A diff against your original shows the reformatting, not structural edits — which is what you want when reviewing someone else\'s markup.',
      },
    ],
    table: {
      heading: 'Where whitespace changes and where it must not',
      caption: 'Each row is a position in the document and the rule the formatter applies to whitespace there. The principle behind every row: whitespace a browser collapses may be reformatted; whitespace that reaches the rendered page or the script engine is never touched.',
      head: ['Location in the document', 'Whitespace in your input', 'Whitespace in the output'],
      rows: [
        ['Between block-level elements', 'Any mix of spaces, tabs, newlines, or none', 'A single newline, with the next element indented to its nesting depth'],
        ['Inside paragraph or heading text', 'Runs of spaces, tabs, and newlines', 'A single space between words — what the browser renders'],
        ['Between inline elements in text', 'Spaces and newlines', 'A single space — the visible gap between the elements as rendered'],
        ['Inside `pre`', 'Anything, including blank lines and leading spaces', 'Copied byte for byte. Re-indenting would add visible spaces to the output.'],
        ['Inside `textarea`', 'Anything, including newlines', 'Copied byte for byte. Re-indenting would change the value the form field submits.'],
        ['Inside `script` or `style`', 'Anything, including newlines and indentation', 'Copied byte for byte. Re-indenting can break template literals or ASI in scripts.'],
        ['Inside `title`', 'Anything', 'Copied byte for byte. The title bar text includes this whitespace.'],
        ['Inside a comment or the doctype', 'Anything', 'Placed on its own line; internal content copied verbatim.'],
        ['Inside a tag, between attributes', 'Spaces or tabs', 'Exactly as written. Attribute order and spacing are preserved.'],
        ['Leading and trailing blank lines in the document', 'Any number', 'Removed. The output starts and ends at the first and last meaningful line.'],
      ],
      foot: 'The formatter is idempotent: a second pass at the same indent setting finds nothing to change, because the first pass already wrote the canonical form — including raw-text content, which is copied rather than re-indented.',
    },
    privacyNote:
      'Formatting happens entirely in this browser tab. The markup is not uploaded, no network request is made, and unpublished templates or internal pages never leave your device.',
    faqs: [
      {
        question: 'Will reformatting change how my page renders?',
        answer:
          'No. The formatter only changes whitespace that a browser collapses — runs of spaces and newlines between elements and inside text become a single space, which is what the browser renders anyway. Whitespace inside `pre`, `textarea`, `script`, `style`, and `title` is preserved exactly, because that whitespace is visible content or functional code. The token stream the browser parses is the same before and after.',
      },
      {
        question: 'Can it fix my HTML — close missing tags, remove extra ones, correct nesting?',
        answer:
          'No, and it should not. Automatically closing a tag or reordering elements changes the document tree, which changes rendering and scripting. The formatter lays out what it reads, including mistakes. If a `</div>` is missing, the indentation of following lines is based on the closest open element the closing tag matches, but no tag is added. For structural validation, paste the output into the W3C Markup Validator.',
      },
      {
        question: 'Why is the content of my pre or textarea not indented with the rest?',
        answer:
          'Because whitespace inside those elements is content, not formatting. In `pre`, added indentation appears as extra spaces on the rendered page. In `textarea`, it becomes part of the value the form submits. In `script`, it can alter the meaning of the code — for example, by breaking a template literal across lines or changing automatic semicolon insertion. The surrounding tags are placed on their own lines; the bytes between them are copied untouched.',
      },
      {
        question: 'Does it change attribute order, quote style, or tag case?',
        answer:
          'No. Tags are printed from the characters in your input. If you wrote `<DIV CLASS="foo">`, the output has `<DIV CLASS="foo">`. If you used single quotes, they stay single quotes. If your attributes are in a specific order — perhaps because a framework reads them in order — that order is preserved. The formatter changes whitespace between tags and inside text, not inside tags.',
      },
      {
        question: 'Is the output stable if I format it twice?',
        answer:
          'Yes. At the same indent setting, a second pass produces identical bytes. The first pass writes the canonical form: one newline between block elements, one space between inline elements and words, raw-text content copied verbatim. The second pass finds nothing to change. This matters when the formatted file is committed to version control — reformatting should not produce a diff.',
      },
      {
        question: 'Does it handle template syntax like Jinja, Mustache, or Vue mustaches?',
        answer:
          'Yes, because template expressions live inside HTML attributes or text nodes, and the formatter does not interpret them. `{{ user.name }}` is text content; `:class="{ active: isOpen }"` is an attribute value. Both are copied as-is. The formatter works on the HTML structure around them, not on the template language inside them.',
      },
      {
        question: 'What does the tag count in the output mean?',
        answer:
          'It counts every start tag and every end tag the formatter processed. A `<div>…</div>` pair counts two. A void element like `<br>` or `<img>` counts one, because it has no end tag. A `pre` or `script` block counts one for the start tag and one for the end tag, with the content handled as raw text. Comments and the doctype are not counted. The number measures how much markup was read, not whether it is valid.',
      },
    ],
    specs: [
      {
        label: 'WHATWG HTML — Syntax',
        href: 'https://html.spec.whatwg.org/multipage/syntax.html',
        detail: 'The lexical rules for tags, attributes, and comments that the formatter reads and reproduces.',
      },
      {
        label: 'WHATWG HTML — Void elements',
        href: 'https://html.spec.whatwg.org/multipage/syntax.html#void-elements',
        detail: 'The list of elements (area, base, br, col, embed, hr, img, input, link, meta, param, source, track, wbr) that have no end tag and never open an indentation level.',
      },
      {
        label: 'WHATWG HTML — Raw text elements',
        href: 'https://html.spec.whatwg.org/multipage/syntax.html#raw-text-elements',
        detail: 'Elements whose content is text, not markup — script, style, textarea, title, xmp — copied verbatim by the formatter.',
      },
      {
        label: 'WHATWG HTML — Comments',
        href: 'https://html.spec.whatwg.org/multipage/syntax.html#writing:syntax-comments',
        detail: 'The comment syntax that the unterminated-comment error detects.',
      },
    ],
    guides: [
      { path: '/markup-tools/html-to-markdown/', name: 'HTML to Markdown', blurb: 'Convert the formatted source to Markdown without retyping the content.' },
      { path: '/markup-tools/markdown-to-html/', name: 'Markdown to HTML', blurb: 'Generate a fragment from Markdown, then format it here for readability.' },
      { path: '/markup-tools/css-minifier/', name: 'CSS Minifier', blurb: 'Make the HTML readable with this tool while the stylesheet gets smaller with that one.' },
    ],
  },
  'css-minifier': {
    categoryName: 'Markup and query tools',
    schemaCategory: 'Minifier',
    intro:
      'A CSS file ships every byte over the network. This tool strips the bytes a browser never needs — comments, redundant whitespace, trailing semicolons — and returns a stylesheet that parses to the exact same token stream. No value is rewritten, no rule is reordered, no shorthand is invented. The output is smaller; the rendering is not.',
    whatItDoesHeading: 'What a byte-level minifier changes and why it stops there',
    whatItDoes: [
      'Three categories of bytes are removed. Comments (`/* … */`) carry no semantics and are dropped, with one exception: a comment whose first character inside is `!` (`/*! … */`) is preserved, because that is the long-standing convention for license and copyright headers recognised across the ecosystem. Whitespace runs are collapsed to the single space or zero spaces the grammar requires. The final semicolon before each closing brace is removed, because a declaration block closes with `}`, not `;}`.',
      'Whitespace is the only place a byte-level minifier can guess wrong, so the rules are mechanical. A space is kept when removing it would merge two tokens: between at-rule keywords (`screen and`), around the `+` and `-` operators inside `calc()` where the minus must stay distinguishable from a negative number, before a colon in a selector (`a :hover` is a descendant selector, `a:hover` is a pseudo-class), and inside multi-part values (`0 auto`, `bold 14px`). A space is removed when it sits between a token and a delimiter that already separates: after a declaration colon, around commas, around `{` `}` `;`, and before `!important`.',
      'Everything else is left exactly as typed. `#ffffff` is not shortened to `#fff`. `0px` is not shortened to `0`. `rgb(255,0,0)` is not folded into a hex colour. `margin: 10px 20px 10px 20px` is not collapsed to `margin:10px 20px`. Those are value rewrites, and a byte-level minifier does not attempt them: it removes only characters the token grammar treats as insignificant. `0px` and `0` show why the boundary is worth keeping. They are interchangeable for `margin`, but a custom property keeps its token stream, so a value that works as `0px` inside `calc(100% - var(--gap))` becomes an invalid calculation when written as `0` — a percentage and a number are not compatible operands. The saving is smaller than a structural optimiser would produce; every character that remains is read exactly as it was before.',
    ],
    featuresHeading: 'What is removed, what is kept, what is never touched',
    features: [
      'Comments removed; `/*!` license blocks preserved byte for byte',
      'Whitespace collapsed to the minimum the CSS token grammar requires',
      'Trailing semicolon before each `}` removed',
      'Space after a declaration colon removed: `color: red` becomes `color:red`',
      'Spaces around commas in values and selector lists removed',
      'Space before `!important` removed',
      'Selector combinators (`>`, `+`, `~`) and descendant spaces kept as written',
      'Spaces inside `calc()` around `+` and `-` kept — required by the values syntax',
      'At-rule preludes (`screen and`, `(min-width:600px)`) kept structurally intact',
      'Colours, numbers, units, functions, and string contents never rewritten',
      'Rules emitted in source order — no merging, deduplication, or reordering',
      'Unterminated `/*`, string, or `url(` reported with the line number where it opens',
    ],
    howHeading: 'Minify a stylesheet in four steps',
    howIntro: 'Paste, check the issue list, spot-check two things, copy. The whole process is in-browser; nothing is sent to a server.',
    steps: [
      {
        title: 'Paste your CSS',
        body: 'A single rule, a component stylesheet, or a full bundled file. Formatting and comments are exactly what will be removed, so a human-readable source file is the expected input — there is no benefit to pre-compressing it.',
      },
      {
        title: 'Read the issue list',
        body: 'The only three possible reports are an unterminated comment, an unterminated string, and an unterminated `url(`. Each gives the line where the construct opens. An empty list means the file tokenised cleanly — it does not mean the CSS is valid, because a missing `}` is not a tokenisation error and is not reported.',
      },
      {
        title: 'Spot-check selectors and values',
        body: 'Two things to verify: descendant selectors (`a :hover`) keep their space, and `url()` or string contents with spaces inside them are unchanged. If a selector relied on a space before a colon, it will still have it. If a value had `0 auto`, it will still read `0 auto`.',
      },
      {
        title: 'Copy the result',
        body: 'The minified CSS is on a single line. `/*!` comments survive, so a license header written with that prefix is still present in the output. Save it as `styles.min.css` or paste it directly into a `<style>` tag.',
      },
    ],
    table: {
      heading: 'Input, output, and the rule behind each change',
      caption: 'Each row is a real CSS fragment. The output column is exactly what this minifier writes for that input — no more, no less.',
      head: ['Input', 'Output', 'Why'],
      rows: [
        ['`/* TODO: revisit */ a { color: red; }`', '`a{color:red}`', 'Comment dropped; colon space and trailing semicolon removed.'],
        ['`/*! Copyright 2026 Acme */`', '`/*! Copyright 2026 Acme */`', 'The `!` marks a license block; preserved exactly.'],
        ['`a :hover { color: blue; }`', '`a :hover{color:blue}`', 'The space before `:` makes this a descendant selector. Removing it would change the match.'],
        ['`a:hover { color: blue; }`', '`a:hover{color:blue}`', 'No space before `:`, so none is added. This is a pseudo-class.'],
        ['`@media screen and (min-width: 600px)`', '`@media screen and (min-width:600px)`', '`screen and` needs its space; the colon inside the condition is a delimiter, its space goes.'],
        ['`a { margin: 0 auto; }`', '`a{margin:0 auto}`', 'The space separates two values. Without it, `0auto` is one invalid token.'],
        ['`a { width: calc(100% - 2rem); }`', '`a{width:calc(100% - 2rem)}`', 'The spaces around `-` are required by the calc grammar. `100%-2rem` would parse as `100%` followed by `-2rem`.'],
        ['`a { color: #ffffff; }`', '`a{color:#ffffff}`', 'Not shortened to `#fff`. The two are equivalent in most contexts but not all; the minifier does not guess.'],
        ['`a { background: rgb(255, 0, 0); }`', '`a{background:rgb(255,0,0)}`', 'Comma spaces removed; the function and its arguments are otherwise untouched. Not folded to `#f00`.'],
        ['`a { content: "a  ;  b"; }`', '`a{content:"a  ;  b"}`', 'A string is a single token. The semicolons and spaces inside it are content, not syntax.'],
        ['`a { background: url("img/a b.png"); }`', '`a{background:url("img/a b.png")}`', 'The `url()` argument is preserved verbatim, including the space in the filename.'],
        ['`a { color: red; } b { color: blue; }`', '`a{color:red} b{color:blue}`', 'The `}` already closes the first rule, so the space is not syntactically required. It is kept as a safety margin so every parser — including buggy ones — sees the rule boundary.'],
        ['`a { color: red !important; }`', '`a{color:red!important}`', 'The space before `!important` is not required by the grammar and is removed.'],
      ],
      foot: 'Every removal is justified by the CSS Syntax Level 3 token grammar: a byte leaves only when the token stream is identical without it. That is why the output is always smaller but never different in meaning — and why a property-aware optimiser can beat these savings only by making changes this tool refuses to make.',
    },
    privacyNote:
      'Minification runs entirely in this browser tab. The stylesheet never leaves your device, no network request is made, and no linked `url()` resource is fetched.',
    faqs: [
      {
        question: 'Why doesn\'t it shorten #ffffff to #fff or drop the px from 0px?',
        answer:
          'Because those are value rewrites, not whitespace removal, and this tool removes only bytes the token grammar treats as insignificant. `#ffffff` and `#fff` render identically in CSS colour contexts, so the shorter form is not wrong — it is simply a different optimisation, and this tool does not perform it. `0px` and `0` are interchangeable for `margin`, but not when the value passes through a custom property into `calc()`: `calc(100% - 0)` is invalid where `calc(100% - 0px)` is valid. Deciding which rewrite is safe in which context requires property knowledge; a byte-level minifier makes no such decisions, so it never has to be right about a property\'s grammar.',
      },
      {
        question: 'Which spaces are kept and why?',
        answer:
          'A space is kept wherever removing it would change how the tokens are read. Four places qualify: between at-rule keywords (`screen and`), around `+` and `-` inside `calc()` where the minus must stay separate from a negative literal, before a colon in a selector where `a :hover` and `a:hover` match different elements, and inside multi-component values like `0 auto` or `bold 14px/1.5`. A fifth space survives by choice, not necessity: `a{…}b{…}` parses the same as `a{…} b{…}`, but the space is kept as a safety margin so the rule boundary is visible to every parser. Every other space sits between a token and a structural delimiter (`:`, `,`, `{`, `}`, `;`) and is removed.',
      },
      {
        question: 'Are license comments preserved?',
        answer:
          'Yes, if they start with `/*!`. The exclamation mark is the convention that clean-css, YUI Compressor, cssnano and other tools recognise as a preservation marker for license and copyright text. A plain `/* … */` comment is removed. The removed-comments count shown in the UI excludes preserved `/*!` blocks.',
      },
      {
        question: 'What errors can it report?',
        answer:
          'Three: an unterminated `/*` comment, an unterminated string (missing closing quote), and an unterminated `url(` (missing closing parenthesis). Each is reported with the line where the construct opens, because after that point the rest of the file is consumed as part of the unterminated token and there is no reliable way to recover. A missing closing brace is not reported — the tokeniser reaches end of file and still produces output, so a clean issue list does not certify that the CSS is well-formed.',
      },
      {
        question: 'Does it merge duplicate rules or reorder declarations?',
        answer:
          'No. Rules appear in the output in the same order as the input, with the same selectors and the same declarations. Merging `a{color:red}` and `a{color:blue}` into one rule, deduplicating `a{color:red;color:red}`, or reordering declarations inside a block would all change the cascade or override behaviour. The minifier is not a structural optimiser; it only removes bytes.',
      },
      {
        question: 'Does it handle nested at-rules like @media inside @supports?',
        answer:
          'Yes. `@supports`, `@media`, `@container` and other block at-rules keep their prelude, braces, and nesting. The declarations inside each block are minified by the same whitespace and semicolon rules. The prelude itself is whitespace-normalised but never restructured, so a media query like `(min-width:600px) and (max-width:900px)` stays correct.',
      },
      {
        question: 'How much does it save compared to a full optimiser like cssnano?',
        answer:
          'Less. On a well-formatted stylesheet, most of the wasted bytes are indentation, comments, and whitespace — which is exactly what this tool removes. A structural optimiser that also shortens colours, drops zero units, and merges shorthands will remove more on the same input. The trade-off is that every additional optimisation is a rewrite that could be wrong in some context, and this tool performs none of them. If you need maximum savings and are willing to verify the output, run a structural optimiser after this one.',
      },
    ],
    specs: [
      {
        label: 'CSS Syntax Level 3',
        href: 'https://www.w3.org/TR/css-syntax-3/',
        detail: 'Defines the tokeniser — comments, strings, numeric tokens, whitespace — that determines which bytes are syntactically insignificant and can be removed.',
      },
      {
        label: 'CSS Values and Units Level 4',
        href: 'https://www.w3.org/TR/css-values-4/',
        detail: 'Defines the calc() grammar, including the requirement that + and - operators be surrounded by whitespace — the reason those spaces are preserved.',
      },
      {
        label: 'Media Queries Level 4',
        href: 'https://www.w3.org/TR/mediaqueries-4/',
        detail: 'Defines the at-rule prelude syntax whose keyword spaces (`and`, `or`, `not`) and condition parentheses must be preserved.',
      },
    ],
    guides: [
      { path: '/markup-tools/html-formatter/', name: 'HTML Formatter', blurb: 'Format the markup that references this stylesheet — the companion to minifying the CSS.' },
      { path: '/markup-tools/markdown-to-html/', name: 'Markdown to HTML', blurb: 'Convert content to HTML, then style and minify the result for production.' },
    ],
  },
}
