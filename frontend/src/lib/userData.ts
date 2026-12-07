import { useCallback, useEffect, useRef, useState } from 'react'
import { getRememberPreference, supabase } from './supabase'

export const USER_DATA_CATEGORIES = [
  'bookmarks',
  'learning-progress',
  'az900-progress',
  'aws-troubleshooting',
  'azure-scenarios',
  'practice-results',
  'learning-goals',
] as const

export type UserDataCategory = typeof USER_DATA_CATEGORIES[number]

export const USER_DATA_CHANGE_EVENT = 'fieldnotes:user-data-change'
export const USER_DATA_ERROR_EVENT = 'fieldnotes:user-data-error'

const CACHE_PREFIX = 'fieldnotes.user-data.v1'

const LEGACY_KEYS: Record<UserDataCategory, string | null> = {
  bookmarks: 'fieldnotes.question-bookmarks.v1',
  'learning-progress': 'fieldnotes.learning-progress.v1',
  'az900-progress': 'fieldnotes.az900.progress.v1',
  'aws-troubleshooting': 'fieldnotes.aws.troubleshooting.v1',
  'azure-scenarios': 'fieldnotes.azure.scenarios.v1',
  'practice-results': null,
  'learning-goals': null,
}

let ownerId: string | null = null
const cache = new Map<UserDataCategory, unknown>()
const writeVersions = new Map<UserDataCategory, number>()
const writeQueues = new Map<UserDataCategory, Promise<void>>()
const hydrations = new Map<string, Promise<void>>()
const hydratedOwners = new Set<string>()

function cacheKey(userId: string, category: UserDataCategory): string {
  return `${CACHE_PREFIX}.${userId}.${category}`
}

function readLocalJson(key: string): unknown | null {
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

/** Cache follows the session: persistent for "remember me", tab-scoped otherwise. */
function cacheStorage(): Storage | null {
  try {
    return getRememberPreference() ? window.localStorage : window.sessionStorage
  } catch {
    return null
  }
}

function readLocal(userId: string, category: UserDataCategory): unknown | null {
  try {
    const raw = cacheStorage()?.getItem(cacheKey(userId, category))
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function writeLocal(userId: string, category: UserDataCategory, value: unknown): void {
  try {
    cacheStorage()?.setItem(cacheKey(userId, category), JSON.stringify(value))
  } catch {
    /* The Supabase copy remains the source of truth when local storage is blocked. */
  }
}

function dispatchChange(category: UserDataCategory | null): void {
  window.dispatchEvent(new CustomEvent(USER_DATA_CHANGE_EVENT, { detail: { category } }))
}

function dispatchError(message: string): void {
  window.dispatchEvent(new CustomEvent(USER_DATA_ERROR_EVENT, { detail: { message } }))
}

export function setUserDataOwner(userId: string | null): void {
  if (ownerId === userId) return
  const previousOwner = ownerId
  ownerId = userId
  cache.clear()
  if (userId) {
    for (const category of USER_DATA_CATEGORIES) {
      const stored = readLocal(userId, category)
      if (stored !== null) cache.set(category, stored)
    }
  } else if (previousOwner) {
    hydratedOwners.delete(previousOwner)
    // Sign-out clears this account's on-device cache. The authoritative copy
    // stays in Supabase and is fetched again on the next sign-in.
    try {
      for (const category of USER_DATA_CATEGORIES) {
        window.localStorage.removeItem(cacheKey(previousOwner, category))
        window.sessionStorage.removeItem(cacheKey(previousOwner, category))
      }
    } catch {
      /* Nothing else to clear when storage is blocked. */
    }
  }
  dispatchChange(null)
}

export function hasUserDataOwner(): boolean {
  return ownerId !== null
}

/** True once the signed-in user's data has been fetched (or confirmed absent). */
export function isUserDataHydrated(): boolean {
  return ownerId !== null && hydratedOwners.has(ownerId)
}

export function readUserData<T>(category: UserDataCategory, fallback: T, parse?: (value: unknown) => T): T {
  if (!ownerId) return fallback
  const raw = cache.has(category) ? cache.get(category) : readLocal(ownerId, category)
  if (raw === null || raw === undefined) return fallback
  if (!parse) return raw as T
  try {
    return parse(raw)
  } catch {
    return fallback
  }
}

function persistCategory(userId: string, category: UserDataCategory, value: unknown): Promise<boolean> {
  if (!supabase) return Promise.resolve(false)
  const version = (writeVersions.get(category) ?? 0) + 1
  writeVersions.set(category, version)

  // Serialize writes per category so a slow request can never overwrite a
  // newer one with stale data.
  const previous = writeQueues.get(category) ?? Promise.resolve()
  const task = previous
    .catch(() => undefined)
    .then(async (): Promise<boolean> => {
      try {
        const { error } = await supabase!
          .from('user_learning_data')
          .upsert({ user_id: userId, category, data: value }, { onConflict: 'user_id,category' })

        if (error) {
          if (version === writeVersions.get(category) && ownerId === userId) {
            dispatchError('Your latest changes could not be saved. Check your connection and try again.')
          }
          return false
        }
        return true
      } catch {
        if (version === writeVersions.get(category) && ownerId === userId) {
          dispatchError('Your latest changes could not be saved. Check your connection and try again.')
        }
        return false
      }
    })
  writeQueues.set(category, task.then(() => undefined))
  return task
}

export function writeUserData(category: UserDataCategory, value: unknown): boolean {
  // Never write before hydration: the local state may still be empty and
  // would overwrite data that already exists in Supabase.
  if (!ownerId || !hydratedOwners.has(ownerId)) return false
  const userId = ownerId
  cache.set(category, value)
  writeLocal(userId, category, value)
  dispatchChange(category)
  void persistCategory(userId, category, value)
  return true
}

async function hydrateUserDataInternal(userId: string): Promise<void> {
  if (!supabase) return
  const { data, error } = await supabase
    .from('user_learning_data')
    .select('category, data')
    .eq('user_id', userId)

  if (ownerId !== userId) return
  if (error) {
    dispatchError('Your saved learning data could not be loaded. Check your connection and try again.')
    return
  }

  const rows = new Map<UserDataCategory, unknown>()
  for (const row of (data ?? []) as { category?: unknown; data?: unknown }[]) {
    if (typeof row.category === 'string' && (USER_DATA_CATEGORIES as readonly string[]).includes(row.category)) {
      rows.set(row.category as UserDataCategory, row.data)
    }
  }

  for (const category of USER_DATA_CATEGORIES) {
    if (rows.has(category)) {
      const value = rows.get(category)
      cache.set(category, value)
      writeLocal(userId, category, value)
      continue
    }

    // First login on this browser: claim existing local data for this user
    // instead of silently losing it. Afterwards Supabase is the source of truth.
    const local = readLocal(userId, category)
    const legacyKey = LEGACY_KEYS[category]
    const legacy = legacyKey ? readLocalJson(legacyKey) : null
    const value = local ?? legacy
    if (value !== null && value !== undefined) {
      cache.set(category, value)
      writeLocal(userId, category, value)
      const isLegacyClaim = !local && legacy !== null && legacyKey
      if (isLegacyClaim) {
        // Only remove the anonymous copy after Supabase confirms the write,
        // so a network failure can never destroy the only saved copy.
        // Keep the legacy copy for the next sign-in if the write failed.
        if (await persistCategory(userId, category, value)) {
          try { window.localStorage.removeItem(legacyKey!) } catch { /* Keep it if storage is blocked. */ }
        }
      } else {
        void persistCategory(userId, category, value)
      }
    }
  }

  hydratedOwners.add(userId)
  dispatchChange(null)
}

export function hydrateUserData(userId: string): Promise<void> {
  const existing = hydrations.get(userId)
  if (existing) return existing
  const promise = hydrateUserDataInternal(userId).finally(() => hydrations.delete(userId))
  hydrations.set(userId, promise)
  return promise
}

export function useUserData<T>(
  category: UserDataCategory,
  fallback: T,
  parse?: (value: unknown) => T,
): readonly [T, (next: T | ((current: T) => T)) => boolean] {
  const fallbackRef = useRef(fallback)
  const parseRef = useRef(parse)
  fallbackRef.current = fallback
  parseRef.current = parse
  const [value, setValue] = useState<T>(() => readUserData(category, fallback, parse))

  useEffect(() => {
    const refresh = (event?: Event) => {
      const detail = (event as CustomEvent<{ category?: UserDataCategory | null }> | undefined)?.detail
      if (detail?.category && detail.category !== category) return
      setValue(readUserData(category, fallbackRef.current, parseRef.current))
    }
    window.addEventListener(USER_DATA_CHANGE_EVENT, refresh)
    refresh()
    return () => window.removeEventListener(USER_DATA_CHANGE_EVENT, refresh)
  }, [category])

  const update = useCallback((next: T | ((current: T) => T)) => {
    const current = readUserData(category, fallbackRef.current, parseRef.current)
    const resolved = typeof next === 'function' ? (next as (current: T) => T)(current) : next
    const saved = writeUserData(category, resolved)
    if (saved) setValue(resolved)
    return saved
  }, [category])

  return [value, update] as const
}
