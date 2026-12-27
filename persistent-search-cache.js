/* Shared browser cache for authenticated note searches. */
const persistentSearchCacheName = 'cep-search-cache-v1';
const persistentSearchCacheStore = 'datasets';
const persistentSearchCacheTtl = 24 * 60 * 60 * 1000;
export const persistentSearchInvalidationKey = 'cep-search-cache-invalidated-at';
export const persistentSearchDatasetInvalidationPrefix = 'cep-search-cache-invalidated:';
const persistentDatasetForKey = key => {
  const parts = String(key || '').split(':');
  if (parts[0] === 'xgpt') return `xgpt:${parts[3] || ''}`;
  if (parts[0] === 'clinical') return 'clinical:clinicalNotes';
  if (parts[0] === 'main') return `main:${parts[2] || ''}`;
  return '';
};
let persistentSearchDbPromise;
export const searchCacheSessionEpoch=localStorage.getItem('cep-explicit-sign-out')||'';
export const searchCacheSavedTimes=new Map();
const cacheSafeValue = value => {
  if (value == null || typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return value;
  if (value instanceof Date) return { __cepSearchDate: value.getTime() };
  if (typeof value?.toMillis === 'function') return { __cepSearchDate: value.toMillis() };
  if (Array.isArray(value)) return value.map(cacheSafeValue);
  if (typeof value === 'object') return Object.fromEntries(Object.entries(value)
    .filter(([, item]) => typeof item !== 'function' && item !== undefined)
    .map(([key, item]) => [key, cacheSafeValue(item)]));
  return String(value);
};
const reviveCachedValue = value => {
  if (!value || typeof value !== 'object') return value;
  if (!Array.isArray(value) && Number.isFinite(value.__cepSearchDate)) return new Date(value.__cepSearchDate);
  if (Array.isArray(value)) return value.map(reviveCachedValue);
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, reviveCachedValue(item)]));
};
const openPersistentSearchCache = () => {
  if (!('indexedDB' in window)) return Promise.resolve(null);
  if (persistentSearchDbPromise) return persistentSearchDbPromise;
  persistentSearchDbPromise = new Promise(resolve => {
    const request = indexedDB.open(persistentSearchCacheName, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(persistentSearchCacheStore, { keyPath: 'key' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
    request.onblocked = () => resolve(null);
  });
  return persistentSearchDbPromise;
};
export async function readPersistentSearchCache(key) {
  try {
    const db = await openPersistentSearchCache();
    if (!db) return undefined;
    const record = await new Promise(resolve => {
      const request = db.transaction(persistentSearchCacheStore, 'readonly').objectStore(persistentSearchCacheStore).get(key);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    });
    // Derive from the key so records written before the Xgpt dataset-label fix
    // are invalidated correctly without requiring users to clear site data.
    const dataset = persistentDatasetForKey(key) || record?.dataset || '';
    const invalidatedAt = Math.max(
      Number(localStorage.getItem(persistentSearchInvalidationKey) || 0),
      Number(dataset ? localStorage.getItem(`${persistentSearchDatasetInvalidationPrefix}${dataset}`) || 0 : 0)
    );
    if (!record || record.savedAt < invalidatedAt || Date.now() - record.savedAt >= persistentSearchCacheTtl) return undefined;
    if((localStorage.getItem('cep-explicit-sign-out')||'')!==searchCacheSessionEpoch)return undefined;
    searchCacheSavedTimes.set(key,record.savedAt);
    return reviveCachedValue(record.value);
  } catch { return undefined; }
}
export async function writePersistentSearchCache(key, value, savedAt = Date.now()) {
  try {
    if((localStorage.getItem('cep-explicit-sign-out')||'')!==searchCacheSessionEpoch)return;
    const db = await openPersistentSearchCache();
    if (!db || (localStorage.getItem('cep-explicit-sign-out')||'')!==searchCacheSessionEpoch) return;
    await new Promise(resolve => {
      const dataset = persistentDatasetForKey(key);
      const request = db.transaction(persistentSearchCacheStore, 'readwrite').objectStore(persistentSearchCacheStore)
        .put({ key, dataset, savedAt, value: cacheSafeValue(value) });
      request.onsuccess = request.onerror = () => resolve();
    });
  } catch {}
}
export function invalidatePersistentSearchCache(dataset = '') {
  try {
    const key = dataset ? `${persistentSearchDatasetInvalidationPrefix}${dataset}` : persistentSearchInvalidationKey;
    localStorage.setItem(key, String(Date.now()));
  } catch {}
}
export const searchInvalidationTime = key => {
  const dataset = persistentDatasetForKey(key);
  return Math.max(Number(localStorage.getItem(persistentSearchInvalidationKey) || 0),
    Number(localStorage.getItem(persistentSearchDatasetInvalidationPrefix + dataset) || 0));
};
export async function removePersistentSearchCache(key) {
  try {
    const db = await openPersistentSearchCache();
    if (!db) return;
    const transaction = db.transaction(persistentSearchCacheStore, 'readwrite');
    transaction.objectStore(persistentSearchCacheStore).delete(key);
    searchCacheSavedTimes.delete(key);
  } catch {}
}
