
import { useState, useEffect } from 'react'
import { getMenus, getOrders, createOrder, createMenu, updateMenu, deleteMenu, updateOrderStatus as updateOrderStatusApi, login as loginApi, register as registerApi, getCurrentUser, logout as logoutApi, getToken, updatePaymentStatus as updatePaymentStatusApi, uploadPaymentProof, getPaymentProofBlob, createPos, getInventorySummary, getStockMovements, createIngredient, adjustIngredientStock, getMenuRecipe, saveMenuRecipe, getExpenses, createExpense, updateExpense, deleteExpense, getFinancialReport, lookupCustomerOrder, submitRating, getRatings, getUsers, updateUser, getCouriers, createCourier, assignCourier, getMyCourierOrders, updateCourierOrderStatus, getAdminDashboard, getNotifications, markNotificationRead, markAllNotificationsRead, getAuditLogs } from './api'
import './App.css'
const initialOrders = [
  { id: '#CL-001', customer: 'Andi Saputra', total: 37000, method: 'QRIS', status: 'Menunggu' },
  { id: '#CL-002', customer: 'Siti Rahma', total: 22000, method: 'COD', status: 'Diproses' },
  { id: '#CL-003', customer: 'Budi Santoso', total: 45000, method: 'Transfer', status: 'Selesai' },
  { id: '#CL-004', customer: 'Dewi Lestari', total: 19000, method: 'QRIS', status: 'Menunggu' },
]

const formatRupiah = (number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(number)

function App() {
  const [page, setPage] = useState('dashboard')
   const [menus, setMenus] = useState([])
const [menuLoading, setMenuLoading] = useState(true)
const [menuError, setMenuError] = useState('')
  const [authUser, setAuthUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [authMode, setAuthMode] = useState('login')
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '' })
  const [authError, setAuthError] = useState('')
  const [authBusy, setAuthBusy] = useState(false)

useEffect(() => {
  getMenus()
    .then((data) => {
      setMenus(data.map(menu => ({
        ...menu,
        desc: menu.description || ''
      })))
      console.log('DATA MENU BERHASIL DIMUAT:', data)
    })
    .catch((error) => {
      console.error('GAGAL MENGAMBIL MENU:', error)
      setMenuError('Menu gagal dimuat. Pastikan server Laravel aktif.')
    })
    .finally(() => {
      setMenuLoading(false)
    })
}, [])
useEffect(() => {
  if (!authUser || authUser.role !== 'admin') return

  getOrders()
    .then((data) => {
      const formattedOrders = data.map((order) => ({
        databaseId: order.id,
        id: order.order_number,
        customer: order.customer_name,
        customerPhone: order.customer_phone || '-',
        deliveryAddress: order.delivery_address || '-',
        orderType: order.order_type || 'pickup',
        deliveryFee: order.delivery_fee || 0,
        notes: order.notes || '-',
        total: order.total,
        method: order.payment_method.toUpperCase(),
        paymentStatus: order.payment_status || 'unpaid',
        paymentProofUrl: order.payment_proof_url || null,
        courierId: order.courier_id || order.courier?.id || '',
        courierName: order.courier?.name || '',
        courierPhone: order.courier?.phone || '',
        status: ({
          pending: 'Menunggu',
          processing: 'Diproses',
          shipped: 'Dikirim',
          completed: 'Selesai',
          cancelled: 'Dibatalkan',
        })[order.status] || order.status,
      }))
      setOrders(formattedOrders)
    })
    .catch((error) => console.error('GAGAL MENGAMBIL PESANAN:', error))
}, [authUser])

useEffect(() => {
  if (!authUser || authUser.role !== 'admin') return

  getCouriers()
    .then((data) => setCouriers(Array.isArray(data) ? data : []))
    .catch((error) => console.error('GAGAL MENGAMBIL DAFTAR KURIR:', error))
}, [authUser])

useEffect(() => {
  if (!authUser || authUser.role !== 'courier') return

  setCourierLoading(true)
  setCourierError('')

  getMyCourierOrders()
    .then(data => setCourierOrders(Array.isArray(data) ? data : []))
    .catch(error => setCourierError(error.message || 'Pesanan gagal dimuat.'))
    .finally(() => setCourierLoading(false))
}, [authUser])

useEffect(() => {
  if (!authUser || authUser.role !== 'admin' || page !== 'dashboard') return

  let active = true
  setDashboardLoading(true)
  setDashboardError('')

  getAdminDashboard()
    .then(data => {
      if (active) setDashboardData(data)
    })
    .catch(error => {
      if (active) setDashboardError(error.message || 'Dashboard gagal dimuat.')
    })
    .finally(() => {
      if (active) setDashboardLoading(false)
    })

  return () => { active = false }
}, [authUser, page])
  const role = authUser?.role || 'customer'

  const [orders, setOrders] = useState([])
  const [dashboardData, setDashboardData] = useState(null)
  const [dashboardLoading, setDashboardLoading] = useState(false)
  const [dashboardError, setDashboardError] = useState('')
  const [couriers, setCouriers] = useState([])
  const [courierOrders, setCourierOrders] = useState([])
  const [courierLoading, setCourierLoading] = useState(false)
  const [courierError, setCourierError] = useState('')
  const [cart, setCart] = useState([])
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('Semua')
  const [showCart, setShowCart] = useState(false)
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [deliveryAddress, setDeliveryAddress] = useState('')
  const [orderType, setOrderType] = useState('pickup')
  const [paymentMethod, setPaymentMethod] = useState('cash')
  const [lastCreatedOrder, setLastCreatedOrder] = useState(null)
  const [paymentProofFile, setPaymentProofFile] = useState(null)
  const [paymentBusy, setPaymentBusy] = useState(false)
  const [paymentProofSent, setPaymentProofSent] = useState(false)
  const [lookupOrderNumber, setLookupOrderNumber] = useState('')
  const [lookupPhone, setLookupPhone] = useState('')
  const [lookupResult, setLookupResult] = useState(null)
  const [lookupError, setLookupError] = useState('')
  const [lookupBusy, setLookupBusy] = useState(false)
  const [ratingValue, setRatingValue] = useState(5)
  const [ratingComment, setRatingComment] = useState('')
  const [ratingBusy, setRatingBusy] = useState(false)
  const [orderNotes, setOrderNotes] = useState('')
  const [showMenuForm, setShowMenuForm] = useState(false)
const [editingMenu, setEditingMenu] = useState(null)
const [menuForm, setMenuForm] = useState({
  name: '',
  category: 'Ayam Geprek',
  price: '',
  image: '',
  description: '',
  is_active: true,
})
const [menuSaving, setMenuSaving] = useState(false)
const [menuPhoto, setMenuPhoto] = useState(null)
const [posCart, setPosCart] = useState([])
const [posPaymentMethod, setPosPaymentMethod] = useState('cash')
const [posCustomerName, setPosCustomerName] = useState('')
const [posCustomerPhone, setPosCustomerPhone] = useState('')
const [posBusy, setPosBusy] = useState(false)
const [inventory, setInventory] = useState({ ingredients: [], low_stock: [], ingredient_count: 0, low_stock_count: 0 })
const [stockMovements, setStockMovements] = useState([])
const [movementsLoading, setMovementsLoading] = useState(false)
const [inventoryLoading, setInventoryLoading] = useState(false)
const [inventoryError, setInventoryError] = useState('')
const [ingredientForm, setIngredientForm] = useState({ name: '', unit: 'gram', stock_quantity: '0', minimum_stock: '0', cost_per_unit: '0' })
const [ingredientBusy, setIngredientBusy] = useState(false)
const [stockInputs, setStockInputs] = useState({})
const [recipeMenuId, setRecipeMenuId] = useState('')
const [recipeData, setRecipeData] = useState(null)
const [recipeLoading, setRecipeLoading] = useState(false)
const [recipeRows, setRecipeRows] = useState([])
const [expenses, setExpenses] = useState([])
const [expenseSummary, setExpenseSummary] = useState({ total_amount: 0, total_records: 0 })
const [expenseLoading, setExpenseLoading] = useState(false)
const [expenseBusy, setExpenseBusy] = useState(false)
const [editingExpense, setEditingExpense] = useState(null)
const [expenseFilters, setExpenseFilters] = useState({ date_from: '', date_to: '', category: '' })
const [expenseForm, setExpenseForm] = useState({
  category: 'Bahan Baku',
  amount: '',
  expense_date: new Date().toISOString().slice(0, 10),
  description: '',
})

const todayReport = new Date().toISOString().slice(0, 10)
const monthStartReport = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10)
const [reportData, setReportData] = useState(null)
const [reportLoading, setReportLoading] = useState(false)
const [reportError, setReportError] = useState('')
const [ratingsData, setRatingsData] = useState(null)
const [ratingsLoading, setRatingsLoading] = useState(false)
const [ratingsError, setRatingsError] = useState('')
const [usersData, setUsersData] = useState(null)
const [usersLoading, setUsersLoading] = useState(false)
const [usersError, setUsersError] = useState('')
const [auditLogsData, setAuditLogsData] = useState(null)
const [auditLogsLoading, setAuditLogsLoading] = useState(false)
const [auditLogsError, setAuditLogsError] = useState('')
const [auditPage, setAuditPage] = useState(1)
const [auditFilters, setAuditFilters] = useState({
  search: '', from: '', to: '', module: '', action: ''
})
const [userSearch, setUserSearch] = useState('')
const [editingUserId, setEditingUserId] = useState(null)
const [userForm, setUserForm] = useState({ name: '', email: '', role: 'customer' })
const [userSaving, setUserSaving] = useState(false)
const [courierForm, setCourierForm] = useState({
  name: '', email: '', phone: '', password: ''
})
const [courierSaving, setCourierSaving] = useState(false)
const [notifications, setNotifications] = useState([])
const [notificationUnread, setNotificationUnread] = useState(0)
const [notificationOpen, setNotificationOpen] = useState(false)
const [notificationLoading, setNotificationLoading] = useState(false)

const refreshNotifications = async () => {
  try {
    const result = await getNotifications()
    setNotifications(result.data?.data || [])
    setNotificationUnread(Number(result.unread_count || 0))
  } catch (error) {
    console.error('GAGAL MEMUAT NOTIFIKASI:', error)
  }
}

const handleReadNotification = async (id) => {
  try {
    await markNotificationRead(id)
    await refreshNotifications()
  } catch (error) {
    alert(error.message || 'Gagal memperbarui notifikasi.')
  }
}

const handleReadAllNotifications = async () => {
  try {
    await markAllNotificationsRead()
    await refreshNotifications()
  } catch (error) {
    alert(error.message || 'Gagal menandai notifikasi.')
  }
}

useEffect(() => {
  if (!authUser || !['admin', 'courier'].includes(authUser.role)) return

  setNotificationLoading(true)
  refreshNotifications().finally(() => setNotificationLoading(false))

  const timer = setInterval(refreshNotifications, 30000)
  return () => clearInterval(timer)
}, [authUser])
const [reportFilters, setReportFilters] = useState({
  date_from: monthStartReport,
  date_to: todayReport,
})
useEffect(() => {
  if (!getToken()) {
    setAuthLoading(false)
    return
  }

  getCurrentUser()
    .then((user) => {
      setAuthUser(user)
      setPage(user.role === 'admin' ? 'dashboard' : user.role === 'courier' ? 'courier' : 'customer')
    })
    .catch(async () => {
      await logoutApi()
      setAuthUser(null)
    })
    .finally(() => setAuthLoading(false))
}, [])

  useEffect(() => {
  if (role !== 'admin' || page !== 'inventory') return
  loadInventory()
  loadStockMovements()
}, [role, page])

const loadStockMovements = async () => {
  setMovementsLoading(true)
  try {
    const data = await getStockMovements()
    setStockMovements(Array.isArray(data) ? data : [])
  } catch (error) {
    alert(error.message || 'Gagal memuat riwayat stok.')
  } finally {
    setMovementsLoading(false)
  }
}
const loadInventory = async () => {
  setInventoryLoading(true)
  setInventoryError('')
  try {
    const data = await getInventorySummary()
    setInventory(data)
  } catch (error) {
    setInventoryError(error.message || 'Gagal memuat inventaris.')
  } finally {
    setInventoryLoading(false)
  }
}

const submitIngredient = async (e) => {
  e.preventDefault()
  if (ingredientBusy) return
  setIngredientBusy(true)
  try {
    await createIngredient({
      ...ingredientForm,
      stock_quantity: Number(ingredientForm.stock_quantity),
      minimum_stock: Number(ingredientForm.minimum_stock),
      cost_per_unit: Number(ingredientForm.cost_per_unit),
    })
    setIngredientForm({ name: '', unit: 'gram', stock_quantity: '0', minimum_stock: '0', cost_per_unit: '0' })
    await loadInventory()
    await loadStockMovements()
    alert('Bahan baku berhasil ditambahkan.')
  } catch (error) {
    alert(error.message || 'Gagal menambahkan bahan.')
  } finally {
    setIngredientBusy(false)
  }
}

const submitStockAdjustment = async (ingredient, direction) => {
  const input = stockInputs[ingredient.id] || {}
  const quantity = Number(input.quantity)
  if (!quantity || quantity <= 0) {
    alert('Masukkan jumlah stok yang valid.')
    return
  }
  try {
    await adjustIngredientStock(ingredient.id, direction, quantity, input.notes || '')
    setStockInputs(old => ({ ...old, [ingredient.id]: { quantity: '', notes: '' } }))
    await loadInventory()
    await loadStockMovements()
    alert('Stok berhasil diperbarui.')
  } catch (error) {
    alert(error.message || 'Gagal memperbarui stok.')
  }
}

useEffect(() => {
  if (role === 'admin' && page === 'expenses') {
    loadExpenses()
  }
}, [role, page, expenseFilters])

const loadExpenses = async () => {
  setExpenseLoading(true)
  try {
    const result = await getExpenses(expenseFilters)
    setExpenses(Array.isArray(result.data) ? result.data : [])
    setExpenseSummary(result.summary || { total_amount: 0, total_records: 0 })
  } catch (error) {
    alert(error.message || 'Gagal memuat pengeluaran.')
  } finally {
    setExpenseLoading(false)
  }
}

const loadFinancialReport = async () => {
  setReportLoading(true)
  setReportError('')
  try {
    const result = await getFinancialReport(reportFilters)
    setReportData(result)
  } catch (error) {
    setReportError(error.message || 'Gagal memuat laporan keuangan.')
  } finally {
    setReportLoading(false)
  }
}

useEffect(() => {
  if (role === 'admin' && page === 'reports') {
    loadFinancialReport()
  }
}, [role, page, reportFilters])
useEffect(() => {
  if (role === 'admin' && page === 'ratings') {
    setRatingsLoading(true)
    setRatingsError('')
    getRatings()
      .then(data => setRatingsData(data))
      .catch(error => setRatingsError(error.message || 'Gagal memuat rating.'))
      .finally(() => setRatingsLoading(false))
  }
}, [role, page])

const loadUsers = async () => {
  setUsersLoading(true)
  setUsersError('')
  try {
    const result = await getUsers()
    setUsersData(result)
  } catch (error) {
    setUsersError(error.message || 'Gagal memuat pengguna.')
  } finally {
    setUsersLoading(false)
  }
}

useEffect(() => {
  if (role === 'admin' && page === 'users') loadUsers()
}, [role, page])

const loadAuditLogs = async () => {
  setAuditLogsLoading(true)
  setAuditLogsError('')
  try {
    const result = await getAuditLogs({ ...auditFilters, page: auditPage })
    setAuditLogsData(result)
  } catch (error) {
    setAuditLogsError(error.message || 'Gagal memuat log aktivitas.')
  } finally {
    setAuditLogsLoading(false)
  }
}

useEffect(() => {
  if (role === 'admin' && page === 'audit') loadAuditLogs()
}, [role, page, auditFilters, auditPage])

const submitCourier = async (e) => {
  e.preventDefault()
  if (courierSaving) return

  if (!courierForm.name.trim() || !courierForm.email.trim() ||
      !courierForm.phone.trim() || courierForm.password.length < 8) {
    alert('Lengkapi semua data. Password minimal 8 karakter.')
    return
  }

  setCourierSaving(true)
  try {
    await createCourier({
      name: courierForm.name.trim(),
      email: courierForm.email.trim(),
      phone: courierForm.phone.trim(),
      password: courierForm.password,
    })
    setCourierForm({ name: '', email: '', phone: '', password: '' })
    await loadUsers()
    alert('Akun kurir berhasil dibuat.')
  } catch (error) {
    alert(error.message || 'Gagal membuat akun kurir.')
  } finally {
    setCourierSaving(false)
  }
}
const startEditUser = (user) => {
  setEditingUserId(user.id)
  setUserForm({
    name: user.name || '',
    email: user.email || '',
    role: user.role || 'customer',
  })
}

const saveUser = async () => {
  if (!editingUserId) return
  setUserSaving(true)
  try {
    await updateUser(editingUserId, userForm)
    setEditingUserId(null)
    await loadUsers()
    alert('Data pengguna berhasil diperbarui.')
  } catch (error) {
    alert(error.message || 'Gagal memperbarui pengguna.')
  } finally {
    setUserSaving(false)
  }
}

const toggleUserStatus = async (user) => {
  if (user.id === authUser?.id) {
    alert('Kamu tidak dapat menonaktifkan akun sendiri.')
    return
  }
  if (!window.confirm((user.is_active ? 'Nonaktifkan' : 'Aktifkan') + ' akun ' + user.name + '?')) return
  try {
    await updateUser(user.id, { is_active: !user.is_active })
    await loadUsers()
  } catch (error) {
    alert(error.message || 'Gagal mengubah status akun.')
  }
}

const resetExpenseForm = () => {
  setEditingExpense(null)
  setExpenseForm({
    category: 'Bahan Baku',
    amount: '',
    expense_date: new Date().toISOString().slice(0, 10),
    description: '',
  })
}

const submitExpense = async (e) => {
  e.preventDefault()
  if (expenseBusy) return

  if (!expenseForm.category || !expenseForm.amount || Number(expenseForm.amount) <= 0 || !expenseForm.expense_date) {
    alert('Kategori, nominal, dan tanggal wajib diisi.')
    return
  }

  setExpenseBusy(true)
  try {
    const payload = {
      ...expenseForm,
      amount: Number(expenseForm.amount),
      description: expenseForm.description.trim() || null,
    }

    if (editingExpense) {
      await updateExpense(editingExpense.id, payload)
      alert('Pengeluaran berhasil diperbarui.')
    } else {
      await createExpense(payload)
      alert('Pengeluaran berhasil dicatat.')
    }

    resetExpenseForm()
    await loadExpenses()
  } catch (error) {
    alert(error.message || 'Gagal menyimpan pengeluaran.')
  } finally {
    setExpenseBusy(false)
  }
}

const editExpense = (expense) => {
  setEditingExpense(expense)
  setExpenseForm({
    category: expense.category,
    amount: String(expense.amount),
    expense_date: String(expense.expense_date).slice(0, 10),
    description: expense.description || '',
  })
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

const removeExpense = async (expense) => {
  if (!window.confirm('Hapus catatan pengeluaran ini? Tindakan ini tidak dapat dibatalkan.')) return

  try {
    await deleteExpense(expense.id)
    if (editingExpense?.id === expense.id) resetExpenseForm()
    await loadExpenses()
    alert('Catatan pengeluaran berhasil dihapus.')
  } catch (error) {
    alert(error.message || 'Gagal menghapus pengeluaran.')
  }
}
const loadRecipe = async (menuId) => {
  setRecipeMenuId(String(menuId))
  setRecipeData(null)
  setRecipeRows([])
  if (!menuId) return
  setRecipeLoading(true)
  try {
    const data = await getMenuRecipe(menuId)
    setRecipeData(data)
    setRecipeRows((data.items || []).map(item => ({
      ingredient_id: String(item.ingredient_id),
      quantity: String(item.quantity),
    })))
  } catch (error) {
    alert(error.message || 'Gagal mengambil resep.')
  } finally {
    setRecipeLoading(false)
  }
}

const saveRecipe = async () => {
  if (!recipeMenuId || recipeRows.length === 0) {
    alert('Pilih menu dan minimal satu bahan untuk resep.')
    return
  }
  try {
    const items = recipeRows.map(row => ({
      ingredient_id: Number(row.ingredient_id),
      quantity: Number(row.quantity),
    }))
    const data = await saveMenuRecipe(recipeMenuId, items)
    setRecipeData(data)
    alert('Resep dan HPP berhasil diperbarui.')
  } catch (error) {
    alert(error.message || 'Gagal menyimpan resep.')
  }
}

const cartCount = cart.reduce((sum, item) => sum + item.qty, 0)
  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0)
  const deliveryFee = orderType === 'delivery' ? 5000 : 0
  const checkoutTotal = cartTotal + deliveryFee

  const addToCart = (menu) => {
    if (!menu.is_active) {
      alert('Menu ini sedang tidak tersedia.')
      return
    }

    setCart((old) => {
      const found = old.find((item) => item.id === menu.id)
      if (found) {
        return old.map((item) =>
          item.id === menu.id ? { ...item, qty: item.qty + 1 } : item
        )
      }
      return [...old, { ...menu, qty: 1 }]
    })
  }

 const updateOrderStatus = async (id, status) => {
  const order = orders.find((item) => item.id === id)

  if (!order?.databaseId) {
    alert('ID pesanan tidak ditemukan. Silakan muat ulang halaman.')
    return
  }

  const statusMap = {
    Menunggu: 'pending',
    Diproses: 'processing',
    Dikirim: 'shipped',
    Selesai: 'completed',
    Dibatalkan: 'cancelled',
  }

  const apiStatus = statusMap[status]

  if (!apiStatus) {
    alert('Status pesanan tidak valid.')
    return
  }

  if (apiStatus === 'cancelled') {
    if (!['Menunggu', 'Diproses'].includes(order.status)) {
      alert('Hanya pesanan Menunggu atau Diproses yang dapat dibatalkan.')
      return
    }

    const confirmed = window.confirm(
      'Batalkan pesanan ini? Stok bahan baku yang sudah terpakai akan dikembalikan oleh sistem.'
    )

    if (!confirmed) return
  }

  try {
    await updateOrderStatusApi(order.databaseId, apiStatus)

    setOrders((old) =>
      old.map((item) =>
        item.id === id ? { ...item, status } : item
      )
    )

    alert('Status pesanan berhasil diperbarui.')
  } catch (error) {
    console.error('GAGAL MENGUBAH STATUS PESANAN:', error)
    alert(error.message || 'Gagal mengubah status pesanan.')
  }
}
 const updatePaymentStatus = async (id) => {
  const order = orders.find((item) => item.id === id)

  if (!order?.databaseId) {
    alert('ID pesanan tidak ditemukan.')
    return
  }

  if (!order.paymentProofUrl) {
    alert('Bukti pembayaran belum tersedia. Periksa bukti terlebih dahulu.')
    return
  }

  if (!window.confirm('Pastikan bukti pembayaran sudah sesuai. Konfirmasi pesanan ini sebagai LUNAS?')) {
    return
  }

  try {
    await updatePaymentStatusApi(order.databaseId, 'paid')
    setOrders((old) => old.map((item) =>
      item.id === id ? { ...item, paymentStatus: 'paid' } : item
    ))
    alert('Pembayaran berhasil dikonfirmasi LUNAS.')
  } catch (error) {
    alert(error.message || 'Gagal mengonfirmasi pembayaran.')
  }
}
  const handleAssignCourier = async (orderNumber, selectedCourierId) => {
    const order = orders.find((item) => item.id === orderNumber)

    if (!order?.databaseId) {
      alert('ID pesanan tidak ditemukan. Muat ulang halaman.')
      return
    }

    const courierId = selectedCourierId === '' ? null : Number(selectedCourierId)

    try {
      const updated = await assignCourier(order.databaseId, courierId)
      const courier = updated?.courier || null

      setOrders((old) => old.map((item) =>
        item.id === orderNumber
          ? {
              ...item,
              courierId: courier?.id || '',
              courierName: courier?.name || '',
              courierPhone: courier?.phone || '',
            }
          : item
      ))

      alert(courier ? `Kurir ${courier.name} berhasil ditugaskan.` : 'Penugasan kurir berhasil dilepas.')
    } catch (error) {
      console.error('GAGAL MENUGASKAN KURIR:', error)
      alert(error.message || 'Gagal mengatur kurir.')
    }
  }
  const posTotal = posCart.reduce((sum, item) => sum + item.price * item.qty, 0)

  const addPosItem = (menu) => {
    if (!menu.is_active) return
    setPosCart((old) => {
      const found = old.find((item) => item.id === menu.id)
      if (found) {
        return old.map((item) =>
          item.id === menu.id ? { ...item, qty: item.qty + 1 } : item
        )
      }
      return [...old, { ...menu, qty: 1 }]
    })
  }

  const changePosQty = (menuId, change) => {
    setPosCart((old) =>
      old
        .map((item) => item.id === menuId ? { ...item, qty: item.qty + change } : item)
        .filter((item) => item.qty > 0)
    )
  }

  const submitPos = async () => {
    if (posCart.length === 0 || posBusy) {
      alert('Pilih minimal satu menu untuk transaksi.')
      return
    }

    if (!window.confirm('Simpan transaksi kasir sebesar ' + formatRupiah(posTotal) + '?')) {
      return
    }

    setPosBusy(true)
    try {
      const saved = await createPos({
        customer_name: posCustomerName.trim() || 'Pelanggan POS',
        customer_phone: posCustomerPhone.trim() || null,
        payment_method: posPaymentMethod,
        notes: 'Transaksi kasir POS',
        items: posCart.map((item) => ({
          menu_id: item.id,
          quantity: item.qty,
        })),
      })

      const newOrder = {
        databaseId: saved.id,
        id: saved.order_number,
        customer: saved.customer_name,
        total: saved.total,
        method: saved.payment_method.toUpperCase(),
        paymentStatus: saved.payment_status,
        paymentProofUrl: null,
        status: 'Selesai',
      }

      setOrders((old) => [newOrder, ...old])
      setPosCart([])
      setPosCustomerName('')
      setPosCustomerPhone('')
      setPosPaymentMethod('cash')
      alert('Transaksi berhasil disimpan. Nomor: ' + saved.order_number)
    } catch (error) {
      console.error('GAGAL MENYIMPAN POS:', error)
      alert(error.message || 'Transaksi POS gagal disimpan.')
    } finally {
      setPosBusy(false)
    }
  }
 const openMenuForm = (menu = null) => {
  setEditingMenu(menu)
  setMenuPhoto(null)

  setMenuForm(menu ? {
    name: menu.name,
    category: menu.category,
    price: menu.price,
    image: menu.image || '',
    description: menu.description || '',
    is_active: menu.is_active,
  } : {
    name: '',
    category: 'Ayam Geprek',
    price: '',
    image: '',
    description: '',
    is_active: true,
  })

  setShowMenuForm(true)
}
const saveMenu = async (e) => {
  e.preventDefault()

  if (!menuForm.name.trim() || !menuForm.price) {
    alert('Nama dan harga menu wajib diisi.')
    return
  }

  try {
    setMenuSaving(true)

    const payload = {
      ...menuForm,
      price: Number(menuForm.price),
      description: menuForm.description,
    }

    if (editingMenu) {
  await updateMenu(editingMenu.id, payload, menuPhoto)
  alert('Menu berhasil diperbarui.')
} else {
  await createMenu(payload, menuPhoto)
  alert('Menu berhasil ditambahkan.')
}

    const data = await getMenus()
    setMenus(data.map(menu => ({
      ...menu,
      desc: menu.description || '',
    })))

    setShowMenuForm(false)
    setEditingMenu(null)
  } catch (error) {
    alert(error.message)
  } finally {
    setMenuSaving(false)
  }
}

const removeMenu = async (menu) => {
  if (!window.confirm(`Yakin ingin menghapus ${menu.name}?`)) return

  try {
    await deleteMenu(menu.id)
    setMenus(old => old.filter(item => item.id !== menu.id))
    alert('Menu berhasil dihapus.')
  } catch (error) {
    alert(error.message)
  }
}

   const handleLookupOrder = async () => {
    if (!lookupOrderNumber.trim() || !lookupPhone.trim()) {
      setLookupError('Isi nomor pesanan dan nomor HP terlebih dahulu.')
      return
    }

    setLookupBusy(true)
    setLookupError('')
    setLookupResult(null)

    try {
      const result = await lookupCustomerOrder(
        lookupOrderNumber.trim(),
        lookupPhone.trim()
      )
      setLookupResult(result)
      setRatingValue(5)
      setRatingComment('')
    } catch (error) {
      setLookupError(error.message || 'Pesanan tidak ditemukan.')
    } finally {
      setLookupBusy(false)
    }
  }

  const handleSubmitRating = async () => {
    if (!lookupResult) return

    setRatingBusy(true)
    try {
      await submitRating({
        order_number: lookupResult.order_number,
        customer_phone: lookupPhone.trim(),
        rating: Number(ratingValue),
        comment: ratingComment.trim(),
      })

      const refreshed = await lookupCustomerOrder(
        lookupResult.order_number,
        lookupPhone.trim()
      )
      setLookupResult(refreshed)
      setRatingComment('')
      alert('Terima kasih! Rating berhasil dikirim.')
    } catch (error) {
      alert(error.message || 'Rating gagal dikirim.')
    } finally {
      setRatingBusy(false)
    }
  }
   const handlePaymentProofUpload = async () => {
    if (!lastCreatedOrder || !paymentProofFile) {
      alert('Pilih bukti pembayaran terlebih dahulu.')
      return
    }

    setPaymentBusy(true)
    try {
      await uploadPaymentProof(
        lastCreatedOrder.databaseId,
        lastCreatedOrder.orderNumber,
        lastCreatedOrder.customerPhone,
        paymentProofFile
      )
      setPaymentProofSent(true)
      setPaymentProofFile(null)
      alert('Bukti pembayaran terkirim. Menunggu verifikasi admin.')
    } catch (error) {
      console.error(error)
      alert(error.message || 'Upload bukti gagal.')
    } finally {
      setPaymentBusy(false)
    }
  }
const submitOrder = async () => {
    if (!customerName.trim()) {
      alert('Masukkan nama pelanggan terlebih dahulu.')
      return
    }
    if (!customerPhone.trim()) {
      alert('Masukkan nomor telepon pelanggan.')
      return
    }
    if (orderType === 'delivery' && !deliveryAddress.trim()) {
      alert('Masukkan alamat pengantaran.')
      return
    }
    if (!cart.length) {
      alert('Keranjang masih kosong.')
      return
    }

    try {
      const result = await createOrder({
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim(),
        delivery_address: orderType === 'delivery' ? deliveryAddress.trim() : null,
        order_type: orderType,
        payment_method: paymentMethod,
        notes: orderNotes.trim() || null,
        items: cart.map((item) => ({
          menu_id: item.id,
          quantity: item.qty,
        })),
      })

      const methodLabels = { cash: 'Tunai', transfer: 'Transfer', qris: 'QRIS' }
      const newOrder = {
        databaseId: result.id,
        id: result.order_number,
        customer: result.customer_name,
        total: result.total,
        method: methodLabels[result.payment_method] || result.payment_method,
        status: 'Menunggu',
      }

      if (authUser?.role === 'admin') {
        setOrders((old) => [newOrder, ...old])
      }

      if (result.payment_method === 'qris') {
        setLastCreatedOrder({
          databaseId: result.id,
          orderNumber: result.order_number,
          total: result.total,
          customerPhone: customerPhone.trim(),
        })
        setPaymentProofSent(false)
        setPaymentProofFile(null)
      } else {
        setLastCreatedOrder(null)
      }
      setCart([])
      setShowCart(false)
      setCustomerName('')
      setCustomerPhone('')
      setDeliveryAddress('')
      setOrderType('pickup')
      setPaymentMethod('cash')
      setOrderNotes('')
      alert(result.payment_method === 'qris' ? 'Pesanan dibuat. Silakan selesaikan pembayaran QRIS.' : 'Pesanan berhasil disimpan. Status pembayaran: belum dibayar.')
    } catch (error) {
      console.error('GAGAL MEMBUAT PESANAN:', error)
      alert(error.message || 'Pesanan gagal dibuat.')
    }
  }
  const handleCourierStatus = async (order, status) => {
    try {
      await updateCourierOrderStatus(order.id, status)
      const refreshed = await getMyCourierOrders()
      setCourierOrders(Array.isArray(refreshed) ? refreshed : [])
      alert(status === 'shipped' ? 'Pesanan ditandai sedang dikirim.' : 'Pesanan berhasil diselesaikan.')
    } catch (error) {
      alert(error.message || 'Status pengiriman gagal diperbarui.')
    }
  }
  const handleAuthSubmit = async (e) => {
    e.preventDefault()
    setAuthError('')
    setAuthBusy(true)

    try {
      const user = authMode === 'register'
        ? await registerApi(authForm)
        : await loginApi(authForm.email, authForm.password)

      setAuthUser(user)
      setPage(user.role === 'admin' ? 'dashboard' : user.role === 'courier' ? 'courier' : 'customer')
      setAuthForm({ name: '', email: '', password: '' })
    } catch (error) {
      setAuthError(error.message || 'Autentikasi gagal.')
    } finally {
      setAuthBusy(false)
    }
  }

  const handleLogout = async () => {
    try {
      await logoutApi()
    } finally {
      setAuthUser(null)
      setOrders([])
      setCourierOrders([])
      setCart([])
      setPage('customer')
      setAuthForm({ name: '', email: '', password: '' })
      setAuthMode('login')
    }
  }

  const filteredMenus = menus.filter((menu) => {
    if (!menu.is_active) return false
    const matchesSearch = menu.name.toLowerCase().includes(search.toLowerCase())
    const matchesCategory = category === 'Semua' || menu.category === category
    return matchesSearch && matchesCategory
  })

  const navItems = [
    { id: 'dashboard', icon: 'D', label: 'Dashboard' },
    { id: 'orders', icon: 'O', label: 'Pesanan' },
    { id: 'products', icon: 'P', label: 'Produk & Menu' },
    { id: 'pos', icon: 'K', label: 'Kasir POS' },
    { id: 'inventory', icon: 'I', label: 'Inventaris & HPP' },
    { id: 'expenses', icon: 'Rp', label: 'Pengeluaran' },
    { id: 'reports', icon: 'L', label: 'Laporan Keuangan' },
    { id: 'transactions', icon: 'T', label: 'Transaksi' },
    { id: 'delivery', icon: 'K', label: 'Pengantaran' },
    { id: 'ratings', icon: '★', label: 'Rating Pelanggan' },
    { id: 'users', icon: 'U', label: 'Pengguna' },
    { id: 'audit', icon: 'A', label: 'Log Aktivitas' },
  ]

  if (authLoading) {
    return <div className="app" style={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}>Memeriksa sesi akun...</div>
  }

  if (!authUser) {
    return (
      <div className="app" style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: '24px' }}>
        <div className="cart-modal" style={{ width: '100%', maxWidth: '430px', margin: 'auto' }}>
          <div className="panel-heading">
            <div>
              <h3>CHIKEN <span>LAZDANO</span></h3>
              <p>{authMode === 'login' ? 'Masuk ke akun Chicken Lazdano' : 'Buat akun pelanggan baru'}</p>
            </div>
          </div>
          <form onSubmit={handleAuthSubmit}>
            {authMode === 'register' && (
              <>
                <label className="form-label">Nama lengkap</label>
                <input className="customer-input" value={authForm.name} onChange={e => setAuthForm({ ...authForm, name: e.target.value })} required maxLength={255} placeholder="Nama lengkap" />
              </>
            )}
            <label className="form-label">Email</label>
            <input className="customer-input" type="email" value={authForm.email} onChange={e => setAuthForm({ ...authForm, email: e.target.value })} required placeholder="nama@email.com" />
            <label className="form-label">Password</label>
            <input className="customer-input" type="password" value={authForm.password} onChange={e => setAuthForm({ ...authForm, password: e.target.value })} required minLength={authMode === 'register' ? 8 : 1} placeholder="Masukkan password" />
            {authError && <p style={{ color: '#c62828', margin: '12px 0' }}>{authError}</p>}
            <button className="primary-button full" type="submit" disabled={authBusy}>
              {authBusy ? 'Memproses...' : authMode === 'login' ? 'Masuk' : 'Daftar'}
            </button>
          </form>
          <p style={{ textAlign: 'center', marginTop: '18px' }}>
            {authMode === 'login' ? 'Belum punya akun?' : 'Sudah punya akun?'}{' '}
            <button type="button" className="role-switch" onClick={() => { setAuthError(''); setAuthMode(authMode === 'login' ? 'register' : 'login') }}>
              {authMode === 'login' ? 'Daftar pelanggan' : 'Masuk'}
            </button>
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="app">
      {role === 'admin' && (
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-logo">CL</div>
          <div>
            <h2>CHIKEN <span>LAZDANO</span></h2>
            <small>Food & Restaurant</small>
          </div>
        </div>

        <div className="sidebar-label">MENU UTAMA</div>

        <nav className="side-nav">
          {navItems.map((item) => (
            <button
              key={item.id}
              className={page === item.id ? 'nav-item active' : 'nav-item'}
              onClick={() => {
                setPage(item.id)
              }}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <span>i</span>
            <strong>Butuh Bantuan?</strong>
            <p>Kelola operasional Lazdano dengan mudah.</p>
          </div>
          <div className="profile">
            <div className="avatar">{(authUser?.name || "U").charAt(0).toUpperCase()}</div>
            <div className="profile-info">
              <strong>{authUser?.name || "Pengguna"}</strong>
              <small>{authUser?.email}</small>
            </div>
            <span>v</span>
          </div>
        </div>
      </aside>
      )}

      <main className="main">
        <header className="topbar">
          <div>
            <div className="breadcrumb">Chicken Lazdano / <strong>{role === 'admin' ? 'Admin' : role === 'courier' ? 'Kurir' : 'Pelanggan'}</strong></div>
            <h1>{role === 'admin' ? ({ dashboard: 'Dashboard', orders: 'Pesanan', products: 'Produk & Menu', pos: 'Kasir POS', inventory: 'Inventaris & HPP', expenses: 'Pengeluaran Operasional', reports: 'Laporan Keuangan', transactions: 'Transaksi', delivery: 'Pengantaran', ratings: 'Rating Pelanggan', users: 'Pengguna', audit: 'Log Aktivitas' }[page] || 'Dashboard') : role === 'courier' ? 'Dashboard Kurir' : 'Menu Lazdano'}</h1>
          </div>
          <div className="top-actions">
            <button className="role-switch" onClick={handleLogout}>
              Keluar
            </button>
            <div style={{ position: 'relative' }}>
              <button
                className="notification"
                onClick={() => setNotificationOpen((value) => !value)}
                title="Notifikasi"
                style={{ position: 'relative' }}
              >
                🔔
                {notificationUnread > 0 && (
                  <span style={{
                    position: 'absolute', top: '-7px', right: '-7px',
                    minWidth: '19px', height: '19px', borderRadius: '50%',
                    background: '#dc2626', color: 'white', fontSize: '11px',
                    display: 'grid', placeItems: 'center', padding: '0 4px'
                  }}>
                    {notificationUnread > 99 ? '99+' : notificationUnread}
                  </span>
                )}
              </button>

              {notificationOpen && (
                <div style={{
                  position: 'absolute', right: 0, top: '48px', zIndex: 1000,
                  width: 'min(360px, 85vw)', maxHeight: '430px', overflowY: 'auto',
                  background: 'white', color: '#222', border: '1px solid #e5e7eb',
                  borderRadius: '12px', boxShadow: '0 12px 35px rgba(0,0,0,.15)',
                  padding: '14px'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                    <strong>Notifikasi ({notificationUnread})</strong>
                    <button
                      type="button"
                      onClick={handleReadAllNotifications}
                      disabled={notificationUnread === 0}
                      style={{ border: 0, background: 'none', color: '#2563eb', cursor: 'pointer', fontSize: '12px' }}
                    >
                      Baca semua
                    </button>
                  </div>

                  {notificationLoading && <p>Memuat notifikasi...</p>}

                  {!notificationLoading && notifications.length === 0 && (
                    <p style={{ color: '#777', fontSize: '13px' }}>Belum ada notifikasi.</p>
                  )}

                  {notifications.map((item) => (
                    <div
                      key={item.id}
                      style={{
                        padding: '11px 8px',
                        borderTop: '1px solid #eee',
                        background: item.read_at ? 'white' : '#eff6ff',
                        borderRadius: '6px'
                      }}
                    >
                      <strong style={{ fontSize: '13px' }}>{item.title}</strong>
                      <p style={{ fontSize: '12px', margin: '5px 0', lineHeight: 1.5 }}>{item.message}</p>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                        <small style={{ color: '#888' }}>
                          {item.created_at ? new Date(item.created_at).toLocaleString('id-ID') : ''}
                        </small>
                        {!item.read_at && (
                          <button
                            type="button"
                            onClick={() => handleReadNotification(item.id)}
                            style={{ border: 0, background: 'none', color: '#2563eb', cursor: 'pointer', fontSize: '11px' }}
                          >
                            Tandai dibaca
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
        {role === 'customer' && (
              <button className="cart-button" onClick={() => setShowCart(true)}>
                [ ] Keranjang <b>{cartCount}</b>
              </button>
            )}
          </div>
        </header>

        {role === 'admin' && (
          <>
            {page === 'dashboard' && (
              <>
                <section className="welcome-banner">
                  <div>
                    <span className="welcome-tag">SELAMAT DATANG KEMBALI</span>
                    <h2>Halo, Admin Lazdano!</h2>
                    <p>Pantau dan kelola seluruh aktivitas bisnis Chicken Lazdano.</p>
                  </div>
                  <div className="banner-art">Chicken Lazdano</div>
                </section>

                {dashboardError && <div className="error-message">{dashboardError}</div>}
{dashboardLoading && <p className="muted">Memuat data dashboard...</p>}
<section className="stats-grid">
  <StatCard title="Total Pendapatan" value={formatRupiah(dashboardData?.revenue || 0)} change="Pesanan lunas, tidak dibatalkan" icon="Rp" color="green" />
  <StatCard title="Total Pesanan" value={String(dashboardData?.total_orders || 0)} change="Seluruh pesanan tercatat" icon="#" color="blue" />
  <StatCard title="Menu Aktif" value={String(dashboardData?.active_menus || 0)} change="Menu tersedia" icon="M" color="orange" />
  <StatCard title="Pengantaran Aktif" value={String(dashboardData?.active_deliveries || 0)} change="Sedang diproses atau dikirim" icon="K" color="purple" />
</section>

                <section className="content-grid">
                  <div className="panel sales-panel">
                    <div className="panel-heading">
                      <div>
                        <h3>Ringkasan Penjualan</h3>
                        <p>Omzet berdasarkan pesanan yang sudah dibayar</p>
                      </div>
                      <span className="period">7 Hari Terakhir</span>
                    </div>
                    <div className="sales-total">{formatRupiah((dashboardData?.chart || []).reduce((sum, item) => sum + Number(item.revenue || 0), 0))}</div>
                    <div className="sales-change">+ 12,5% <span>dibanding minggu lalu</span></div>
                    <div className="chart">
  {(() => {
    const chart = dashboardData?.chart || []
    const maxRevenue = Math.max(...chart.map(item => Number(item.revenue || 0)), 1)
    return chart.map((item, index) => (
      <div className="chart-column" key={item.date || index}>
        <div
          className="chart-bar"
          title={formatRupiah(item.revenue || 0)}
          style={{ height: `${Math.max(3, Number(item.revenue || 0) / maxRevenue * 100)}%` }}
        />
        <small>{item.label}</small>
      </div>
    ))
  })()}
</div>
                  </div>

                  <div className="panel status-panel">
                    <div className="panel-heading">
                      <div>
                        <h3>Status Pesanan</h3>
                        <p>Ringkasan pesanan saat ini</p>
                      </div>
                    </div>
                    <div className="status-number">{dashboardData?.total_orders || 0}</div>
                    <p className="muted">Ringkasan seluruh pesanan</p>
                    <div className="status-line"><span className="dot yellow" /> Menunggu <b>{dashboardData?.statuses?.pending || 0}</b></div>
                    <div className="status-line"><span className="dot blue" /> Diproses <b>{dashboardData?.statuses?.processing || 0}</b></div>
                    <div className="status-line"><span className="dot green" /> Selesai <b>{dashboardData?.statuses?.completed || 0}</b></div>
                  </div>
                </section>

                <section className="panel table-panel">
                  <div className="panel-heading">
                    <div>
                      <h3>Pesanan Terbaru</h3>
                      <p>Aktivitas pesanan pelanggan</p>
                    </div>
                    <button className="text-button" onClick={() => setPage('orders')}>Lihat Semua -&gt;</button>
                  </div>
                  <OrderTable orders={orders.slice(0, 4)} onStatus={updateOrderStatus} couriers={couriers} onAssignCourier={handleAssignCourier} />
                </section>
              </>
            )}

            {page === 'orders' && (
              <section className="panel table-panel">
                <div className="panel-heading">
                  <div><h3>Manajemen Pesanan</h3><p>Kelola pesanan pelanggan.</p></div>
                </div>
                <OrderTable orders={orders} onStatus={updateOrderStatus} onPaymentStatus={updatePaymentStatus} couriers={couriers} onAssignCourier={handleAssignCourier} />
              </section>
            )}

            
{page === 'products' && (
  <section className="panel">
    <div className="panel-heading">
      <div>
        <h3>Produk & Menu</h3>
        <p>Kelola menu Chicken Lazdano.</p>
      </div>

      <button
        className="primary-button"
        onClick={() => openMenuForm()}
      >
        + Tambah Menu
      </button>
    </div>

    {menuLoading && <p>Memuat data menu...</p>}

    {menuError && <p className="notice">{menuError}</p>}

    {!menuLoading && !menuError && (
      <div className="menu-grid">
        {menus.map(menu => (
          <MenuCard
            key={menu.id}
            menu={menu}
            admin
            onEdit={() => openMenuForm(menu)}
            onDelete={() => removeMenu(menu)}
          />
        ))}

        {menus.length === 0 && (
          <p>Belum ada menu. Silakan tambahkan menu baru.</p>
        )}
      </div>
    )}
  </section>
)}


            {page === 'pos' && (
              <section className="content-grid">
                <div className="panel">
                  <div className="panel-heading">
                    <div>
                      <h3>Pilih Menu</h3>
                      <p>Klik menu untuk memasukkannya ke keranjang kasir.</p>
                    </div>
                  </div>

                  {menuLoading && <p>Memuat menu...</p>}
                  {menuError && <p className="notice">{menuError}</p>}

                  <div className="menu-grid">
                    {menus.filter(menu => menu.is_active).map(menu => (
                      <div className="panel" key={menu.id} style={{ padding: '12px' }}>
                        <strong>{menu.name}</strong>
                        <p className="muted">{menu.category}</p>
                        <p><strong>{formatRupiah(menu.price)}</strong></p>
                        <button className="primary-button full" onClick={() => addPosItem(menu)}>
                          + Tambah
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="panel">
                  <div className="panel-heading">
                    <div>
                      <h3>Keranjang Kasir</h3>
                      <p>Periksa item sebelum menyimpan transaksi.</p>
                    </div>
                  </div>

                  {posCart.length === 0 ? (
                    <div className="empty-state">Keranjang kasir masih kosong.</div>
                  ) : (
                    posCart.map(item => (
                      <div className="delivery-row" key={item.id}>
                        <div>
                          <strong>{item.name}</strong>
                          <p>{formatRupiah(item.price)} x {item.qty}</p>
                          <strong>{formatRupiah(item.price * item.qty)}</strong>
                        </div>
                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                          <button className="role-switch" onClick={() => changePosQty(item.id, -1)}>-</button>
                          <strong>{item.qty}</strong>
                          <button className="role-switch" onClick={() => changePosQty(item.id, 1)}>+</button>
                        </div>
                      </div>
                    ))
                  )}

                  <label className="form-label">Nama pelanggan (opsional)</label>
                  <input className="customer-input" value={posCustomerName} onChange={e => setPosCustomerName(e.target.value)} placeholder="Pelanggan POS" />

                  <label className="form-label">Nomor telepon (opsional)</label>
                  <input className="customer-input" value={posCustomerPhone} onChange={e => setPosCustomerPhone(e.target.value)} placeholder="08xxxxxxxxxx" />

                  <label className="form-label">Metode pembayaran</label>
                  <select className="customer-input" value={posPaymentMethod} onChange={e => setPosPaymentMethod(e.target.value)}>
                    <option value="cash">Tunai</option>
                    <option value="transfer">Transfer</option>
                  </select>

                  <div className="cart-total">
                    <span>Total transaksi</span>
                    <strong>{formatRupiah(posTotal)}</strong>
                  </div>

                  <button className="primary-button full" disabled={posBusy || posCart.length === 0} onClick={submitPos}>
                    {posBusy ? 'Menyimpan...' : 'Simpan Transaksi POS'}
                  </button>
                  <button className="role-switch" style={{ marginTop: '10px' }} onClick={() => setPosCart([])}>
                    Kosongkan Keranjang
                  </button>
                </div>
              </section>
            )}
            {page === 'inventory' && (
  <div style={{ display: 'grid', gap: '20px' }}>
    <section className="stats-grid">
      <StatCard title="Total Bahan Baku" value={inventory.ingredient_count || 0} change="Bahan terdaftar" icon="I" color="green" />
      <StatCard title="Stok Menipis" value={inventory.low_stock_count || 0} change="Perlu diperiksa" icon="!" color="orange" />
    </section>

    <section className="panel">
      <div className="panel-heading">
        <div><h3>Tambah Bahan Baku</h3><p>Daftarkan bahan dan harga modal per satuan.</p></div>
      </div>
      <form onSubmit={submitIngredient} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: '12px' }}>
        <input className="customer-input" placeholder="Nama bahan" value={ingredientForm.name} onChange={e => setIngredientForm({...ingredientForm, name: e.target.value})} required />
        <select className="customer-input" value={ingredientForm.unit} onChange={e => setIngredientForm({...ingredientForm, unit: e.target.value})}>
          <option value="gram">Gram</option><option value="kg">Kilogram</option><option value="ml">Mililiter</option><option value="liter">Liter</option><option value="pcs">Pcs</option><option value="bungkus">Bungkus</option>
        </select>
        <input className="customer-input" type="number" min="0" step="0.001" placeholder="Stok awal" value={ingredientForm.stock_quantity} onChange={e => setIngredientForm({...ingredientForm, stock_quantity: e.target.value})} required />
        <input className="customer-input" type="number" min="0" step="0.001" placeholder="Batas minimum" value={ingredientForm.minimum_stock} onChange={e => setIngredientForm({...ingredientForm, minimum_stock: e.target.value})} />
        <input className="customer-input" type="number" min="0" placeholder="Harga per satuan (Rp)" value={ingredientForm.cost_per_unit} onChange={e => setIngredientForm({...ingredientForm, cost_per_unit: e.target.value})} required />
        <button className="primary-button" type="submit" disabled={ingredientBusy}>{ingredientBusy ? 'Menyimpan...' : 'Tambah Bahan'}</button>
      </form>
    </section>

    <section className="panel">
      <div className="panel-heading"><div><h3>Daftar Stok Bahan Baku</h3><p>Catat stok masuk dan stok keluar.</p></div><button className="primary-button" onClick={loadInventory}>Muat Ulang</button></div>
      {inventoryError && <p style={{color:'#c62828'}}>{inventoryError}</p>}
      {inventoryLoading ? <p>Memuat inventaris...</p> : (
        <div className="table-responsive">
          <table className="data-table">
            <thead><tr><th>Bahan</th><th>Stok</th><th>Minimum</th><th>Harga/Satuan</th><th>Penyesuaian Stok</th></tr></thead>
            <tbody>
              {(inventory.ingredients || []).map(item => (
                <tr key={item.id}>
                  <td><strong>{item.name}</strong><br/><small>{item.unit}</small></td>
                  <td style={{color:Number(item.stock_quantity) <= Number(item.minimum_stock) ? '#c62828' : 'inherit',fontWeight:700}}>{Number(item.stock_quantity).toLocaleString('id-ID')} {item.unit}</td>
                  <td>{Number(item.minimum_stock).toLocaleString('id-ID')} {item.unit}</td>
                  <td>{formatRupiah(item.cost_per_unit)}</td>
                  <td>
                    <input className="customer-input" style={{maxWidth:'100px'}} type="number" min="0.001" step="0.001" placeholder="Jumlah" value={stockInputs[item.id]?.quantity || ''} onChange={e => setStockInputs(old => ({...old,[item.id]:{...old[item.id],quantity:e.target.value}}))}/>
                    <input className="customer-input" style={{maxWidth:'140px',marginTop:'5px'}} placeholder="Catatan" value={stockInputs[item.id]?.notes || ''} onChange={e => setStockInputs(old => ({...old,[item.id]:{...old[item.id],notes:e.target.value}}))}/>
                    <div style={{display:'flex',gap:'5px',marginTop:'5px'}}>
                      <button className="primary-button" onClick={() => submitStockAdjustment(item,'in')}>Masuk</button>
                      <button className="primary-button" onClick={() => submitStockAdjustment(item,'out')}>Keluar</button>
                    </div>
                  </td>
                </tr>
              ))}
              {(!inventory.ingredients || inventory.ingredients.length === 0) && <tr><td colSpan="5">Belum ada bahan baku. Tambahkan bahan terlebih dahulu.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </section>

    <section className="panel">
      <div className="panel-heading"><div><h3>Resep dan HPP Menu</h3><p>Pilih menu untuk melihat dan mengatur komposisi bahan.</p></div></div>
      <select className="customer-input" value={recipeMenuId} onChange={e => loadRecipe(e.target.value)}>
        <option value="">Pilih menu</option>
        {menus.map(menu => <option key={menu.id} value={menu.id}>{menu.name}</option>)}
      </select>
      {recipeLoading && <p>Memuat resep...</p>}
      {recipeData && (
        <div style={{marginTop:'15px'}}>
          <h3>{recipeData.menu_name}</h3>
          <p>HPP: <strong>{formatRupiah(recipeData.hpp)}</strong></p>
          <p>Harga jual: <strong>{formatRupiah(recipeData.selling_price)}</strong></p>
          <p>Margin kotor: <strong>{formatRupiah(recipeData.gross_margin)}</strong></p>
          <div className="table-responsive">
            <table className="data-table">
              <thead><tr><th>Bahan</th><th>Jumlah resep</th><th>Biaya/satuan</th></tr></thead>
              <tbody>
                {(recipeData.items || []).map(item => <tr key={item.id}><td>{item.name}</td><td>{item.quantity} {item.unit}</td><td>{formatRupiah(item.cost_per_unit)}</td></tr>)}
                {recipeData.items?.length === 0 && <tr><td colSpan="3">Resep belum dibuat.</td></tr>}
              </tbody>
            </table>
          </div>
          <div style={{marginTop:'18px'}}>
            <h4>Atur Komposisi Resep</h4>
            {recipeRows.map((row,index) => (
              <div key={index} style={{display:'grid',gridTemplateColumns:'minmax(140px,2fr) minmax(100px,1fr) auto',gap:'8px',marginBottom:'10px',alignItems:'center'}}>
                <select className="customer-input" value={row.ingredient_id} onChange={e => setRecipeRows(old => old.map((item,i) => i === index ? {...item,ingredient_id:e.target.value} : item))}>
                  <option value="">Pilih bahan</option>
                  {(inventory.ingredients || []).map(ingredient => <option key={ingredient.id} value={ingredient.id}>{ingredient.name} ({ingredient.unit})</option>)}
                </select>
                <input className="customer-input" type="number" min="0.001" step="0.001" placeholder="Jumlah" value={row.quantity} onChange={e => setRecipeRows(old => old.map((item,i) => i === index ? {...item,quantity:e.target.value} : item))}/>
                <button type="button" className="close-button" onClick={() => setRecipeRows(old => old.filter((_,i) => i !== index))}>Hapus</button>
              </div>
            ))}
            <div style={{display:'flex',gap:'10px',flexWrap:'wrap',marginTop:'12px'}}>
              <button type="button" className="primary-button" onClick={() => setRecipeRows(old => [...old,{ingredient_id:'',quantity:'1'}])}>+ Tambah Bahan</button>
              <button type="button" className="primary-button" onClick={saveRecipe} disabled={recipeLoading || recipeRows.length === 0}>Simpan Resep & Hitung HPP</button>
            </div>
          </div>
        </div>
      )}
    </section>
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h3>Riwayat Pergerakan Stok</h3>
          <p>100 aktivitas stok terbaru, termasuk pemakaian untuk pesanan dan POS.</p>
        </div>
        <button className="primary-button" onClick={loadStockMovements} disabled={movementsLoading}>
          {movementsLoading ? 'Memuat...' : 'Muat Ulang'}
        </button>
      </div>
      {movementsLoading ? <p>Memuat riwayat stok...</p> : (
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Waktu</th>
                <th>Bahan</th>
                <th>Jenis</th>
                <th>Jumlah</th>
                <th>Pesanan</th>
                <th>Catatan</th>
              </tr>
            </thead>
            <tbody>
              {stockMovements.length === 0 ? (
                <tr><td colSpan="6">Belum ada pergerakan stok.</td></tr>
              ) : stockMovements.map(item => (
                <tr key={item.id}>
                  <td>{item.created_at ? new Date(item.created_at).toLocaleString('id-ID') : '-'}</td>
                  <td>{item.ingredient_name}</td>
                  <td>{item.movement_type === 'in' ? 'Stok Masuk' : item.movement_type === 'out' ? 'Stok Keluar' : item.movement_type}</td>
                  <td>{item.quantity} {item.unit}</td>
                  <td>{item.order_number || (item.order_id ? `ID ${item.order_id}` : '-')}</td>
                  <td>{item.notes || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
    {inventory.low_stock_count > 0 && (
      <section className="panel">
        <h3 style={{color:'#c62828'}}>Peringatan Stok Minimum</h3>
        {(inventory.low_stock || []).map(item => <p key={item.id}>{item.name}: tersisa {item.stock_quantity} {item.unit} (minimum {item.minimum_stock})</p>)}
      </section>
    )}
  </div>
)}
{page === 'expenses' && (
  <div style={{ display: 'grid', gap: '20px' }}>
    <section className="stats-grid">
      <StatCard
        title="Total Pengeluaran"
        value={formatRupiah(expenseSummary.total_amount || 0)}
        change="Sesuai filter yang dipilih"
        icon="Rp"
        color="orange"
      />
      <StatCard
        title="Jumlah Catatan"
        value={expenseSummary.total_records || 0}
        change="Transaksi pengeluaran"
        icon="E"
        color="green"
      />
    </section>

    <section className="panel">
      <div className="panel-heading">
        <div>
          <h3>{editingExpense ? 'Edit Pengeluaran' : 'Catat Pengeluaran Baru'}</h3>
          <p>Masukkan biaya operasional Chicken Lazdano.</p>
        </div>
        {editingExpense && (
          <button type="button" className="role-switch" onClick={resetExpenseForm}>
            Batal Edit
          </button>
        )}
      </div>

      <form onSubmit={submitExpense} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: '12px' }}>
        <select
          className="customer-input"
          value={expenseForm.category}
          onChange={e => setExpenseForm({ ...expenseForm, category: e.target.value })}
          required
        >
          <option value="Bahan Baku">Bahan Baku</option>
          <option value="Gas">Gas</option>
          <option value="Listrik">Listrik</option>
          <option value="Air">Air</option>
          <option value="Kemasan">Kemasan</option>
          <option value="Transportasi">Transportasi</option>
          <option value="Gaji">Gaji</option>
          <option value="Sewa">Sewa</option>
          <option value="Perawatan">Perawatan</option>
          <option value="Lainnya">Lainnya</option>
        </select>

        <input
          className="customer-input"
          type="number"
          min="1"
          step="1"
          placeholder="Nominal pengeluaran (Rp)"
          value={expenseForm.amount}
          onChange={e => setExpenseForm({ ...expenseForm, amount: e.target.value })}
          required
        />

        <input
          className="customer-input"
          type="date"
          value={expenseForm.expense_date}
          onChange={e => setExpenseForm({ ...expenseForm, expense_date: e.target.value })}
          required
        />

        <input
          className="customer-input"
          placeholder="Keterangan (opsional)"
          maxLength="1000"
          value={expenseForm.description}
          onChange={e => setExpenseForm({ ...expenseForm, description: e.target.value })}
        />

        <button className="primary-button" type="submit" disabled={expenseBusy}>
          {expenseBusy ? 'Menyimpan...' : editingExpense ? 'Simpan Perubahan' : 'Tambah Pengeluaran'}
        </button>
      </form>
    </section>

    <section className="panel">
      <div className="panel-heading">
        <div>
          <h3>Filter Pengeluaran</h3>
          <p>Persempit catatan berdasarkan tanggal atau kategori.</p>
        </div>
        <button
          className="role-switch"
          onClick={() => setExpenseFilters({ date_from: '', date_to: '', category: '' })}
        >
          Reset Filter
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: '12px' }}>
        <label className="form-label">
          Dari tanggal
          <input
            className="customer-input"
            type="date"
            value={expenseFilters.date_from}
            onChange={e => setExpenseFilters({ ...expenseFilters, date_from: e.target.value })}
          />
        </label>

        <label className="form-label">
          Sampai tanggal
          <input
            className="customer-input"
            type="date"
            value={expenseFilters.date_to}
            min={expenseFilters.date_from || undefined}
            onChange={e => setExpenseFilters({ ...expenseFilters, date_to: e.target.value })}
          />
        </label>

        <label className="form-label">
          Kategori
          <select
            className="customer-input"
            value={expenseFilters.category}
            onChange={e => setExpenseFilters({ ...expenseFilters, category: e.target.value })}
          >
            <option value="">Semua kategori</option>
            <option value="Bahan Baku">Bahan Baku</option>
            <option value="Gas">Gas</option>
            <option value="Listrik">Listrik</option>
            <option value="Air">Air</option>
            <option value="Kemasan">Kemasan</option>
            <option value="Transportasi">Transportasi</option>
            <option value="Gaji">Gaji</option>
            <option value="Sewa">Sewa</option>
            <option value="Perawatan">Perawatan</option>
            <option value="Lainnya">Lainnya</option>
          </select>
        </label>
      </div>
    </section>

    <section className="panel">
      <div className="panel-heading">
        <div>
          <h3>Riwayat Pengeluaran</h3>
          <p>Daftar biaya operasional yang sudah dicatat.</p>
        </div>
        <button className="primary-button" onClick={loadExpenses} disabled={expenseLoading}>
          {expenseLoading ? 'Memuat...' : 'Muat Ulang'}
        </button>
      </div>

      {expenseLoading ? <p>Memuat data pengeluaran...</p> : (
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Tanggal</th>
                <th>Kategori</th>
                <th>Keterangan</th>
                <th>Nominal</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {expenses.length === 0 ? (
                <tr><td colSpan="5">Belum ada catatan pengeluaran.</td></tr>
              ) : expenses.map(expense => (
                <tr key={expense.id}>
                  <td>{String(expense.expense_date).slice(0, 10)}</td>
                  <td>{expense.category}</td>
                  <td>{expense.description || '-'}</td>
                  <td><strong>{formatRupiah(expense.amount)}</strong></td>
                  <td>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <button className="primary-button" onClick={() => editExpense(expense)}>
                        Edit
                      </button>
                      <button className="close-button" onClick={() => removeExpense(expense)}>
                        Hapus
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan="3"><strong>Total sesuai filter</strong></td>
                <td colSpan="2"><strong>{formatRupiah(expenseSummary.total_amount || 0)}</strong></td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </section>
  </div>
)}
{page === 'reports' && (
  <div style={{ display: 'grid', gap: '20px' }}>
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h3>Periode Laporan</h3>
          <p>Laporan omzet, HPP, pengeluaran, dan keuntungan.</p>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button className="primary-button" onClick={() => window.print()}>
            Cetak / Simpan PDF
          </button>
          <button
            className="primary-button"
            disabled={!reportData || reportLoading}
            onClick={() => {
              if (!reportData) return
              const rows = [
                ['LAPORAN KEUANGAN CHICKEN LAZDANO'],
                ['Periode', reportData.period?.date_from || '', 'sampai', reportData.period?.date_to || ''],
                [],
                ['Keterangan', 'Nilai (Rupiah)'],
                ['Total Omzet', reportData.revenue?.total || 0],
                ['Omzet Pesanan Online', reportData.revenue?.online || 0],
                ['Omzet Kasir POS', reportData.revenue?.pos || 0],
                ['Jumlah Pesanan Lunas', reportData.revenue?.orders_count || 0],
                ['Total HPP', reportData.hpp?.total || 0],
                ['Total Pengeluaran', reportData.expenses?.total || 0],
                ['Laba Kotor', reportData.gross_profit || 0],
                ['Laba Bersih', reportData.net_profit || 0],
                ['Baris HPP tercatat', reportData.hpp?.recorded_rows || 0],
                ['Baris HPP estimasi', reportData.hpp?.estimated_rows || 0],
              ]
              const csv = '\uFEFF' + rows.map(row =>
                row.map(value => `"${String(value ?? '').replace(/"/g, '""')}"`).join(';')
              ).join('\r\n')
              const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
              const url = URL.createObjectURL(blob)
              const link = document.createElement('a')
              link.href = url
              link.download = `Laporan-Keuangan-${reportData.period?.date_from || 'awal'}-${reportData.period?.date_to || 'akhir'}.csv`
              document.body.appendChild(link)
              link.click()
              link.remove()
              URL.revokeObjectURL(url)
            }}
          >
            Ekspor Excel (.csv)
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: '12px' }}>
        <label className="form-label">
          Dari tanggal
          <input
            className="customer-input"
            type="date"
            value={reportFilters.date_from}
            max={reportFilters.date_to || undefined}
            onChange={e => setReportFilters({ ...reportFilters, date_from: e.target.value })}
          />
        </label>
        <label className="form-label">
          Sampai tanggal
          <input
            className="customer-input"
            type="date"
            value={reportFilters.date_to}
            min={reportFilters.date_from || undefined}
            onChange={e => setReportFilters({ ...reportFilters, date_to: e.target.value })}
          />
        </label>
        <button
          className="primary-button"
          onClick={loadFinancialReport}
          disabled={reportLoading}
        >
          {reportLoading ? 'Memuat...' : 'Muat Ulang Laporan'}
        </button>
      </div>
    </section>

    {reportError && (
      <section className="panel">
        <p style={{ color: '#dc2626' }}>{reportError}</p>
      </section>
    )}

    {reportLoading && <section className="panel"><p>Menghitung laporan keuangan...</p></section>}

    {!reportLoading && reportData && (
      <>
        <section className="stats-grid">
          <StatCard title="Total Omzet" value={formatRupiah(reportData.revenue?.total || 0)} change="Pesanan lunas, tidak termasuk pembatalan" icon="Rp" color="green" />
          <StatCard title="HPP / Modal Terpakai" value={formatRupiah(reportData.hpp?.total || 0)} change="Berdasarkan stok yang digunakan" icon="H" color="orange" />
          <StatCard title="Pengeluaran Operasional" value={formatRupiah(reportData.expenses?.total || 0)} change="Biaya pada periode laporan" icon="E" color="orange" />
          <StatCard title="Laba Kotor" value={formatRupiah(reportData.gross_profit || 0)} change="Omzet dikurangi HPP" icon="+" color="green" />
          <StatCard title="Laba Bersih" value={formatRupiah(reportData.net_profit || 0)} change="Laba kotor dikurangi pengeluaran" icon="Rp" color="green" />
        </section>

        <section className="panel">
          <h3>Rincian Pendapatan</h3>
          <div className="table-responsive">
            <table className="data-table">
              <tbody>
                <tr><td>Omzet pesanan online</td><td><strong>{formatRupiah(reportData.revenue?.online || 0)}</strong></td></tr>
                <tr><td>Omzet kasir POS</td><td><strong>{formatRupiah(reportData.revenue?.pos || 0)}</strong></td></tr>
                <tr><td>Jumlah pesanan lunas</td><td><strong>{reportData.revenue?.orders_count || 0}</strong></td></tr>
                <tr><td>Total HPP</td><td><strong>{formatRupiah(reportData.hpp?.total || 0)}</strong></td></tr>
                <tr><td>Total pengeluaran</td><td><strong>{formatRupiah(reportData.expenses?.total || 0)}</strong></td></tr>
                <tr><td>Laba bersih</td><td><strong>{formatRupiah(reportData.net_profit || 0)}</strong></td></tr>
              </tbody>
            </table>
          </div>
          {reportData.hpp?.has_estimated_data && (
            <p style={{ color: '#b45309', marginTop: '12px' }}>
              Perhatian: sebagian HPP merupakan estimasi karena transaksi stok lama belum memiliki catatan biaya saat pemakaian.
            </p>
          )}
          <p style={{ marginTop: '12px', color: '#64748b' }}>
            Catatan: HPP tercatat ketika bahan baku benar-benar dipotong dari stok untuk pesanan.
          </p>
        </section>
      </>
    )}

    {!reportLoading && !reportData && !reportError && (
      <section className="panel"><p>Belum ada data laporan. Silakan muat laporan.</p></section>
    )}
  </div>
)}

{page === 'transactions' && (
              <section className="panel">
                <div className="panel-heading"><div><h3>Transaksi & Pembayaran</h3><p>Ringkasan metode dan status pembayaran.</p></div></div>
                <OrderTable orders={orders} onStatus={updateOrderStatus} onPaymentStatus={updatePaymentStatus} couriers={couriers} onAssignCourier={handleAssignCourier} />
                <p className="notice">Pembayaran QRIS diverifikasi manual oleh admin berdasarkan bukti transfer yang diunggah pelanggan.</p>
              </section>
            )}

            {page === 'delivery' && (
              <section className="panel">
                <div className="panel-heading"><div><h3>Pengantaran</h3><p>Daftar pesanan untuk dikelola pengirimannya.</p></div></div>
                {orders.map(order => (
                  <div className="delivery-row" key={order.id}>
                    <div><strong>{order.id} - {order.customer}</strong><p>{formatRupiah(order.total)}</p></div>
                    <span className="status-pill">{order.status}</span>
                  </div>
                ))}
              </section>
            )}

            {page === 'ratings' && (
  <div style={{ display: 'grid', gap: '20px' }}>
    <section className="stats-grid">
      <StatCard
        title="Total Rating"
        value={ratingsData?.summary?.total ?? 0}
        change="Ulasan pelanggan"
        icon="★"
        color="green"
      />
      <StatCard
        title="Rata-rata Rating"
        value={`${Number(ratingsData?.summary?.average ?? 0).toFixed(2)} / 5`}
        change="Penilaian pelanggan"
        icon="★"
        color="orange"
      />
    </section>

    <section className="panel table-panel">
      <div className="panel-heading">
        <div>
          <h3>Ulasan Pelanggan</h3>
          <p>Daftar penilaian dan komentar dari pesanan yang selesai.</p>
        </div>
        <button
          className="primary-button"
          onClick={() => {
            setRatingsLoading(true)
            getRatings()
              .then(data => setRatingsData(data))
              .catch(error => setRatingsError(error.message || 'Gagal memuat rating.'))
              .finally(() => setRatingsLoading(false))
          }}
          disabled={ratingsLoading}
        >
          Muat Ulang
        </button>
      </div>

      {ratingsError && (
        <p style={{ color: '#dc2626' }}>{ratingsError}</p>
      )}

      {ratingsLoading ? (
        <p>Memuat ulasan pelanggan...</p>
      ) : (
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>No.</th>
                <th>Pelanggan</th>
                <th>No. Pesanan</th>
                <th>Rating</th>
                <th>Komentar</th>
                <th>Tanggal</th>
              </tr>
            </thead>
            <tbody>
              {(ratingsData?.data?.data || []).length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center' }}>
                    Belum ada ulasan pelanggan.
                  </td>
                </tr>
              ) : (
                (ratingsData?.data?.data || []).map((item, index) => (
                  <tr key={item.id}>
                    <td>{index + 1}</td>
                    <td>{item.order?.customer_name || '-'}</td>
                    <td>{item.order?.order_number || '-'}</td>
                    <td>
                      <strong style={{ color: '#f59e0b' }}>
                        {'★'.repeat(Number(item.rating || 0))}
                      </strong>
                      {' '}{item.rating}/5
                    </td>
                    <td>{item.comment || '-'}</td>
                    <td>
                      {item.created_at
                        ? new Date(item.created_at).toLocaleDateString('id-ID')
                        : '-'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {ratingsData?.data?.last_page > 1 && (
        <p style={{ marginTop: '12px' }}>
          Halaman {ratingsData.data.current_page} dari {ratingsData.data.last_page}.
          Menampilkan maksimal 20 ulasan per halaman.
        </p>
      )}
    </section>
  </div>
)}
{page === 'users' && (
  <section className="panel">
    <div className="panel-heading">
      <div>
        <h3>Manajemen Pengguna</h3>
        <p>Kelola akun admin dan pelanggan.</p>
      </div>
      <button className="primary-button" onClick={loadUsers} disabled={usersLoading}>
        Muat Ulang
      </button>
    </div>

    <div className="stats-grid">
      <div className="stat-card"><h4>Total Pengguna</h4><h2>{usersData?.summary?.total ?? 0}</h2></div>
      <div className="stat-card"><h4>Admin</h4><h2>{usersData?.summary?.admins ?? 0}</h2></div>
      <div className="stat-card"><h4>Pelanggan</h4><h2>{usersData?.summary?.customers ?? 0}</h2></div>
      <div className="stat-card"><h4>Nonaktif</h4><h2>{usersData?.summary?.inactive ?? 0}</h2></div>
    </div>

    <input
      className="form-input"
      placeholder="Cari nama atau email..."
      value={userSearch}
      onChange={e => setUserSearch(e.target.value)}
    />

    {usersError && <p style={{ color: 'red' }}>{usersError}</p>}
    {usersLoading && <p>Memuat pengguna...</p>}

    {editingUserId && (
      <div style={{ padding: '16px', margin: '16px 0', border: '1px solid #ddd', borderRadius: '8px' }}>
        <h3>Edit Pengguna</h3>
        <label>Nama
          <input className="form-input" value={userForm.name}
            onChange={e => setUserForm({ ...userForm, name: e.target.value })} />
        </label>
        <label>Email
          <input className="form-input" type="email" value={userForm.email}
            onChange={e => setUserForm({ ...userForm, email: e.target.value })} />
        </label>
        <label>Hak Akses
          <select className="form-input" value={userForm.role}
            onChange={e => setUserForm({ ...userForm, role: e.target.value })}>
            <option value="customer">Pelanggan</option>
            <option value="admin">Admin</option>
          </select>
        </label>
        <button className="primary-button" disabled={userSaving} onClick={saveUser}>
          {userSaving ? 'Menyimpan...' : 'Simpan'}
        </button>
        <button className="text-button" onClick={() => setEditingUserId(null)}>Batal</button>
      </div>
    )}

    {!usersLoading && (
      <div className="table-responsive">
        <table className="data-table">
          <thead>
            <tr><th>Nama</th><th>Email</th><th>Role</th><th>Status</th><th>Aksi</th></tr>
          </thead>
          <tbody>
            {(usersData?.data?.data || [])
              .filter(user =>
                (user.name || '').toLowerCase().includes(userSearch.toLowerCase()) ||
                (user.email || '').toLowerCase().includes(userSearch.toLowerCase())
              )
              .map(user => (
                <tr key={user.id}>
                  <td>{user.name}</td>
                  <td>{user.email}</td>
                  <td>{user.role === 'admin' ? 'Admin' : user.role === 'courier' ? 'Kurir' : 'Pelanggan'}</td>
                  <td>{user.is_active ? 'Aktif' : 'Nonaktif'}</td>
                  <td>
                    <button className="text-button" onClick={() => startEditUser(user)}>Edit</button>
                    <button className="text-button"
                      disabled={user.id === authUser?.id}
                      onClick={() => toggleUserStatus(user)}>
                      {user.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                    </button>
                  </td>
                </tr>
              ))}
            {(!usersData?.data?.data || usersData.data.data.filter(user =>
              (user.name || '').toLowerCase().includes(userSearch.toLowerCase()) ||
              (user.email || '').toLowerCase().includes(userSearch.toLowerCase())
            ).length === 0) && (
              <tr><td colSpan="5">Tidak ada pengguna ditemukan.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    )}
  </section>
)}
            {page === 'audit' && (
              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h3>Riwayat Aktivitas Sistem</h3>
                    <p>Catatan perubahan data oleh pengguna.</p>
                  </div>
                  <button className="primary-button"
                    onClick={loadAuditLogs}
                    disabled={auditLogsLoading}>
                    {auditLogsLoading ? 'Memuat...' : 'Muat Ulang'}
                  </button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '10px', marginBottom: '16px' }}>
                  <input className="form-input" placeholder="Cari aktivitas atau pengguna..."
                    value={auditFilters.search}
                    onChange={e => { setAuditFilters({ ...auditFilters, search: e.target.value }); setAuditPage(1) }} />
                  <input className="form-input" type="date"
                    value={auditFilters.from}
                    onChange={e => { setAuditFilters({ ...auditFilters, from: e.target.value }); setAuditPage(1) }} />
                  <input className="form-input" type="date"
                    value={auditFilters.to}
                    onChange={e => { setAuditFilters({ ...auditFilters, to: e.target.value }); setAuditPage(1) }} />
                  <select className="form-input" value={auditFilters.module}
                    onChange={e => { setAuditFilters({ ...auditFilters, module: e.target.value }); setAuditPage(1) }}>
                    <option value="">Semua Modul</option>
                    <option value="menus">Menu</option>
                    <option value="orders">Pesanan</option>
                    <option value="expenses">Pengeluaran</option>
                    <option value="inventory">Inventaris</option>
                    <option value="users">Pengguna</option>
                    <option value="couriers">Kurir</option>
                  </select>
                  <select className="form-input" value={auditFilters.action}
                    onChange={e => { setAuditFilters({ ...auditFilters, action: e.target.value }); setAuditPage(1) }}>
                    <option value="">Semua Aktivitas</option>
                    <option value="create">Tambah</option>
                    <option value="update">Ubah</option>
                    <option value="delete">Hapus</option>
                    <option value="logout">Keluar</option>
                  </select>
                </div>

                {auditLogsError && <p style={{ color: 'red' }}>{auditLogsError}</p>}
                {auditLogsLoading && <p>Memuat riwayat aktivitas...</p>}

                {!auditLogsLoading && !auditLogsError && (
                  <>
                    <div className="table-responsive">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Waktu</th>
                            <th>Pengguna</th>
                            <th>Aktivitas</th>
                            <th>Modul</th>
                            <th>Deskripsi</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(auditLogsData?.data || []).length === 0 ? (
                            <tr><td colSpan="6">Belum ada aktivitas tercatat.</td></tr>
                          ) : (auditLogsData?.data || []).map(log => (
                            <tr key={log.id}>
                              <td>{log.created_at ? new Date(log.created_at).toLocaleString('id-ID') : '-'}</td>
                              <td>{log.actor_name || log.user?.name || '-'}</td>
                              <td>{({ create: 'Tambah', update: 'Ubah', delete: 'Hapus', logout: 'Keluar' })[log.action] || log.action}</td>
                              <td>{log.module || '-'}</td>
                              <td>{log.description || '-'}</td>
                              <td>{log.status_code ?? '-'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginTop: '16px', flexWrap: 'wrap' }}>
                      <span>
                        Total {auditLogsData?.total || 0} catatan · Halaman {auditLogsData?.current_page || 1} dari {auditLogsData?.last_page || 1}
                      </span>
                      <div>
                        <button className="text-button"
                          disabled={!auditLogsData || auditLogsData.current_page <= 1}
                          onClick={() => setAuditPage(p => Math.max(1, p - 1))}>
                          Sebelumnya
                        </button>
                        <button className="text-button"
                          disabled={!auditLogsData || auditLogsData.current_page >= auditLogsData.last_page}
                          onClick={() => setAuditPage(p => p + 1)}>
                          Berikutnya
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </section>
            )}
          </>
        )}

        {role === 'courier' && (
          <section className="customer-area">
            <div className="customer-banner">
              <div>
                <span>AREA PENGANTARAN</span>
                <h2>Dashboard Kurir</h2>
                <p>Kelola pesanan yang ditugaskan kepada Anda.</p>
              </div>
            </div>

            <section className="stats-grid">
              <StatCard
                title="Total Penugasan"
                value={courierOrders.length}
                change="Pesanan aktif dan selesai"
                icon="P"
                color="green"
              />
              <StatCard
                title="Menunggu Pengiriman"
                value={courierOrders.filter(o => o.status === 'processing').length}
                change="Siap diantar"
                icon="K"
                color="orange"
              />
              <StatCard
                title="Sedang Dikirim"
                value={courierOrders.filter(o => o.status === 'shipped').length}
                change="Dalam perjalanan"
                icon="D"
                color="blue"
              />
            </section>

            <section className="panel" style={{ marginTop: '20px' }}>
              <div className="panel-heading">
                <div>
                  <h3>Daftar Pesanan Saya</h3>
                  <p>Hanya pesanan yang ditugaskan ke akun Anda.</p>
                </div>
                <button
                  className="text-button"
                  onClick={() => {
                    setCourierLoading(true)
                    getMyCourierOrders()
                      .then(data => setCourierOrders(Array.isArray(data) ? data : []))
                      .catch(error => setCourierError(error.message))
                      .finally(() => setCourierLoading(false))
                  }}
                >
                  Muat Ulang
                </button>
              </div>

              {courierLoading && <p>Memuat pesanan...</p>}
              {courierError && <p style={{ color: '#dc2626' }}>{courierError}</p>}

              {!courierLoading && courierOrders.length === 0 && (
                <p>Belum ada pesanan yang ditugaskan kepada Anda.</p>
              )}

              {courierOrders.map(order => (
                <article
                  key={order.id}
                  style={{
                    border: '1px solid #e5e7eb',
                    borderRadius: '12px',
                    padding: '16px',
                    marginBottom: '14px',
                  }}
                >
                  <div className="panel-heading">
                    <div>
                      <h3>{order.order_number}</h3>
                      <p>{order.customer_name}</p>
                    </div>
                    <strong>
                      {({
                        pending: 'Menunggu',
                        processing: 'Siap Diantar',
                        shipped: 'Sedang Dikirim',
                        completed: 'Selesai',
                        cancelled: 'Dibatalkan',
                      })[order.status] || order.status}
                    </strong>
                  </div>

                  <p><strong>Telepon:</strong> {order.customer_phone || '-'}</p>
                  <p><strong>Alamat:</strong> {order.delivery_address || '-'}</p>
                  <p><strong>Total:</strong> {formatRupiah(order.total || 0)}</p>

                  <div style={{ margin: '12px 0' }}>
                    <strong>Isi pesanan:</strong>
                    {(order.items || []).map((item, index) => (
                      <p key={index}>
                        {item.menu_name}
                      </p>
                    ))}
                  </div>

                  {order.status === 'processing' && (
                    <button
                      className="primary-button"
                      onClick={() => handleCourierStatus(order, 'shipped')}
                    >
                      Tandai Dikirim
                    </button>
                  )}

                  {order.status === 'shipped' && (
                    <button
                      className="primary-button"
                      onClick={() => handleCourierStatus(order, 'completed')}
                    >
                      Tandai Selesai
                    </button>
                  )}
                </article>
              ))}
            </section>
          </section>
        )}
        {role === 'customer' && (
          <section className="customer-area">
            <div className="customer-banner">
              <div><span>SELAMAT DATANG DI</span><h2>Chicken Lazdano</h2></div>
            </div>
            <section className="panel" style={{ marginBottom: '24px' }}>
              <div className="panel-heading">
                <div>
                  <h3>Cek Pesanan & Rating</h3>
                  <p>Masukkan nomor pesanan dan nomor HP yang digunakan saat memesan.</p>
                </div>
              </div>

              <div className="form-grid">
                <div>
                  <label className="form-label">Nomor Pesanan</label>
                  <input
                    className="form-input"
                    value={lookupOrderNumber}
                    onChange={e => setLookupOrderNumber(e.target.value)}
                    placeholder="Contoh: CL-001"
                  />
                </div>
                <div>
                  <label className="form-label">Nomor HP</label>
                  <input
                    className="form-input"
                    value={lookupPhone}
                    onChange={e => setLookupPhone(e.target.value)}
                    placeholder="Nomor HP saat memesan"
                  />
                </div>
              </div>

              <button
                className="primary-button"
                onClick={handleLookupOrder}
                disabled={lookupBusy}
                style={{ marginTop: '12px' }}
              >
                {lookupBusy ? 'Mencari...' : 'Cek Pesanan'}
              </button>

              {lookupError && (
                <p style={{ color: '#dc2626', marginTop: '12px' }}>{lookupError}</p>
              )}

              {lookupResult && (
                <div style={{ marginTop: '20px' }}>
                  <div className="panel-heading">
                    <div>
                      <h3>Pesanan {lookupResult.order_number}</h3>
                      <p>Atas nama {lookupResult.customer_name}</p>
                    </div>
                    <strong>{lookupResult.status}</strong>
                  </div>

                  <p>Status pembayaran: <strong>{lookupResult.payment_status}</strong></p>
                  <p>Total: <strong>{formatRupiah(lookupResult.total)}</strong></p>

                  <div style={{ marginTop: '12px' }}>
                    <strong>Rincian pesanan:</strong>
                    {(lookupResult.items || []).map((item, index) => (
                      <div key={index} style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', padding: '6px 0' }}>
                        <span>{item.menu_name}</span>
                        <span>{formatRupiah(item.subtotal)}</span>
                      </div>
                    ))}
                  </div>

                  {lookupResult.rating ? (
                    <p style={{ marginTop: '16px' }}>
                      Rating kamu: <strong>{lookupResult.rating.rating}/5 ★</strong>
                      {lookupResult.rating.comment && (
                        <span> — {lookupResult.rating.comment}</span>
                      )}
                    </p>
                  ) : lookupResult.status === 'completed' ? (
                    <div style={{ marginTop: '20px' }}>
                      <h3>Beri Rating Pesanan</h3>
                      <p>Bagaimana pengalamanmu memesan di Chicken Lazdano?</p>

                      <div style={{ display: 'flex', gap: '8px', margin: '12px 0' }}>
                        {[1, 2, 3, 4, 5].map(value => (
                          <button
                            key={value}
                            type="button"
                            onClick={() => setRatingValue(value)}
                            style={{
                              border: 'none',
                              background: 'transparent',
                              fontSize: '28px',
                              cursor: 'pointer',
                              color: value <= ratingValue ? '#f59e0b' : '#9ca3af'
                            }}
                          >
                            ★
                          </button>
                        ))}
                      </div>

                      <textarea
                        className="form-input"
                        rows="3"
                        value={ratingComment}
                        onChange={e => setRatingComment(e.target.value)}
                        placeholder="Tulis komentar (opsional)"
                      />

                      <button
                        className="primary-button"
                        onClick={handleSubmitRating}
                        disabled={ratingBusy}
                        style={{ marginTop: '12px' }}
                      >
                        {ratingBusy ? 'Mengirim...' : 'Kirim Rating'}
                      </button>
                    </div>
                  ) : (
                    <p style={{ marginTop: '16px' }}>
                      Rating dapat diberikan setelah pesanan selesai.
                    </p>
                  )}
                </div>
              )}
            </section>
            <div className="menu-toolbar">
              <div><h2>Menu Favorit Kami</h2><p>Pilih makanan favoritmu hari ini.</p></div>
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari menu..." />
            </div>
            <div className="category-list">
              {['Semua', 'Ayam Geprek', 'Ayam Crispy', 'Paket Hemat', 'Tambahan', 'Minuman'].map(item => (
                <button key={item} className={category === item ? 'category active' : 'category'} onClick={() => setCategory(item)}>{item}</button>
              ))}
            </div>
            <div className="menu-grid">
              {filteredMenus.map(menu => <MenuCard key={menu.id} menu={menu} onAdd={addToCart} />)}
            </div>
          </section>
        )}

        <footer className="footer">(c) 2026 Chicken Lazdano. Renyah Rasanya, Mudah Pesannya!</footer>
      </main>

      {showCart && (
        <div className="modal-backdrop" onClick={() => setShowCart(false)}>
          <div className="cart-modal" onClick={e => e.stopPropagation()}>
            <div className="panel-heading">
              <div><h3>Keranjang Belanja</h3><p>Periksa pesananmu sebelum melanjutkan.</p></div>
              <button className="close-button" onClick={() => setShowCart(false)}>x</button>
            </div>
            {cart.length === 0 ? <div className="empty-state">[ ]<p>Keranjang masih kosong.</p></div> : (
              <>
                {cart.map(item => (
                  <div className="cart-row" key={item.id}>
                    <span><img src={item.image} alt={item.name} /></span>
                    <div><strong>{item.name}</strong><small>{item.qty} x {formatRupiah(item.price)}</small></div>
                    <b>{formatRupiah(item.qty * item.price)}</b>
                  </div>
                ))}
                <label className="form-label">Nama pelanggan</label>
                <input className="customer-input" value={customerName} onChange={e => setCustomerName(e.target.value)} placeholder="Masukkan nama kamu" />

                <label className="form-label">Nomor telepon / WhatsApp</label>
                <input className="customer-input" type="tel" value={customerPhone} onChange={e => setCustomerPhone(e.target.value)} placeholder="08xxxxxxxxxx" />

                <label className="form-label">Jenis pesanan</label>
                <select className="customer-input" value={orderType} onChange={e => setOrderType(e.target.value)}>
                  <option value="pickup">Ambil sendiri</option>
                  <option value="delivery">Antar ke alamat</option>
                </select>

                {orderType === 'delivery' && (
                  <>
                    <label className="form-label">Alamat pengantaran</label>
                    <textarea className="customer-input checkout-textarea" value={deliveryAddress} onChange={e => setDeliveryAddress(e.target.value)} placeholder="Masukkan alamat lengkap" />
                  </>
                )}

                <label className="form-label">Metode pembayaran</label>
                <select className="customer-input" value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)}>
                  <option value="cash">Tunai / Bayar di tempat</option>
                  <option value="transfer">Transfer bank</option>
                  <option value="qris">QRIS</option>
                </select>

                <label className="form-label">Catatan pesanan (opsional)</label>
                <textarea className="customer-input checkout-textarea" value={orderNotes} onChange={e => setOrderNotes(e.target.value)} placeholder="Contoh: pedas dipisah, tanpa sambal" />

                <div className="cart-total"><span>Subtotal</span><strong>{formatRupiah(cartTotal)}</strong></div>
                {orderType === 'delivery' && <div className="cart-total"><span>Biaya antar</span><strong>{formatRupiah(deliveryFee)}</strong></div>}
                <div className="cart-total"><span>Total pembayaran</span><strong>{formatRupiah(checkoutTotal)}</strong></div>
                <button className="primary-button full" onClick={submitOrder}>Buat Pesanan</button>
              </>
            )}
          </div>
        </div>
      )}

      {lastCreatedOrder && (
        <div className="modal-backdrop">
          <div className="cart-modal">
            <div className="panel-heading">
              <div>
                <h3>Pembayaran QRIS</h3>
                <p>Scan QRIS Chicken Lazdano.</p>
              </div>
              <button className="close-button" onClick={() => setLastCreatedOrder(null)}>x</button>
            </div>

            <img
              src="/qris-dana.jpeg"
              alt="QRIS DANA Chicken Lazdano"
              style={{ width: '100%', maxWidth: '320px', display: 'block', margin: '12px auto', objectFit: 'contain' }}
            />

            <p>Nomor pesanan: <strong>{lastCreatedOrder.orderNumber}</strong></p>
            <p>Total pembayaran: <strong>{formatRupiah(lastCreatedOrder.total)}</strong></p>
            <p>Scan QRIS dan masukkan nominal sesuai total pesanan.</p>

            {paymentProofSent ? (
              <p><strong>Bukti terkirim. Menunggu verifikasi admin.</strong></p>
            ) : (
              <>
                <label className="form-label">Upload bukti pembayaran</label>
                <input
                  className="customer-input"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={e => setPaymentProofFile(e.target.files?.[0] || null)}
                />
                <button
                  className="primary-button full"
                  disabled={!paymentProofFile || paymentBusy}
                  onClick={handlePaymentProofUpload}
                >
                  {paymentBusy ? 'Mengirim...' : 'Kirim Bukti Pembayaran'}
                </button>
              </>
            )}

            <button className="primary-button full" onClick={() => setLastCreatedOrder(null)}>
              Tutup
            </button>
          </div>
        </div>
      )}
      {showMenuForm && (
        <div className="modal-backdrop">
          <div className="cart-modal">
            <div className="panel-heading">
              <div>
                <h3>{editingMenu ? 'Edit Menu' : 'Tambah Menu Baru'}</h3>
                <p>Lengkapi informasi produk Chicken Lazdano.</p>
              </div>

              <button
                className="close-button"
                onClick={() => setShowMenuForm(false)}
              >
                x
              </button>
            </div>

            <form onSubmit={saveMenu}>
              <label className="form-label">Nama Menu</label>
              <input
                className="customer-input"
                value={menuForm.name}
                onChange={e => setMenuForm({...menuForm, name: e.target.value})}
                required
              />

              <label className="form-label">Kategori</label>
              <select
                className="customer-input"
                value={menuForm.category}
                onChange={e => setMenuForm({...menuForm, category: e.target.value})}
              >
                <option>Ayam Geprek</option>
                <option>Ayam Crispy</option>
                <option>Paket Hemat</option>
                <option>Snack</option>
                <option>Minuman</option>
              </select>

              <label className="form-label">Harga (Rp)</label>
              <input
                className="customer-input"
                type="number"
                min="0"
                value={menuForm.price}
                onChange={e => setMenuForm({...menuForm, price: e.target.value})}
                required
              />

             <label className="form-label">Upload Foto Menu</label>
<input
  className="customer-input"
  type="file"
  accept="image/jpeg,image/png,image/webp"
  onChange={e => setMenuPhoto(e.target.files?.[0] || null)}
/>

{menuPhoto && (
  <p style={{ fontSize: '13px', marginTop: '5px' }}>
    Foto dipilih: {menuPhoto.name}
  </p>
)}

{!menuPhoto && editingMenu?.image && (
  <p style={{ fontSize: '13px', marginTop: '5px' }}>
    Foto saat ini masih digunakan jika tidak memilih foto baru.
  </p>
)}

              <label className="form-label">Deskripsi</label>
              <textarea
                className="customer-input"
                value={menuForm.description}
                onChange={e => setMenuForm({...menuForm, description: e.target.value})}
              />

              <label className="form-label">
                <input
                  type="checkbox"
                  checked={menuForm.is_active}
                  onChange={e => setMenuForm({...menuForm, is_active: e.target.checked})}
                />
                Menu aktif
              </label>

              <button
                className="primary-button full"
                type="submit"
                disabled={menuSaving}
              >
                {menuSaving ? 'Menyimpan...' : 'Simpan Menu'}
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  )
}

function StatCard({ title, value, change, icon, color }) {
  return (
    <div className="stat-card">
      <div><p>{title}</p><h2>{value}</h2><small>{change}</small></div>
      <div className={`stat-icon ${color}`}>{icon}</div>
    </div>
  )
}



function MenuCard({ menu, onAdd, admin, onEdit, onDelete }) {
  return (
    <div className="food-card">
      <div className="food-image">
        <img src={menu.image} alt={menu.name} />
      </div>

      <div className="food-info">
        <span className="food-category">{menu.category}</span>
        <h3>{menu.name}</h3>
        <p>{menu.desc}</p>

        <div className="food-bottom">
          <strong>{formatRupiah(menu.price)}</strong>

          {!admin && (
            <button onClick={() => onAdd(menu)}>
              + Tambah
            </button>
          )}
        </div>

        {admin && (
          <div className="menu-admin-actions">
            <button onClick={onEdit}>Edit</button>
            <button onClick={onDelete}>Hapus</button>
          </div>
        )}
      </div>
    </div>
  )
}

export default App


function OrderTable({ orders, onStatus, onPaymentStatus, couriers = [], onAssignCourier }) {
  const [proofPreviewUrl, setProofPreviewUrl] = useState(null);
  const [proofLoadingId, setProofLoadingId] = useState(null);

  useEffect(() => {
    return () => {
      if (proofPreviewUrl) URL.revokeObjectURL(proofPreviewUrl);
    };
  }, [proofPreviewUrl]);

  async function handleViewProof(orderId) {
    if (!orderId) {
      alert("ID pesanan tidak tersedia.");
      return;
    }

    setProofLoadingId(orderId);

    try {
      const blob = await getPaymentProofBlob(orderId);
      const newUrl = URL.createObjectURL(blob);
      setProofPreviewUrl(newUrl);
    } catch (error) {
      alert(error.message || "Gagal membuka bukti pembayaran.");
    } finally {
      setProofLoadingId(null);
    }
  }

  return (
    <div className="table-responsive">
      <table className="data-table">
        <thead>
          <tr>
            <th>No. Pesanan</th>
            <th>Pelanggan</th>
            <th>Kontak</th>
            <th>Jenis Pesanan</th>
            <th>Alamat Pengantaran</th>
            <th>Kurir Pengantaran</th>
            <th>Total</th>
            <th>Status Pesanan</th>
            <th>Pembayaran</th>
            <th>Aksi</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order, index) => (
            <tr key={order.databaseId || order.id || index}>
              <td>{order.id || `ORD-${index + 1}`}</td>
              <td>{order.customer || order.customerName || '-'}</td>
              <td>
                {order.customerPhone && order.customerPhone !== '-' ? (
                  <a
                  href={`https://wa.me/${String(order.customerPhone).replace(/\D/g, '').replace(/^0/, '62')}?text=${encodeURIComponent('Halo ' + (order.customer || order.customerName || 'Kak') + ', terkait pesanan ' + (order.id || '-') + ' di Chicken Lazdano. Status pesanan saat ini: ' + (order.status || 'Menunggu') + '. Total pesanan: Rp ' + Number(order.total || 0).toLocaleString('id-ID') + '. Terima kasih.')}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  {order.customerPhone}
                </a>
                ) : '-'}
              </td>
              <td>{order.orderType === 'delivery' ? 'Antar ke alamat' : 'Ambil sendiri'}</td>
              <td>{order.orderType === 'delivery' ? order.deliveryAddress : 'Diambil pelanggan'}</td>
              <td>
                {order.orderType === 'delivery' ? (
                  <select
                    value={order.courierId || ''}
                    disabled={!onAssignCourier || ['Selesai', 'Dibatalkan'].includes(order.status)}
                    onChange={(e) => onAssignCourier(order.id, e.target.value)}
                  >
                    <option value="">Belum ditugaskan</option>
                    {couriers.map((courier) => (
                      <option key={courier.id} value={courier.id}>
                        {courier.name}{courier.phone ? ` - ${courier.phone}` : ''}
                      </option>
                    ))}
                  </select>
                ) : '-'}
              </td>
              <td>Rp {Number(order.total || 0).toLocaleString('id-ID')}</td>
              <td>{order.status || 'Menunggu'}</td>
              <td>
                {order.paymentStatus === 'paid' ? 'Lunas' : 'Belum Lunas'}
                {order.paymentProofUrl && (
                  <div>
                    <button
                      type="button"
                      className="text-button"
                      disabled={proofLoadingId === (order.databaseId || order.id)}
                      onClick={() => handleViewProof(order.databaseId || order.id)}
                    >
                      {proofLoadingId === (order.databaseId || order.id) ? "Memuat..." : "Lihat bukti"}
                    </button>
                  </div>
                )}
              </td>
              <td>
                <select
                  value={order.status || 'Menunggu'}
                  onChange={(e) => onStatus(order.id, e.target.value)}
                >
                  <option value="Menunggu">Menunggu</option>
                  <option value="Diproses">Diproses</option>
                  <option value="Dikirim">Dikirim</option>
                  <option value="Selesai">Selesai</option>
                </select>
                {['Menunggu', 'Diproses'].includes(order.status) && (
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => onStatus(order.id, 'Dibatalkan')}
                    style={{
                      display: 'block',
                      marginTop: '8px',
                      color: '#dc2626',
                      fontWeight: 600,
                    }}
                  >
                    Batalkan Pesanan
                  </button>
                )}
                {order.paymentStatus !== 'paid' && order.paymentProofUrl && (
                  <button
                    type="button"
                    className="primary-button"
                    onClick={() => onPaymentStatus(order.id)}
                  >
                    Konfirmasi Lunas
                  </button>
                )}
              </td>
            </tr>
          ))}
          {orders.length === 0 && (
            <tr><td colSpan="10">Belum ada pesanan.</td></tr>
          )}
        </tbody>
      </table>

      {proofPreviewUrl && (
        <div
          role="presentation"
          onClick={() => setProofPreviewUrl(null)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            background: "rgba(0,0,0,0.78)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Preview bukti pembayaran"
            onClick={(event) => event.stopPropagation()}
            style={{
              background: "#fff",
              borderRadius: "12px",
              padding: "16px",
              maxWidth: "900px",
              maxHeight: "90vh",
              width: "100%",
              overflow: "auto",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
              <strong>Bukti Pembayaran QRIS</strong>
              <button type="button" onClick={() => setProofPreviewUrl(null)}>
                Tutup
              </button>
            </div>
            <img
              src={proofPreviewUrl}
              alt="Bukti pembayaran QRIS"
              style={{ display: "block", maxWidth: "100%", maxHeight: "75vh", margin: "auto" }}
            />
          </div>
        </div>
      )}
    </div>
  )
}

