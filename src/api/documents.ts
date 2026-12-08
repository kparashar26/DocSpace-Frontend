import { http, tokenStore, USE_DEMO } from './http'
import type { ApiDocument, UploadResponse } from './types'
import type { DocFile, DocItem } from '../store/context'
import { SEED_DOCS } from '../lib/seed'
import { deleteFile, getFile, putFile } from '../lib/db'
import { uid } from '../lib/format'

/**
 * Everything the UI needs from the backend for documents.
 * AppProvider only talks to this interface, so switching demo -> real
 * is just VITE_USE_DEMO_API=false in .env.
 */
export interface DocumentsApi {
  list(): Promise<DocItem[]>
  upload(file: File): Promise<DocItem>
  remove(ids: string[]): Promise<void>
  getFile(doc: DocItem): Promise<DocFile>
}

const extOf = (name: string) => (name.split('.').pop() ?? 'file').toUpperCase()
const stripExt = (n: string) => n.replace(/\.[^.]+$/, '')

// =====================================================================
// REAL BACKEND
// =====================================================================
const fromApi = (d: ApiDocument): DocItem => ({
  id: d.id,
  name: d.filename,
  type: extOf(d.filename),
  size: d.file_size_bytes ?? 0,
  uploadedAt: new Date(d.created_at).getTime(),
})

const realDocuments: DocumentsApi = {
  // BACKEND TODO: GET /documents  ->  ApiDocument[]  (current user's documents)
  async list() {
    const { data } = await http.get<ApiDocument[]>('/documents')
    return data.map(fromApi)
  },

  // EXISTS: POST /documents/upload (multipart, field "file")
  async upload(file) {
    const form = new FormData()
    form.append('file', file)
    // Backend processes the file before replying, so allow a long timeout.
    const { data } = await http.post<UploadResponse>('/documents/upload', form, {
      timeout: 120_000,
    })
    return fromApi(data.document)
  },

  // BACKEND TODO: DELETE /documents/{id}
  async remove(ids) {
    await Promise.all(ids.map((id) => http.delete(`/documents/${id}`)))
  },

  // BACKEND TODO: GET /documents/{id}/download  ->  file bytes
  async getFile(doc) {
    const { data } = await http.get<Blob>(`/documents/${doc.id}/download`, {
      responseType: 'blob',
    })
    return { blob: data, filename: doc.name }
  },
}

// =====================================================================
// DEMO (no backend): metadata in localStorage, file bytes in IndexedDB.
// Data is stored per user, so every demo account has its own documents.
// =====================================================================
const MAX_TEXT_CHARS = 200_000
const delay = (ms = 350) => new Promise((r) => setTimeout(r, ms))

// Fallback if IndexedDB is unavailable (e.g. some private modes).
const memoryFiles = new Map<string, Blob>()

const storageKey = () =>
  `docspace.demo.${tokenStore.get()?.replace('demo-token-', '') ?? 'anon'}.documents`

function readDocs(): DocItem[] {
  try {
    const raw = localStorage.getItem(storageKey())
    if (raw) return JSON.parse(raw) as DocItem[]
  } catch {
    /* fall through to the seed data */
  }
  return SEED_DOCS
}

function writeDocs(docs: DocItem[]) {
  try {
    localStorage.setItem(storageKey(), JSON.stringify(docs))
  } catch {
    /* storage full: keep working for this session only */
  }
}

const demoDocuments: DocumentsApi = {
  async list() {
    await delay()
    return readDocs()
  },

  async upload(file) {
    await delay(500)
    const id = uid()
    const stored = await putFile(id, file)
    if (!stored) memoryFiles.set(id, file)

    const ext = extOf(file.name)
    const doc: DocItem = {
      id,
      name: file.name,
      type: ext,
      size: file.size,
      uploadedAt: Date.now(),
      content: ext === 'TXT' ? (await file.text()).slice(0, MAX_TEXT_CHARS) : undefined,
    }
    writeDocs([doc, ...readDocs()])
    return doc
  },

  async remove(ids) {
    await delay(250)
    const all = readDocs()
    await Promise.all(
      all
        .filter((d) => ids.includes(d.id))
        .map((d) => {
          memoryFiles.delete(d.id)
          return d.sample ? undefined : deleteFile(d.id)
        }),
    )
    writeDocs(all.filter((d) => !ids.includes(d.id)))
  },

  async getFile(doc) {
    if (!doc.sample) {
      const blob = memoryFiles.get(doc.id) ?? (await getFile(doc.id))
      if (blob) return { blob, filename: doc.name, text: doc.content }
    }
    if (doc.content) {
      return {
        blob: new Blob([doc.content], { type: 'text/plain' }),
        filename: doc.sample ? stripExt(doc.name) + '.txt' : doc.name,
        text: doc.content,
      }
    }
    return {
      blob: null,
      filename: stripExt(doc.name) + '.txt',
      text: `"${doc.name}" is no longer stored in this browser.`,
    }
  },
}

export const documentsApi: DocumentsApi = USE_DEMO ? demoDocuments : realDocuments