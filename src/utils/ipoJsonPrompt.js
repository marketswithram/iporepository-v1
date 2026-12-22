/**
 * ipoJsonPrompt.js - the fixed prompt to give ChatGPT so that its answer can be pasted straight into
 * Admin > IPOs > Create IPO > Import IPO JSON.
 *
 * The JSON format and the field guide are generated from ipoSchema.js (the same list the importer reads),
 * so the prompt can never ask for a name the importer does not understand.
 */
import { IPO_FIELDS, FIN_METRICS } from './ipoSchema.js'
import { setByPath } from './ipoNormalizers.js'

const PERIODS = ['PERIOD_1_END_DATE', 'PERIOD_2_END_DATE']
const FINANCIAL_YEARS = ['FY24', 'FY25', 'FY26']

/** The empty value shown in the JSON format for one field. */
function placeholderFor(field) {
  if (field.templateValue !== undefined) return field.templateValue
  switch (field.type) {
    case 'list':
      return []
    case 'metric':
      return field.periodBased
        ? Object.fromEntries(PERIODS.map((p) => [p, null]))
        : null
    case 'lots':
      return ['Retail', 'S-HNI', 'B-HNI'].map((category) => ({
        category,
        minimum_lots: null,
        shares: null,
        amount: null,
      }))
    case 'periods':
      return Object.fromEntries(
        FINANCIAL_YEARS.map((fy) => [
          fy,
          Object.fromEntries(FIN_METRICS.map((m) => [m.promptKey, null])),
        ]),
      )
    case 'faq':
      return [{ question: null, answer: null }]
    case 'extras':
      return [{ label: null, value: null }]
    default:
      return null
  }
}

/** The exact JSON object ChatGPT must fill in. */
export function buildIpoJsonTemplate() {
  const template = {}
  for (const f of IPO_FIELDS) {
    if (f.prompt === false) continue
    setByPath(template, f.promptSrc ?? f.src[0], placeholderFor(f))
  }
  return template
}

function typeLabel(f) {
  const unit = f.unit === 'x' ? 'times' : f.unit
  switch (f.type) {
    case 'text':
    case 'longtext':
    case 'registrar':
      return 'string'
    case 'number':
      return unit ? `number (${unit})` : 'number'
    case 'int':
      return unit ? `whole number (${unit})` : 'whole number'
    case 'croreText':
      return 'number (₹ crore)'
    case 'metric':
      return f.periodBased
        ? 'object { "<period end date>": number }'
        : unit
          ? `number (${unit})`
          : 'number'
    case 'bool':
      return 'true or false'
    case 'date':
      return 'date as "YYYY-MM-DD"'
    case 'list':
      return 'array of strings'
    default:
      return 'see below'
  }
}

/** One line per key: path | type | meaning. */
export function buildFieldGuideLines() {
  const lines = []
  for (const f of IPO_FIELDS) {
    if (f.prompt === false) continue
    if (f.guide) {
      lines.push(`- ${f.promptSrc ?? f.src[0]}: ${f.hint}.`)
      for (const [path, type, text] of f.guide)
        lines.push(`    - ${path} | ${type} | ${text}`)
      continue
    }
    lines.push(`- ${f.src[0]} | ${typeLabel(f)} | ${f.hint}`)
  }
  return lines
}

export const PROMPT_MARKER_START = '<<<PROMPT START>>>'
export const PROMPT_MARKER_END = '<<<PROMPT END>>>'

export function buildIpoJsonPrompt() {
  const template = JSON.stringify(buildIpoJsonTemplate(), null, 2)
  const guide = buildFieldGuideLines().join('\n')
  const p1 = PERIODS[0]
  const p2 = PERIODS[1]

  return `You are a careful IPO data researcher for an Indian IPO tracking app.

TASK
Research the IPO named below on the live internet and answer with ONE JSON object in exactly the format shown under "JSON FORMAT". My app reads your answer automatically, so every key name, type and unit must match exactly.

IPO TO RESEARCH
IPO name: [WRITE THE IPO NAME HERE]
IPO page link (optional): [PASTE THE LIVE IPO PAGE LINK HERE]

WHERE TO LOOK
1. Start with the live IPO page (IPO Gyani is my main source) for the price band, dates, lot size, GMP, subscription, key indicators and financials.
2. Cross-check and fill the gaps with official sources: the NSE / BSE IPO pages, the RHP / prospectus, the registrar's page and the company's investor page.
3. If sources disagree, trust the official source (NSE / BSE / RHP). For GMP and live subscription the IPO page is the source.
4. Never invent, estimate or round a number. If you cannot find a value, use null.

RULES
1. Reply with the JSON only, inside one \`\`\`json code block. No text before or after it.
2. Keep EVERY key exactly as written in JSON FORMAT. Do not rename, add, remove or re-order keys. A value you cannot find is null (an empty list is []).
3. Numbers are plain JSON numbers such as 14924 or 82.5. No quotes, no commas, no ₹, no %, no "x", no "Cr".
4. The unit of every number is given in the FIELD GUIDE: ₹ crore, ₹ (rupees), % (a plain number: 8.5 means 8.5%), times (3.79 means 3.79x) or shares.
5. Dates are text in the form "2026-11-05" (YYYY-MM-DD).
6. true and false (no quotes) are only for the yes / no fields.
7. In "kpi": replace ${p1} and ${p2} everywhere with the real period-end dates of the key indicators (YYYY-MM-DD, newest first, add a third period if the page shows one), and use the same dates in "reporting_periods" and in every ratio.
8. In "financials.periods": use the last 3 financial years you can find (for example "FY24", "FY25", "FY26"), with amounts in ₹ crore. A ratio that the source does not show for a year is null.
9. GMP is unofficial: keep "is_official_exchange_data" false and keep the note.
10. In "subscription": fill what the source shows now. Categories that are not published yet are null. Put the day / status text in the label fields.
11. In "lot_size_details": exactly three rows (Retail, S-HNI, B-HNI) with the MINIMUM application of each. minimum_lots = number of lots, shares = minimum_lots x lot size, amount = shares x upper price band.
12. In "faq": 8 to 10 short, factual questions and answers about this IPO, using only facts you found.
13. Other useful company facts (employees, plant capacity, plant area ...) go in "company_details.key_facts" as {"label", "value"} pairs. Do not add new keys anywhere else.
14. No citations, footnotes, source markers, links, or third-party website names (do not mention IPO Gyani or any tracker site) inside any text value such as "subscription.note", "gmp.note", "company_details.summary", "official_documents.note", or "faq". The only links allowed are in the website and document fields.

JSON FORMAT (copy this exactly and replace the null values)
\`\`\`json
${template}
\`\`\`

FIELD GUIDE (path | type | meaning)
${guide}

BEFORE YOU ANSWER, CHECK
- The JSON is valid: double quotes only, no comments, no trailing commas.
- Every key from JSON FORMAT is still there, and no extra key was added.
- No number is inside quotes, and nothing was guessed (not found = null).
- ${p1} and ${p2} no longer appear anywhere.`
}
