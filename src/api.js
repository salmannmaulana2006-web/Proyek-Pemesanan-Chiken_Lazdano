const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://10.159.222.175:8000"
).replace(/\/+$/, "");

export function getToken() {
  return localStorage.getItem("lazdano_token");
}

function authHeaders(extra = {}) {
  const token = getToken();
  return {
    Accept: "application/json",
    ...extra,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function readResponse(response, fallback) {
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || fallback);
  return result;
}

export async function login(email, password) {
  const response = await fetch(`${API_BASE_URL}/api/login`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ email, password }),
  });
  const result = await readResponse(response, "Login gagal");
  localStorage.setItem("lazdano_token", result.token);
  return result.user;
}

export async function register(data) {
  const response = await fetch(`${API_BASE_URL}/api/register`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(data),
  });
  const result = await readResponse(response, "Registrasi gagal");
  localStorage.setItem("lazdano_token", result.token);
  return result.user;
}

export async function getCurrentUser() {
  const response = await fetch(`${API_BASE_URL}/api/me`, {
    headers: authHeaders(),
  });
  const result = await readResponse(response, "Sesi login tidak berlaku");
  return result.data || result.user;
}

export async function logout() {
  try {
    if (getToken()) {
      await fetch(`${API_BASE_URL}/api/logout`, {
        method: "POST",
        headers: authHeaders(),
      });
    }
  } finally {
    localStorage.removeItem("lazdano_token");
  }
}

export async function getMenus() {
  const response = await fetch(`${API_BASE_URL}/api/menus`);
  const result = await readResponse(response, "Gagal mengambil data menu");
  return result.data;
}

function createMenuFormData(menu, photo) {
  const formData = new FormData();
  Object.entries(menu).forEach(([key, value]) => {
    if (value !== null && value !== undefined) {
      formData.append(key, key === "is_active" ? (value ? "1" : "0") : String(value));
    }
  });
  if (photo) formData.append("photo", photo);
  return formData;
}

export async function createMenu(menu, photo = null) {
  const response = await fetch(`${API_BASE_URL}/api/menus`, {
    method: "POST",
    headers: authHeaders(),
    body: createMenuFormData(menu, photo),
  });
  const result = await readResponse(response, "Gagal menambahkan menu");
  return result.data;
}

export async function updateMenu(id, menu, photo = null) {
  const formData = createMenuFormData(menu, photo);
  formData.append("_method", "PUT");
  const response = await fetch(`${API_BASE_URL}/api/menus/${id}`, {
    method: "POST",
    headers: authHeaders(),
    body: formData,
  });
  const result = await readResponse(response, "Gagal memperbarui menu");
  return result.data;
}

export async function deleteMenu(id) {
  const response = await fetch(`${API_BASE_URL}/api/menus/${id}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
  return await readResponse(response, "Gagal menghapus menu");
}

export async function getOrders() {
  const response = await fetch(`${API_BASE_URL}/api/orders`, {
    headers: authHeaders(),
  });
  const result = await readResponse(response, "Gagal mengambil pesanan");
  return result.data;
}

export async function createOrder(order) {
  const response = await fetch(`${API_BASE_URL}/api/orders`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(order),
  });
  const result = await readResponse(response, "Gagal membuat pesanan");
  return result.data;
}

export async function updateOrderStatus(id, status) {
  const response = await fetch(`${API_BASE_URL}/api/orders/${id}/status`, {
    method: "PATCH",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ status }),
  });
  const result = await readResponse(response, "Gagal mengubah status pesanan");
  return result.data;
}


// Upload bukti pembayaran QRIS
export async function uploadPaymentProof(orderId, orderNumber, customerPhone, proof) {
  const formData = new FormData();
  formData.append("order_number", orderNumber);
  formData.append("customer_phone", customerPhone);
  formData.append("proof", proof);

  const response = await fetch(`${API_BASE_URL}/api/orders/${orderId}/payment-proof`, {
    method: "POST",
    headers: authHeaders(),
    body: formData,
  });

  return await readResponse(response, "Gagal mengirim bukti pembayaran");
}

// Mengambil bukti pembayaran privat dengan autentikasi admin.
export async function getPaymentProofBlob(orderId) {
  const response = await fetch(`${API_BASE_URL}/api/orders/${orderId}/payment-proof`, {
    method: "GET",
    headers: authHeaders(),
    cache: "no-store",
  });

  if (!response.ok) {
    let message = "Gagal mengambil bukti pembayaran.";
    try {
      const data = await response.json();
      if (data?.message) message = data.message;
    } catch (_) {}
    throw new Error(message);
  }

  return await response.blob();
}
// Konfirmasi pembayaran oleh admin
export async function updatePaymentStatus(id, payment_status) {
  const response = await fetch(`${API_BASE_URL}/api/orders/${id}/payment-status`, {
    method: "PATCH",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ payment_status }),
  });

  const result = await readResponse(response, "Gagal memperbarui pembayaran");
  return result.data;
}


// Simpan transaksi kasir POS
export async function createPos(transaction) {
  const response = await fetch(`${API_BASE_URL}/api/pos`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(transaction),
  });
  const result = await readResponse(response, "Gagal menyimpan transaksi POS");
  return result.data;
}

// INVENTARIS DAN HPP

export async function getStockMovements() {
  const response = await fetch(`${API_BASE_URL}/api/inventory/movements`, {
    headers: authHeaders(),
  });
  const result = await readResponse(response, "Gagal mengambil riwayat stok");
  return result.data ?? result;
}
export async function getInventorySummary() {
  const response = await fetch(`${API_BASE_URL}/api/inventory/summary`, {
    headers: authHeaders(),
  });
  const result = await readResponse(response, "Gagal mengambil inventaris");
  return result.data;
}

export async function createIngredient(data) {
  const response = await fetch(`${API_BASE_URL}/api/ingredients`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(data),
  });
  const result = await readResponse(response, "Gagal menambahkan bahan baku");
  return result.data;
}

export async function adjustIngredientStock(id, direction, quantity, notes) {
  const response = await fetch(`${API_BASE_URL}/api/ingredients/${id}/adjust-stock`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ direction, quantity, notes }),
  });
  const result = await readResponse(response, "Gagal mengubah stok");
  return result.data;
}

export async function getMenuRecipe(menuId) {
  const response = await fetch(`${API_BASE_URL}/api/menus/${menuId}/recipe`, {
    headers: authHeaders(),
  });
  const result = await readResponse(response, "Gagal mengambil resep");
  return result.data;
}

export async function saveMenuRecipe(menuId, items) {
  const response = await fetch(`${API_BASE_URL}/api/menus/${menuId}/recipe`, {
    method: "PUT",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ items }),
  });
  const result = await readResponse(response, "Gagal menyimpan resep");
  return result.data;
}
// PENGELOLAAN PENGELUARAN OPERASIONAL

export async function getExpenses(filters = {}) {
  const params = new URLSearchParams()
  if (filters.date_from) params.set('date_from', filters.date_from)
  if (filters.date_to) params.set('date_to', filters.date_to)
  if (filters.category) params.set('category', filters.category)

  const query = params.toString()
  const response = await fetch(
    `${API_BASE_URL}/api/expenses${query ? `?${query}` : ''}`,
    { headers: authHeaders() }
  )
  return await readResponse(response, "Gagal mengambil pengeluaran")
}

export async function createExpense(data) {
  const response = await fetch(`${API_BASE_URL}/api/expenses`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(data),
  })
  return await readResponse(response, "Gagal mencatat pengeluaran")
}

export async function updateExpense(id, data) {
  const response = await fetch(`${API_BASE_URL}/api/expenses/${id}`, {
    method: "PUT",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(data),
  })
  return await readResponse(response, "Gagal memperbarui pengeluaran")
}

export async function deleteExpense(id) {
  const response = await fetch(`${API_BASE_URL}/api/expenses/${id}`, {
    method: "DELETE",
    headers: authHeaders(),
  })
  return await readResponse(response, "Gagal menghapus pengeluaran")
}
// LAPORAN KEUANGAN
export async function getFinancialReport(filters = {}) {
  const params = new URLSearchParams()
  if (filters.date_from) params.set('date_from', filters.date_from)
  if (filters.date_to) params.set('date_to', filters.date_to)

  const query = params.toString()
  const response = await fetch(
    `${API_BASE_URL}/api/financial-report${query ? `?${query}` : ''}`,
    { headers: authHeaders() }
  )
  const result = await readResponse(response, "Gagal mengambil laporan keuangan")
  return result.data
}
// CEK PESANAN PELANGGAN
export async function lookupCustomerOrder(order_number, customer_phone) {
  const response = await fetch(`${API_BASE_URL}/api/orders/lookup`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ order_number, customer_phone }),
  });
  const result = await readResponse(response, "Gagal mencari pesanan");
  return result.data;
}

// KIRIM RATING PELANGGAN
export async function submitRating(data) {
  const response = await fetch(`${API_BASE_URL}/api/ratings`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(data),
  });
  return await readResponse(response, "Gagal mengirim rating");
}
// DAFTAR RATING PELANGGAN (ADMIN)
export async function getRatings() {
  const response = await fetch(`${API_BASE_URL}/api/ratings`, {
    headers: authHeaders(),
  });
  return await readResponse(response, "Gagal mengambil rating pelanggan");
}

// MANAJEMEN PENGGUNA ADMIN
export async function getUsers(page = 1) {
  const response = await fetch(`${API_BASE_URL}/api/users?page=${page}`, {
    headers: authHeaders(),
  });
  return await readResponse(response, "Gagal mengambil daftar pengguna");
}

export async function updateUser(id, data) {
  const response = await fetch(`${API_BASE_URL}/api/users/${id}`, {
    method: "PUT",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(data),
  });
  return await readResponse(response, "Gagal memperbarui pengguna");
}
// DAFTAR KURIR AKTIF
export async function getCouriers() {
  const response = await fetch(`${API_BASE_URL}/api/couriers`, {
    headers: authHeaders(),
  });
  const result = await readResponse(response, "Gagal mengambil daftar kurir");
  return result.data;
}

export async function assignCourier(orderId, courierId) {
  const response = await fetch(`${API_BASE_URL}/api/orders/${orderId}/courier`, {
    method: "PATCH",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ courier_id: courierId }),
  });
  const result = await readResponse(response, "Gagal mengatur kurir pesanan");
  return result.data;
}
export async function getMyCourierOrders() {
  const response = await fetch(`${API_BASE_URL}/api/courier/orders`, {
    headers: authHeaders(),
  });
  const result = await readResponse(response, "Gagal mengambil pesanan kurir");
  return result.data;
}

export async function updateCourierOrderStatus(orderId, status) {
  const response = await fetch(`${API_BASE_URL}/api/courier/orders/${orderId}/status`, {
    method: "PATCH",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ status }),
  });
  return await readResponse(response, "Gagal memperbarui status pengiriman");
}
export async function createCourier(data) {
  const response = await fetch(`${API_BASE_URL}/api/couriers`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(data),
  });
  return await readResponse(response, "Gagal membuat akun kurir");
}
export async function getAdminDashboard() {
  const response = await fetch(`${API_BASE_URL}/api/admin/dashboard`, {
    headers: authHeaders(),
  });
  const result = await readResponse(response, "Gagal mengambil dashboard admin");
  return result.data;
}

export async function getNotifications() {
  const response = await fetch(`${API_BASE_URL}/api/notifications`, {
    headers: authHeaders(),
  });
  return readResponse(response, "Gagal mengambil notifikasi");
}

export async function markNotificationRead(id) {
  const response = await fetch(`${API_BASE_URL}/api/notifications/${id}/read`, {
    method: "PATCH",
    headers: authHeaders(),
  });
  return readResponse(response, "Gagal memperbarui notifikasi");
}

export async function markAllNotificationsRead() {
  const response = await fetch(`${API_BASE_URL}/api/notifications/read-all`, {
    method: "PATCH",
    headers: authHeaders(),
  });
  return readResponse(response, "Gagal menandai notifikasi");
}

// AUDIT LOG ADMIN
export async function getAuditLogs(filters = {}) {
  const params = new URLSearchParams()
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== '' && value !== null && value !== undefined) {
      params.set(key, String(value))
    }
  })

  const response = await fetch(
    `${API_BASE_URL}/api/audit-logs?${params.toString()}`,
    { headers: authHeaders() }
  )
  const result = await readResponse(response, "Gagal mengambil log aktivitas")
  return result.data
}