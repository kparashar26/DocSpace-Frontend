import type { DocItem } from '../store/context'

/**
 * Local stand-in for the AI backend.
 * It does simple keyword retrieval over documents whose text is available in the browser.
 * To connect a real backend, replace the body of this function with a call through
 * `api` from ./api (e.g. `api.post('/chat', { question })`) and make it async.
 */
const STOP = new Set([
  'the',
  'and',
  'for',
  'are',
  'was',
  'what',
  'who',
  'how',
  'when',
  'where',
  'which',
  'this',
  'that',
  'with',
  'about',
  'from',
  'does',
  'did',
  'has',
  'have',
  'into',
  'your',
  'you',
  'can',
  'tell',
  'me',
  'say',
  'says',
  'there',
  'their',
  'main',
  'is',
  'in',
  'of',
  'to',
  'a',
  'an',
])

const words = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP.has(w))

export interface Answer {
  text: string
  /** Document the answer was taken from, when there is one. */
  source?: string
}

export function answerFromDocuments(question: string, docs: DocItem[]): Answer {
  if (docs.length === 0) {
    return {
      text: "You haven't uploaded any documents yet. Head to Upload Documents and add one, then ask me about it.",
    }
  }

  if (/\b(list|show|which|what)\b.*\bdocuments?\b/i.test(question)) {
    return {
      text: `You have ${docs.length} document${docs.length === 1 ? '' : 's'}: ${docs
        .map((d) => d.name)
        .join(', ')}.`,
    }
  }

  const readable = docs.filter((d) => d.content)
  if (readable.length === 0) {
    return {
      text: `I can see ${docs.length} document${
        docs.length === 1 ? '' : 's'
      }, but I can only read the text of .txt files in this demo. Upload a .txt file or connect the backend to read PDF and DOCX content.`,
    }
  }

  const q = new Set(words(question))
  let best: { score: number; doc: DocItem; sentence: string } | null = null

  for (const doc of readable) {
    const sentences = doc.content!.split(/(?<=[.!?])\s+|\n+/).filter((s) => s.trim())
    for (const sentence of sentences) {
      const score = words(sentence).filter((w) => q.has(w)).length
      if (score > 0 && (!best || score > best.score))
        best = { score, doc, sentence: sentence.trim() }
    }
  }

  if (best) return { text: best.sentence, source: best.doc.name }

  return {
    text: `I searched ${readable.length} document${
      readable.length === 1 ? '' : 's'
    } but couldn't find anything related to that. Try rephrasing with keywords from the document.`,
  }
}
