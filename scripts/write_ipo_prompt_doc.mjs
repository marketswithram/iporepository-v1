// Rewrites IPO_JSON_PROMPT.md from the prompt the app generates (src/utils/ipoJsonPrompt.js).
// Run it from the project folder after the list of IPO fields (src/utils/ipoSchema.js) changes:
//   node scripts/write_ipo_prompt_doc.mjs
// The test "P5" in test/ipoImportSchema.test.js fails when the doc and the app disagree.
import fs from 'node:fs'
import { buildIpoJsonPrompt } from '../src/utils/ipoJsonPrompt.js'

const prompt = buildIpoJsonPrompt()

const doc = `# ChatGPT prompt for "Import IPO JSON"

Use this when you create an IPO from JSON (Admin > IPOs > Create IPO > Import IPO JSON).

## How to use it

1. Copy the prompt below. You can also click **Copy ChatGPT prompt** on the Import IPO JSON screen: it gives the same text.
2. Open ChatGPT (with web search switched on), paste the prompt, and write the IPO name at the top (and the page link, if you have it).
3. ChatGPT answers with one JSON block. Copy it and paste it in the **Paste IPO JSON** box, then click **Preview IPO**.
4. The screen lists every field the JSON did not contain. Fill it in by hand, ignore it, or go back and paste a new JSON.

This file is checked by a test: it always contains the same prompt as the app. If the list of fields in the app changes, run \`node scripts/write_ipo_prompt_doc.mjs\` to refresh it.

## The prompt

<!-- PROMPT START -->
\`\`\`\`text
__PROMPT__
\`\`\`\`
<!-- PROMPT END -->
`

const target = new URL('../IPO_JSON_PROMPT.md', import.meta.url)
fs.writeFileSync(
  target,
  doc.replace('__PROMPT__', () => prompt),
  'utf8',
)
console.log(`Wrote IPO_JSON_PROMPT.md (${prompt.length} characters of prompt)`)
