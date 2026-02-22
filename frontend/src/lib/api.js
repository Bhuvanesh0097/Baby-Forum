const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';

/**
 * Generic API caller with auth support.
 */
async function apiFetch(endpoint, options = {}, token = null) {
    const headers = {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
    };

    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    const res = await fetch(`${API_BASE}${endpoint}`, {
        ...options,
        headers,
    });

    if (res.status === 204) return null;

    const data = await res.json();

    if (!res.ok) {
        throw new Error(data.detail || 'API request failed');
    }

    return data;
}

// ── Posts ──────────────────────────────────────────────
export const postsApi = {
    list: (sort = 'new', page = 1, token = null) =>
        apiFetch(`/api/posts?sort=${sort}&page=${page}`, {}, token),

    get: (id, token = null) =>
        apiFetch(`/api/posts/${id}`, {}, token),

    create: (data, token) =>
        apiFetch('/api/posts', { method: 'POST', body: JSON.stringify(data) }, token),

    delete: (id, token) =>
        apiFetch(`/api/posts/${id}`, { method: 'DELETE' }, token),
};

// ── Comments ──────────────────────────────────────────
export const commentsApi = {
    list: (postId, token = null) =>
        apiFetch(`/api/posts/${postId}/comments`, {}, token),

    create: (postId, data, token) =>
        apiFetch(`/api/posts/${postId}/comments`, {
            method: 'POST',
            body: JSON.stringify(data),
        }, token),

    delete: (id, token) =>
        apiFetch(`/api/comments/${id}`, { method: 'DELETE' }, token),
};

// ── Votes ─────────────────────────────────────────────
export const votesApi = {
    cast: (data, token) =>
        apiFetch('/api/votes', { method: 'POST', body: JSON.stringify(data) }, token),
};

// ── Profiles ──────────────────────────────────────────
export const profilesApi = {
    get: (id) => apiFetch(`/api/profiles/${id}`),

    updateMe: (data, token) =>
        apiFetch('/api/profiles/me', {
            method: 'PUT',
            body: JSON.stringify(data),
        }, token),
};
