/**
 * Tiny IndexedDB wrapper for uploaded file contents.
 * localStorage only holds ~5 MB, so the files themselves live here and only
 * their metadata goes into localStorage. All calls fail soft (return undefined/false).
 */
const DB_NAME = 'docspace'
const STORE = 'files'

let dbPromise: Promise<IDBDatabase> | null = null

function open(): Promise<IDBDatabase> {
  dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
  return dbPromise
}

async function run<T>(
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await open()
  return new Promise<T>((resolve, reject) => {
    const req = fn(db.transaction(STORE, mode).objectStore(STORE))
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

export const putFile = (id: string, blob: Blob) =>
  run('readwrite', (s) => s.put(blob, id)).then(
    () => true,
    () => false,
  )

export const getFile = (id: string) =>
  run<Blob | undefined>('readonly', (s) => s.get(id)).catch(() => undefined)

export const deleteFile = (id: string) =>
  run('readwrite', (s) => s.delete(id)).then(
    () => true,
    () => false,
  )
