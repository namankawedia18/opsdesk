const DEFAULT_CACHE_TTL_MS = 30_000;

let cachedOwnerId = null;
let statsEntry = null;
const listEntries = new Map();

function ensureOwner(userId) {
  if (!userId) {
    clearDashboardCache();
    return false;
  }

  if (cachedOwnerId !== null && cachedOwnerId !== userId) {
    clearDashboardCache();
  }

  cachedOwnerId = userId;
  return true;
}

function isFresh(entry, ttlMs = DEFAULT_CACHE_TTL_MS) {
  return Boolean(entry && Date.now() - entry.timestamp < ttlMs);
}

export function buildIncidentListCacheKey({
  page,
  limit,
  sortOrder,
  status,
  priority,
  search,
}) {
  return JSON.stringify([
    page,
    limit,
    sortOrder,
    status || '',
    priority || '',
    search || '',
  ]);
}

export function getCachedStats(userId) {
  if (cachedOwnerId !== userId || !isFresh(statsEntry)) {
    return null;
  }
  return statsEntry.data;
}

export function setCachedStats(userId, data) {
  if (!ensureOwner(userId)) {
    return;
  }
  statsEntry = { data, timestamp: Date.now() };
}

export function getCachedIncidentList(userId, key) {
  if (cachedOwnerId !== userId) {
    return null;
  }
  const entry = listEntries.get(key);
  if (!isFresh(entry)) {
    return null;
  }
  return entry.data;
}

export function setCachedIncidentList(userId, key, data) {
  if (!ensureOwner(userId)) {
    return;
  }
  listEntries.set(key, { data, timestamp: Date.now() });
}

export function invalidateDashboardCache() {
  statsEntry = null;
  listEntries.clear();
}

export function clearDashboardCache() {
  cachedOwnerId = null;
  statsEntry = null;
  listEntries.clear();
}
