const RAW_API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';
export const API_BASE_URL = RAW_API_URL.replace(/\/+$/, '');

async function requestJson(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
  const isFormData = options.body instanceof FormData;

  const headers = {
    Accept: 'application/json',
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers || {}),
  };

  let response;
  try {
    response = await fetch(url, {
      ...options,
      headers,
    });
  } catch (networkError) {
    throw new Error(
      `Gagal terhubung ke server (${API_BASE_URL}). Pastikan backend Laravel berjalan di port 8000 dan CORS sudah diizinkan. Detail: ${networkError.message}`
    );
  }

  let payload = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    payload = await response.json();
  } else {
    const rawText = await response.text();
    payload = { success: response.ok, message: rawText || response.statusText, data: null };
  }

  if (!response.ok || payload?.success === false) {
    const validationErrors = payload?.data?.errors
      ? Object.values(payload.data.errors).flat().join(' ')
      : '';
    const message =
      validationErrors ||
      payload?.message ||
      `Permintaan gagal dengan status HTTP ${response.status}.`;
    throw new Error(message);
  }

  return payload;
}

export const api = {
  testConnection: () => requestJson('/test'),

  // Menu
  getMenus: () => requestJson('/menus'),
  createMenu: (formDataOrPayload) =>
    requestJson('/menus', {
      method: 'POST',
      body: formDataOrPayload instanceof FormData ? formDataOrPayload : JSON.stringify(formDataOrPayload),
    }),
  updateMenu: (menuId, formDataOrPayload) => {
    if (formDataOrPayload instanceof FormData) {
      if (!formDataOrPayload.has('_method')) {
        formDataOrPayload.append('_method', 'PUT');
      }
      return requestJson(`/menus/${menuId}`, {
        method: 'POST',
        body: formDataOrPayload,
      });
    }
    return requestJson(`/menus/${menuId}`, {
      method: 'PUT',
      body: JSON.stringify(formDataOrPayload),
    });
  },
  deleteMenu: (menuId) => requestJson(`/menus/${menuId}`, { method: 'DELETE' }),

  // Pesanan & POS
  getOrders: () => requestJson('/orders'),
  createOrder: (orderPayload) =>
    requestJson('/orders', {
      method: 'POST',
      body: JSON.stringify(orderPayload),
    }),
  createPosOrder: (posPayload) =>
    requestJson('/pos/orders', {
      method: 'POST',
      body: JSON.stringify(posPayload),
    }),
  updateOrderStatus: (orderId, status) =>
    requestJson(`/orders/${orderId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  // Dashboard, Bahan Baku, HPP, Keuangan, Laporan & Ulasan
  getDashboardSummary: () => requestJson('/dashboard/summary'),
  getRawMaterials: () => requestJson('/raw-materials'),
  createRawMaterial: (payload) =>
    requestJson('/raw-materials', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateRawMaterial: (id, payload) =>
    requestJson(`/raw-materials/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteRawMaterial: (id) =>
    requestJson(`/raw-materials/${id}`, {
      method: 'DELETE',
    }),
  getHppSummary: () => requestJson('/hpp/summary'),
  getFinances: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return requestJson(`/finances${qs ? `?${qs}` : ''}`);
  },
  createExpense: (payload) =>
    requestJson('/finances/expenses', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getReports: (period = 'all') => requestJson(`/reports?period=${encodeURIComponent(period)}`),
  getReviews: () => requestJson('/reviews'),
  createReview: (payload) =>
    requestJson('/reviews', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteReview: (id) =>
    requestJson(`/reviews/${id}`, {
      method: 'DELETE',
    }),
};

export default api;
