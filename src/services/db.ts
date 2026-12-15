import type { TrackRecord } from '../types/music.ts'

const DB_NAME = 'glasswave-offline-db'
const DB_VERSION = 1
const TRACKS_STORE = 'tracks'
const ACTIVE_TRACK_KEY = 'glasswave.activeTrackId.v1'

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(TRACKS_STORE)) {
        const store = db.createObjectStore(TRACKS_STORE, { keyPath: 'id' })
        store.createIndex('dateImported', 'dateImported', { unique: false })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'))
  })
}

export async function getAllTracks(): Promise<TrackRecord[]> {
  const db = await openDatabase()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(TRACKS_STORE, 'readonly')
    const store = tx.objectStore(TRACKS_STORE)
    const req = store.getAll()
    req.onsuccess = () => {
      const items = (req.result as TrackRecord[]) ?? []
      items.sort((a, b) => a.dateImported - b.dateImported)
      resolve(items)
    }
    req.onerror = () => reject(req.error ?? new Error('Failed to load tracks from IndexedDB'))
  })
}

export async function putTracks(tracks: TrackRecord[]): Promise<void> {
  if (tracks.length === 0) return
  const db = await openDatabase()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(TRACKS_STORE, 'readwrite')
    const store = tx.objectStore(TRACKS_STORE)
    for (const track of tracks) {
      store.put(track)
    }
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error('Failed to store tracks in IndexedDB'))
  })
}

export async function updateTrackMetadata(
  id: string,
  patch: Partial<Pick<TrackRecord, 'title' | 'artist' | 'album'>>,
): Promise<TrackRecord | null> {
  const db = await openDatabase()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(TRACKS_STORE, 'readwrite')
    const store = tx.objectStore(TRACKS_STORE)
    const getReq = store.get(id)
    let updatedRecord: TrackRecord | null = null
    getReq.onsuccess = () => {
      const existing = getReq.result as TrackRecord | undefined
      if (!existing) {
        return
      }
      updatedRecord = {
        ...existing,
        ...patch,
      }
      store.put(updatedRecord)
    }
    tx.oncomplete = () => resolve(updatedRecord)
    tx.onerror = () => reject(tx.error ?? new Error('Failed to update track in IndexedDB'))
  })
}

export async function deleteTrackById(id: string): Promise<void> {
  const db = await openDatabase()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(TRACKS_STORE, 'readwrite')
    tx.objectStore(TRACKS_STORE).delete(id)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error('Failed to delete track from IndexedDB'))
  })
}

export function loadActiveTrackId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_TRACK_KEY)
  } catch {
    return null
  }
}

export function saveActiveTrackId(id: string | null): void {
  try {
    if (id) {
      localStorage.setItem(ACTIVE_TRACK_KEY, id)
    } else {
      localStorage.removeItem(ACTIVE_TRACK_KEY)
    }
  } catch {
    // Ignore storage errors
  }
}
