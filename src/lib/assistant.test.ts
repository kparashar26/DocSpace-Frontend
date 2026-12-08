import { describe, expect, it } from 'vitest'
import { answerFromDocuments } from './assistant'
import type { DocItem } from '../store/context'

const doc = (over: Partial<DocItem>): DocItem => ({
  id: '1',
  name: 'Notes.txt',
  type: 'TXT',
  size: 10,
  uploadedAt: 0,
  ...over,
})

describe('answerFromDocuments', () => {
  it('asks the user to upload when there are no documents', () => {
    expect(answerFromDocuments('anything', []).text).toMatch(/haven't uploaded/i)
  })

  it('lists documents when asked', () => {
    const a = answerFromDocuments('Which documents do I have?', [
      doc({ name: 'A.txt' }),
      doc({ id: '2', name: 'B.txt' }),
    ])
    expect(a.text).toContain('A.txt')
    expect(a.text).toContain('B.txt')
  })

  it('returns the best matching sentence with its source', () => {
    const a = answerFromDocuments('What is the main risk?', [
      doc({
        name: 'Report.txt',
        content: 'Budget is fine. The main risk is a delay in approvals.',
      }),
    ])
    expect(a.text).toBe('The main risk is a delay in approvals.')
    expect(a.source).toBe('Report.txt')
  })

  it('says so when nothing matches', () => {
    const a = answerFromDocuments('zebra giraffe', [doc({ content: 'Nothing relevant here.' })])
    expect(a.source).toBeUndefined()
    expect(a.text).toMatch(/couldn't find/i)
  })

  it('explains the demo limitation when no text is readable', () => {
    expect(answerFromDocuments('hello there', [doc({ type: 'PDF', name: 'x.pdf' })]).text).toMatch(
      /\.txt/,
    )
  })
})
