import type { Conversation, DocItem, Message } from '../store/context'

const t = (d: string) => new Date(d).getTime()

export const GREETING: Message = {
  role: 'assistant',
  content: 'Hello! I am your DocSpace AI assistant. Ask me anything about your documents.',
}

export const SEED_DOCS: DocItem[] = [
  {
    id: 'seed-1',
    name: 'Project Report.pdf',
    type: 'PDF',
    size: 2516582,
    uploadedAt: t('2026-11-25T09:00:00'),
    sample: true,
    content:
      'The Q4 project report summarises progress across three workstreams. The onboarding redesign is complete and launched on November 12. The search improvements are 80 percent complete and on track for December. Total budget spend is 72 percent with no overruns expected. The main risk is a delay in third-party API approvals.',
  },
  {
    id: 'seed-2',
    name: 'Meeting Notes.docx',
    type: 'DOCX',
    size: 1258291,
    uploadedAt: t('2026-11-24T09:00:00'),
    sample: true,
    content:
      'Attendees agreed to move the weekly sync to Tuesdays. Priya will own the customer feedback review. The team decided to postpone the mobile release until January. Action item: share the updated roadmap by Friday.',
  },
  {
    id: 'seed-3',
    name: 'Research Paper.pdf',
    type: 'PDF',
    size: 3670016,
    uploadedAt: t('2026-11-22T09:00:00'),
    sample: true,
    content:
      'This paper studies retrieval augmented generation for question answering over enterprise documents. Results show that chunking documents into 300 token passages improves answer accuracy by 12 percent. The authors recommend hybrid search combining keyword and vector retrieval. Limitations include sensitivity to noisy scanned documents.',
  },
]

export const SEED_CHATS: Conversation[] = [
  {
    id: 'seed-c1',
    title: 'Understanding Project Report',
    updatedAt: t('2026-11-26T10:00:00'),
    messages: [
      GREETING,
      { role: 'user', content: 'What is the main risk in the project report?' },
      {
        role: 'assistant',
        content:
          'Based on "Project Report.pdf": The main risk is a delay in third-party API approvals.',
      },
    ],
  },
  {
    id: 'seed-c2',
    title: 'Research Paper Summary',
    updatedAt: t('2026-11-25T10:00:00'),
    messages: [
      GREETING,
      { role: 'user', content: 'What do the authors recommend?' },
      {
        role: 'assistant',
        content:
          'Based on "Research Paper.pdf": The authors recommend hybrid search combining keyword and vector retrieval.',
      },
    ],
  },
  {
    id: 'seed-c3',
    title: 'Meeting Notes Analysis',
    updatedAt: t('2026-11-24T10:00:00'),
    messages: [
      GREETING,
      { role: 'user', content: 'What was decided about the mobile release?' },
      {
        role: 'assistant',
        content:
          'Based on "Meeting Notes.docx": The team decided to postpone the mobile release until January.',
      },
    ],
  },
]
