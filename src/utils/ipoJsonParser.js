/**
 * ipoJsonParser.js
 * Safe JSON parser with precise syntax error localization and diagnostic messages.
 */

/**
 * Calculates line number and column number from a character index in a string.
 */
function getLineAndColFromIndex(text, index) {
<<<<<<< HEAD
    if (index < 0) return { line: 1, col: 1 }
    const lines = text.slice(0, index).split('\n')
    const line = lines.length
    const col = lines[lines.length - 1].length + 1
    return { line, col }
=======
  if (index < 0) return { line: 1, col: 1 }
  const lines = text.slice(0, index).split('\n')
  const line = lines.length
  const col = lines[lines.length - 1].length + 1
  return { line, col }
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
}

/**
 * Attempts to extract error position from standard JSON.parse error message.
 * e.g., "Unexpected token '}', ... is not valid JSON at position 124"
 * or "JSON.parse: unexpected character at line 4 column 2 of the JSON data"
 */
function extractPositionFromError(errMessage, text) {
<<<<<<< HEAD
    // Pattern 1: "... at position 123"
    const posMatch = errMessage.match(/at position (\d+)/i)
    if (posMatch) {
        const charIndex = parseInt(posMatch[1], 10)
        return { charIndex, ...getLineAndColFromIndex(text, charIndex) }
    }
    // Pattern 2: "... line 12 column 34"
    const lineColMatch = errMessage.match(/line (\d+) column (\d+)/i)
    if (lineColMatch) {
        return {
            line: parseInt(lineColMatch[1], 10),
            col: parseInt(lineColMatch[2], 10),
            charIndex: null,
        }
    }
    return { line: null, col: null, charIndex: null }
=======
  // Pattern 1: "... at position 123"
  const posMatch = errMessage.match(/at position (\d+)/i)
  if (posMatch) {
    const charIndex = parseInt(posMatch[1], 10)
    return { charIndex, ...getLineAndColFromIndex(text, charIndex) }
  }

  // Pattern 2: "... line 12 column 34"
  const lineColMatch = errMessage.match(/line (\d+) column (\d+)/i)
  if (lineColMatch) {
    return {
      line: parseInt(lineColMatch[1], 10),
      col: parseInt(lineColMatch[2], 10),
      charIndex: null,
    }
  }

  return { line: null, col: null, charIndex: null }
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
}

/**
 * Provides helpful diagnostic hints based on common syntax blunders (missing commas, trailing commas, single quotes).
 */
function getSyntaxHint(rawString, errPosition) {
<<<<<<< HEAD
    if (/'/.test(rawString) && !/"/.test(rawString)) {
        return 'JSON requires double quotes ("...") for property names and strings, not single quotes (\'...\').'
    }
    if (errPosition.line && errPosition.line > 1) {
        const lines = rawString.split('\n')
        const prevLine = lines[errPosition.line - 2]?.trim()
        if (prevLine && !prevLine.endsWith(',') && !prevLine.endsWith('{') && !prevLine.endsWith('[')) {
            return `Line ${errPosition.line - 1} might be missing a comma at the end.`
        }
    }
    return null
}

/**
 * ChatGPT answers are often pasted whole: with ```json marks, or with a sentence before / after the JSON.
 * Strip that so the JSON itself can be read. `notes` tells the admin what was removed.
 *
 * @param {string} rawString
 * @returns {{ text: string, notes: string[] }}
 */
export function cleanPastedJson(rawString) {
    const notes = []
    let text = String(rawString ?? '').replace(/^\uFEFF/, '').trim()
    // JSON pasted as an escaped string: "{\"ipo_details\": ...}"
    if (text.startsWith('"') && text.endsWith('"')) {
        try {
            const inner = JSON.parse(text)
            if (typeof inner === 'string' && /^\s*[{[]/.test(inner)) {
                text = inner.trim()
                notes.push('The JSON was wrapped in quotes; it was unwrapped.')
            }
        } catch { /* not an escaped string; the checks below deal with it */ }
    }
    // ```json ... ``` code block (use the first block that holds an object or array)
    const blocks = [...text.matchAll(/```[a-zA-Z]*\s*\n?([\s\S]*?)```/g)].map(m => m[1].trim())
    const block = blocks.find(b => b.startsWith('{') || b.startsWith('['))
    if (block) {
        text = block
        notes.push('Removed the ``` code-block marks around the JSON.')
    } else if (text.startsWith('```')) {
        text = text.replace(/^```[a-zA-Z]*\s*/, '').replace(/```\s*$/, '').trim()
        notes.push('Removed the ``` code-block marks around the JSON.')
    }
    // text before / after the braces, e.g. 'Here is the JSON: { ... } Hope this helps'
    if (!text.startsWith('{') && !text.startsWith('[')) {
        const first = text.indexOf('{')
        const last = text.lastIndexOf('}')
        if (first !== -1 && last > first) {
            text = text.slice(first, last + 1)
            notes.push('Ignored the text before / after the JSON.')
        }
    }
    return { text, notes }
=======
  if (/'/.test(rawString) && !/"/.test(rawString)) {
    return 'JSON requires double quotes ("...") for property names and strings, not single quotes (\'...\').'
  }

  if (errPosition.line && errPosition.line > 1) {
    const lines = rawString.split('\n')
    const prevLine = lines[errPosition.line - 2]?.trim()
    if (prevLine && !prevLine.endsWith(',') && !prevLine.endsWith('{') && !prevLine.endsWith('[')) {
      return `Line ${errPosition.line - 1} might be missing a comma at the end.`
    }
  }

  return null
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
}

/**
 * Safely parses raw JSON text.
<<<<<<< HEAD
 *
 * @param {string} rawString
 * @returns {{ success: boolean, data: object|null, error: string|null, errorDetails: object|null, notes: string[] }}
 */
export function safeParseIpoJson(rawString) {
    if (!rawString || typeof rawString !== 'string' || !rawString.trim()) {
        return { success: false, data: null, error: 'Pasted text is empty. Please paste valid IPO JSON.', errorDetails: null, notes: [], }
    }
    const { text: trimmed, notes } = cleanPastedJson(rawString)
    // Guard against non-JSON inputs like HTML, XML, or plain text
    if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) {
        return {
            success: false,
            data: null,
            error: 'Input does not start with "{" or "[". Please ensure you copied a valid JSON object.',
            errorDetails: { line: 1, col: 1 },
            notes,
        }
    }
    try {
        const parsed = JSON.parse(trimmed)
        if (typeof parsed !== 'object' || parsed === null) {
            return { success: false, data: null, error: 'JSON must represent an object or array.', errorDetails: null, notes, }
        }
        return { success: true, data: parsed, error: null, errorDetails: null, notes, }
    } catch (err) {
        const rawMsg = err?.message || 'Syntax error in JSON.'
        const pos = extractPositionFromError(rawMsg, trimmed)
        const hint = getSyntaxHint(trimmed, pos)
        let formattedMsg = `JSON Syntax Error: ${rawMsg}`
        if (pos.line && pos.col) {
            formattedMsg = `JSON Syntax Error at Line ${pos.line}, Column ${pos.col}: ${rawMsg}`
        }
        if (hint) {
            formattedMsg += ` Hint: ${hint}`
        }
        return {
            success: false,
            data: null,
            error: formattedMsg,
            errorDetails: { rawMessage: rawMsg, line: pos.line, col: pos.col, charIndex: pos.charIndex, hint: hint, },
            notes,
        }
    }
=======
 * 
 * @param {string} rawString 
 * @returns {{ success: boolean, data: object|null, error: string|null, errorDetails: object|null }}
 */
export function safeParseIpoJson(rawString) {
  if (!rawString || typeof rawString !== 'string' || !rawString.trim()) {
    return {
      success: false,
      data: null,
      error: 'Pasted text is empty. Please paste valid IPO JSON.',
      errorDetails: null,
    }
  }

  const trimmed = rawString.trim()

  // Guard against non-JSON inputs like HTML, XML, or plain text
  if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) {
    return {
      success: false,
      data: null,
      error: 'Input does not start with "{" or "[". Please ensure you copied a valid JSON object.',
      errorDetails: { line: 1, col: 1 },
    }
  }

  try {
    const parsed = JSON.parse(trimmed)

    if (typeof parsed !== 'object' || parsed === null) {
      return {
        success: false,
        data: null,
        error: 'JSON must represent an object or array.',
        errorDetails: null,
      }
    }

    return {
      success: true,
      data: parsed,
      error: null,
      errorDetails: null,
    }
  } catch (err) {
    const rawMsg = err?.message || 'Syntax error in JSON.'
    const pos = extractPositionFromError(rawMsg, trimmed)
    const hint = getSyntaxHint(trimmed, pos)

    let formattedMsg = `JSON Syntax Error: ${rawMsg}`
    if (pos.line && pos.col) {
      formattedMsg = `JSON Syntax Error at Line ${pos.line}, Column ${pos.col}: ${rawMsg}`
    }
    if (hint) {
      formattedMsg += ` Hint: ${hint}`
    }

    return {
      success: false,
      data: null,
      error: formattedMsg,
      errorDetails: {
        rawMessage: rawMsg,
        line: pos.line,
        col: pos.col,
        charIndex: pos.charIndex,
        hint: hint,
      },
    }
  }
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
}
