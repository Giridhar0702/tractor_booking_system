export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Deduplicates concurrent GET requests with the same fetchKey (e.g. React StrictMode double-mounts)
const inFlightGetRequests = new Map();
const recentGetCache = new Map();
const GET_CACHE_TTL_MS = 1500;

export function invalidateApiCache(prefix = '') {
  if (!prefix) {
    recentGetCache.clear();
    return;
  }
  for (const key of recentGetCache.keys()) {
    if (key.includes(prefix)) {
      recentGetCache.delete(key);
    }
  }
}

async function performFetch(path, method, body, customHeaders, restOptions) {
  const headers = { ...customHeaders };
  // Only attach Content-Type when sending a JSON body so GET requests stay CORS-simple (no extra OPTIONS preflight)
  if (body !== undefined && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      ...restOptions
    });
  } catch {
    const networkErr = new Error('Cannot connect to backend server. Make sure the backend is running on port 5000.');
    networkErr.code = 'network-error';
    throw networkErr;
  }

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await response.json();
  }

  if (!response.ok) {
    const err = new Error(data?.error || `Request failed with status ${response.status}`);
    err.status = response.status;
    err.data = data;
    throw err;
  }

  return data;
}

async function apiRequest(path, options = {}) {
  const { body, headers, skipCache = false, method: rawMethod = 'GET', ...rest } = options;
  const method = rawMethod.toUpperCase();
  const fetchKey = `${method}:${path}`;

  if (method === 'GET') {
    if (!skipCache) {
      const cached = recentGetCache.get(fetchKey);
      if (cached && Date.now() - cached.timestamp < GET_CACHE_TTL_MS) {
        return cached.data;
      }
      if (inFlightGetRequests.has(fetchKey)) {
        return inFlightGetRequests.get(fetchKey);
      }
    }

    const requestPromise = performFetch(path, method, body, headers, rest)
      .then((data) => {
        recentGetCache.set(fetchKey, { data, timestamp: Date.now() });
        return data;
      })
      .finally(() => {
        inFlightGetRequests.delete(fetchKey);
      });

    inFlightGetRequests.set(fetchKey, requestPromise);
    return requestPromise;
  }

  // Mutating request (POST, PATCH, PUT, DELETE) — execute and invalidate cached GET queries
  const result = await performFetch(path, method, body, headers, rest);
  invalidateApiCache();
  return result;
}

export function formatTractor(t) {
  const bookedDates = Array.isArray(t.bookings)
    ? t.bookings.map(b => b.date).filter(Boolean)
    : Array.isArray(t.bookedDates)
      ? t.bookedDates
      : [];

  return {
    ...t,
    id: t.id,
    name: t.brand || t.name || 'Unnamed Tractor',
    brand: t.brand || t.name || 'Unnamed Tractor',
    pricePerHour: Number(t.pricePerHour || 0),
    hp: Number(t.hp || 0),
    ownerId: t.ownerId || t.owner?.id || '',
    ownerName: t.owner?.name || t.ownerName || 'Unknown Owner',
    ownerPhone: t.owner?.phone || t.ownerPhone || '',
    ownerEmail: t.owner?.email || t.ownerEmail || '',
    location: t.location || 'Local Farm',
    category: t.category || 'General',
    description: t.description || '',
    available: t.available !== false,
    bookedDates,
    bookingCount: t._count?.bookings ?? bookedDates.length,
    createdAt: t.createdAt || ''
  };
}

export function formatBooking(b) {
  const rawStatus = (b.status || 'PENDING').toLowerCase();
  const normalizedStatus = rawStatus === 'accepted' ? 'approved' : rawStatus;

  return {
    ...b,
    id: b.id,
    status: normalizedStatus,
    bookingDate: b.date || b.bookingDate || '',
    duration: Number(b.duration || 0),
    totalAmount: Number(b.totalAmount || 0),
    pricePerHour: Number(b.tractor?.pricePerHour || b.pricePerHour || 0),
    tractorHp: Number(b.tractor?.hp || b.tractorHp || 0),
    tractorCategory: b.tractor?.category || b.tractorCategory || 'General',
    notes: b.notes || '',
    tractorId: b.tractorId || b.tractor?.id || '',
    tractorName: b.tractor?.brand || b.tractorName || 'Tractor',
    location: b.tractor?.location || b.location || 'Local Farm',
    ownerId: b.tractor?.ownerId || b.tractor?.owner?.id || b.ownerId || '',
    ownerName: b.tractor?.owner?.name || b.ownerName || 'Owner',
    ownerEmail: b.tractor?.owner?.email || b.ownerEmail || '',
    ownerPhone: b.tractor?.owner?.phone || b.ownerPhone || '',
    farmerId: b.renterId || b.renter?.id || b.farmerId || '',
    farmerName: b.renter?.name || b.farmerName || 'Farmer',
    farmerEmail: b.renter?.email || '',
    farmerPhone: b.renter?.phone || '',
    farmerLocation: [b.renter?.city, b.renter?.state].filter(Boolean).join(', ') || b.renter?.address || '',
    createdAt: b.createdAt || ''
  };
}

function buildQueryString(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      query.set(k, String(v));
    }
  });
  const qs = query.toString();
  return qs ? `?${qs}` : '';
}

export const authApi = {
  login: (email, password) =>
    apiRequest('/auth/login', { method: 'POST', body: { email, password } }),
  register: (payload) =>
    apiRequest('/auth/register', { method: 'POST', body: payload })
};

export const usersApi = {
  getById: (id, options = {}) =>
    apiRequest(`/users/${encodeURIComponent(id)}`, options),
  updateProfile: (id, updates) =>
    apiRequest(`/users/${encodeURIComponent(id)}`, { method: 'PATCH', body: updates }),
  changePassword: (id, currentPassword, newPassword) =>
    apiRequest(`/users/${encodeURIComponent(id)}/password`, {
      method: 'PATCH',
      body: { currentPassword, newPassword }
    }),
  deleteAccount: (id) =>
    apiRequest(`/users/${encodeURIComponent(id)}`, { method: 'DELETE' })
};

export const tractorsApi = {
  list: async (params = {}, options = {}) => {
    const list = await apiRequest(`/tractors${buildQueryString(params)}`, options);
    return Array.isArray(list) ? list.map(formatTractor) : [];
  },
  getById: async (id, options = {}) => {
    const item = await apiRequest(`/tractors/${encodeURIComponent(id)}`, options);
    return formatTractor(item);
  },
  create: async (payload) => {
    const created = await apiRequest('/tractors', { method: 'POST', body: payload });
    return formatTractor(created);
  },
  update: async (id, payload) => {
    const updated = await apiRequest(`/tractors/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: payload
    });
    return formatTractor(updated);
  },
  remove: (id) =>
    apiRequest(`/tractors/${encodeURIComponent(id)}`, { method: 'DELETE' })
};

export const bookingsApi = {
  list: async (params = {}, options = {}) => {
    const list = await apiRequest(`/bookings${buildQueryString(params)}`, options);
    return Array.isArray(list) ? list.map(formatBooking) : [];
  },
  create: async (payload) => {
    const created = await apiRequest('/bookings', { method: 'POST', body: payload });
    return formatBooking(created);
  },
  updateStatus: async (id, status) => {
    const updated = await apiRequest(`/bookings/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: { status }
    });
    return formatBooking(updated);
  }
};
