import { useEffect, useMemo, useState } from 'react';
import api from './api';
import './App.css';

const ORDER_STATUSES = ['Menunggu', 'Diproses', 'Dikirim', 'Selesai', 'Dibatalkan'];
const PAYMENT_LABELS = {
  cash: 'Tunai / Cash',
  bank_transfer: 'Transfer Bank',
  qris: 'QRIS',
};

function formatRupiah(amount) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));
}

export default function App() {
  const [activeTab, setActiveTab] = useState('customer'); // customer | admin | pos | menus | inventory | finance
  const [menus, setMenus] = useState([]);
  const [orders, setOrders] = useState([]);
  const [dashboard, setDashboard] = useState(null);
  const [materials, setMaterials] = useState([]);
  const [hppData, setHppData] = useState(null);
  const [finances, setFinances] = useState(null);
  const [reportPeriod, setReportPeriod] = useState('all');
  const [reportData, setReportData] = useState(null);
  const [reviewsData, setReviewsData] = useState({ average_rating: 0, reviews: [] });

  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [cart, setCart] = useState([]);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryType, setDeliveryType] = useState('delivery');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [notes, setNotes] = useState('');

  // Form POS
  const [posCart, setPosCart] = useState([]);
  const [posCustomer, setPosCustomer] = useState('Pelanggan Kasir');
  const [posPayment, setPosPayment] = useState('cash');
  const [lastReceipt, setLastReceipt] = useState(null);

  // Form Menu Admin
  const [menuForm, setMenuForm] = useState({
    id: null,
    name: '',
    category: 'Ayam',
    price: '',
    description: '',
    is_active: true,
    image: null,
  });

  // Form Bahan Baku & Pengeluaran
  const [materialForm, setMaterialForm] = useState({
    code: '',
    name: '',
    category: 'Protein',
    unit: 'potong',
    initial_stock: '',
    minimum_stock: '',
    unit_cost: '',
  });
  const [expenseForm, setExpenseForm] = useState({
    category: 'Operasional',
    description: '',
    amount: '',
  });

  // Form Rating & Ulasan
  const [reviewForm, setReviewForm] = useState({
    order_id: '',
    customer_name: '',
    rating: 5,
    comment: '',
  });

  const [feedback, setFeedback] = useState(null);
  const [lastOrder, setLastOrder] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function loadCore() {
    try {
      const [mRes, oRes, dRes, revRes] = await Promise.all([
        api.getMenus(),
        api.getOrders(),
        api.getDashboardSummary().catch(() => null),
        api.getReviews().catch(() => null),
      ]);
      setMenus(Array.isArray(mRes?.data) ? mRes.data : []);
      setOrders(Array.isArray(oRes?.data) ? oRes.data : []);
      if (dRes?.data) setDashboard(dRes.data);
      if (revRes?.data) setReviewsData(revRes.data);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  }

  async function loadOperationalModules(period = reportPeriod) {
    try {
      const [matRes, hppRes, finRes, repRes] = await Promise.all([
        api.getRawMaterials().catch(() => null),
        api.getHppSummary().catch(() => null),
        api.getFinances().catch(() => null),
        api.getReports(period).catch(() => null),
      ]);
      if (matRes?.data) setMaterials(Array.isArray(matRes.data) ? matRes.data : []);
      if (hppRes?.data) setHppData(hppRes.data);
      if (finRes?.data) setFinances(finRes.data);
      if (repRes?.data) setReportData(repRes.data);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  }

  useEffect(() => {
    loadCore();
    loadOperationalModules();
  }, []);

  const categories = useMemo(() => {
    const set = new Set(menus.map((m) => m.category || m.kategori).filter(Boolean));
    return ['Semua', ...Array.from(set)];
  }, [menus]);

  const filteredMenus = useMemo(() => {
    if (selectedCategory === 'Semua') return menus;
    return menus.filter((m) => (m.category || m.kategori) === selectedCategory);
  }, [menus, selectedCategory]);

  function addItemToList(setter, menu) {
    setter((prev) => {
      const found = prev.find((i) => i.menu_id === menu.id);
      if (found) {
        return prev.map((i) => (i.menu_id === menu.id ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [...prev, { menu_id: menu.id, name: menu.name, price: Number(menu.price || 0), quantity: 1 }];
    });
  }

  function changeItemQty(setter, menuId, nextQty) {
    if (nextQty <= 0) {
      setter((prev) => prev.filter((i) => i.menu_id !== menuId));
      return;
    }
    setter((prev) => prev.map((i) => (i.menu_id === menuId ? { ...i, quantity: nextQty } : i)));
  }

  const subtotal = useMemo(
    () => cart.reduce((acc, item) => acc + item.price * item.quantity, 0),
    [cart]
  );
  const deliveryFee = cart.length > 0 && deliveryType === 'delivery' ? 10000 : 0;
  const totalAmount = subtotal + deliveryFee;

  async function handleCheckout(e) {
    e.preventDefault();
    setFeedback(null);
    if (cart.length === 0) {
      setFeedback({ type: 'error', text: 'Keranjang masih kosong.' });
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.createOrder({
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim(),
        delivery_type: deliveryType,
        delivery_address: deliveryType === 'delivery' ? deliveryAddress.trim() : null,
        payment_method: paymentMethod,
        notes: notes.trim() || null,
        items: cart.map((i) => ({ menu_id: i.menu_id, quantity: i.quantity })),
      });
      setLastOrder(res.data);
      setCart([]);
      setNotes('');
      setFeedback({ type: 'success', text: `Pesanan ${res.data?.order_number || ''} berhasil dibuat!` });
      await loadCore();
      await loadOperationalModules();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePosSubmit(e) {
    e.preventDefault();
    setFeedback(null);
    if (posCart.length === 0) {
      setFeedback({ type: 'error', text: 'Pilih minimal 1 menu untuk transaksi POS.' });
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.createPosOrder({
        customer_name: posCustomer.trim() || 'Pelanggan Kasir',
        customer_phone: '0800000000',
        delivery_type: 'pos',
        delivery_address: null,
        payment_method: posPayment,
        notes: 'Transaksi POS Kasir',
        items: posCart.map((i) => ({ menu_id: i.menu_id, quantity: i.quantity })),
      });
      setLastReceipt(res.data);
      setPosCart([]);
      setFeedback({ type: 'success', text: `Struk POS ${res.data?.order_number} tersimpan.` });
      await loadCore();
      await loadOperationalModules();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleMenuSave(e) {
    e.preventDefault();
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.append('name', menuForm.name);
      fd.append('category', menuForm.category);
      fd.append('price', String(Number(menuForm.price || 0)));
      fd.append('description', menuForm.description || '');
      fd.append('is_active', menuForm.is_active ? '1' : '0');
      if (menuForm.image) {
        fd.append('image', menuForm.image);
      }

      if (menuForm.id) {
        await api.updateMenu(menuForm.id, fd);
        setFeedback({ type: 'success', text: 'Menu berhasil diperbarui.' });
      } else {
        await api.createMenu(fd);
        setFeedback({ type: 'success', text: 'Menu baru berhasil ditambahkan.' });
      }
      setMenuForm({ id: null, name: '', category: 'Ayam', price: '', description: '', is_active: true, image: null });
      await loadCore();
      await loadOperationalModules();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  }

  async function handleAddMaterial(e) {
    e.preventDefault();
    setFeedback(null);
    try {
      await api.createRawMaterial({
        ...materialForm,
        initial_stock: Number(materialForm.initial_stock || 0),
        minimum_stock: Number(materialForm.minimum_stock || 0),
        unit_cost: Number(materialForm.unit_cost || 0),
      });
      setMaterialForm({ code: '', name: '', category: 'Protein', unit: 'potong', initial_stock: '', minimum_stock: '', unit_cost: '' });
      setFeedback({ type: 'success', text: 'Bahan baku berhasil ditambahkan.' });
      await loadOperationalModules();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  }

  async function handleAddExpense(e) {
    e.preventDefault();
    setFeedback(null);
    try {
      await api.createExpense({
        ...expenseForm,
        amount: Number(expenseForm.amount || 0),
      });
      setExpenseForm({ category: 'Operasional', description: '', amount: '' });
      setFeedback({ type: 'success', text: 'Pengeluaran berhasil dicatat.' });
      await loadCore();
      await loadOperationalModules();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  }

  async function handleReviewSubmit(e) {
    e.preventDefault();
    setFeedback(null);
    try {
      await api.createReview({
        ...reviewForm,
        order_id: reviewForm.order_id ? Number(reviewForm.order_id) : null,
        rating: Number(reviewForm.rating),
      });
      setReviewForm({ order_id: '', customer_name: '', rating: 5, comment: '' });
      setFeedback({ type: 'success', text: 'Rating & ulasan berhasil dikirim.' });
      await loadCore();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  }

  return (
    <div className="clz-app">
      <header className="clz-header">
        <div>
          <h1 className="clz-brand">CHICKEN LAZDANO</h1>
          <p className="clz-subtitle">Sistem Informasi Pemesanan, Kasir POS, Inventaris, Keuangan &amp; Laporan</p>
        </div>
        <nav className="clz-nav">
          {[
            ['customer', 'Pelanggan'],
            ['admin', `Admin (${orders.length})`],
            ['pos', 'Kasir POS'],
            ['menus', 'Menu'],
            ['inventory', 'Stok & HPP'],
            ['finance', 'Keuangan & Laporan'],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`clz-btn ${activeTab === key ? 'clz-btn--primary' : 'clz-btn--ghost'}`}
              onClick={() => setActiveTab(key)}
            >
              {label}
            </button>
          ))}
        </nav>
      </header>

      {feedback && (
        <div className={`clz-alert clz-alert--${feedback.type}`} role="alert">
          {feedback.text}
        </div>
      )}

      {lastOrder && activeTab === 'customer' && (
        <section className="clz-card clz-receipt-banner">
          <strong>Nomor Pesanan: {lastOrder.order_number}</strong> · Status: {lastOrder.status} ·
          Pembayaran: {lastOrder.payment_status} · Total: <strong>{formatRupiah(lastOrder.total_amount)}</strong>
        </section>
      )}

      {activeTab === 'customer' && (
        <>
          <main className="clz-grid-customer">
            <section className="clz-catalog">
              <div className="clz-section-head">
                <h2>Katalog Makanan</h2>
                <div className="clz-categories">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      className={`clz-chip ${selectedCategory === cat ? 'clz-chip--active' : ''}`}
                      onClick={() => setSelectedCategory(cat)}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
              <div className="clz-menu-grid">
                {filteredMenus.map((menu) => (
                  <article key={menu.id} className="clz-card clz-menu-item">
                    {menu.image_url ? <img src={menu.image_url} alt={menu.name} className="clz-menu-img" /> : null}
                    <div className="clz-menu-body">
                      <span className="clz-badge">{menu.category || menu.kategori || 'Menu'}</span>
                      <h3>{menu.name}</h3>
                      {menu.description ? <p className="clz-desc">{menu.description}</p> : null}
                      <div className="clz-menu-footer">
                        <strong className="clz-price">{formatRupiah(menu.price)}</strong>
                        <button type="button" className="clz-btn clz-btn--primary" onClick={() => addItemToList(setCart, menu)}>
                          + Keranjang
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <aside className="clz-card">
              <h2>Keranjang &amp; Checkout</h2>
              {cart.length === 0 ? (
                <p className="clz-muted">Keranjang masih kosong.</p>
              ) : (
                <ul className="clz-cart-list">
                  {cart.map((item) => (
                    <li key={item.menu_id} className="clz-cart-row">
                      <div>
                        <strong>{item.name}</strong>
                        <div className="clz-muted">{formatRupiah(item.price)}</div>
                      </div>
                      <div className="clz-qty-controls">
                        <button type="button" onClick={() => changeItemQty(setCart, item.menu_id, item.quantity - 1)}>-</button>
                        <span>{item.quantity}</span>
                        <button type="button" onClick={() => changeItemQty(setCart, item.menu_id, item.quantity + 1)}>+</button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              <form onSubmit={handleCheckout} className="clz-form">
                <label>
                  Nama Pelanggan
                  <input type="text" value={customerName} onChange={(e) => setCustomerName(e.target.value)} required />
                </label>
                <label>
                  Nomor Telepon
                  <input type="tel" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} required />
                </label>
                <label>
                  Pengiriman / Ambil Sendiri
                  <select value={deliveryType} onChange={(e) => setDeliveryType(e.target.value)}>
                    <option value="delivery">Delivery (Antar)</option>
                    <option value="pickup">Pickup (Ambil Sendiri)</option>
                  </select>
                </label>
                {deliveryType === 'delivery' && (
                  <label>
                    Alamat Pengiriman
                    <textarea rows="2" value={deliveryAddress} onChange={(e) => setDeliveryAddress(e.target.value)} required />
                  </label>
                )}
                <label>
                  Metode Pembayaran
                  <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                    <option value="cash">Tunai / Cash</option>
                    <option value="bank_transfer">Transfer Bank</option>
                    <option value="qris">QRIS</option>
                  </select>
                </label>
                <label>
                  Catatan Pesanan
                  <input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} />
                </label>
                <div className="clz-summary">
                  <div><span>Subtotal</span><span>{formatRupiah(subtotal)}</span></div>
                  <div><span>Biaya Pengiriman</span><span>{formatRupiah(deliveryFee)}</span></div>
                  <div className="clz-summary-total"><strong>Total Pembayaran</strong><strong>{formatRupiah(totalAmount)}</strong></div>
                </div>
                <button type="submit" className="clz-btn clz-btn--primary clz-btn--full" disabled={submitting || cart.length === 0}>
                  {submitting ? 'Memproses...' : 'Buat Pesanan'}
                </button>
              </form>
            </aside>
          </main>

          <section className="clz-card" style={{ marginTop: 20 }}>
            <h2>Rating &amp; Ulasan Pelanggan (Rata-rata: {reviewsData.average_rating} / 5)</h2>
            <form onSubmit={handleReviewSubmit} className="clz-form" style={{ marginBottom: 16 }}>
              <label>
                ID Pesanan (Opsional, untuk pesanan Selesai)
                <input type="number" value={reviewForm.order_id} onChange={(e) => setReviewForm({ ...reviewForm, order_id: e.target.value })} />
              </label>
              <label>
                Nama Anda
                <input type="text" value={reviewForm.customer_name} onChange={(e) => setReviewForm({ ...reviewForm, customer_name: e.target.value })} required />
              </label>
              <label>
                Rating (1 - 5)
                <select value={reviewForm.rating} onChange={(e) => setReviewForm({ ...reviewForm, rating: e.target.value })}>
                  <option value="5">5 - Sangat Memuaskan</option>
                  <option value="4">4 - Memuaskan</option>
                  <option value="3">3 - Cukup</option>
                  <option value="2">2 - Kurang</option>
                  <option value="1">1 - Buruk</option>
                </select>
              </label>
              <label>
                Ulasan
                <textarea rows="2" value={reviewForm.comment} onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })} />
              </label>
              <button type="submit" className="clz-btn clz-btn--primary">Kirim Ulasan</button>
            </form>
            <div className="clz-table-wrap">
              <table className="clz-table">
                <thead><tr><th>Pelanggan</th><th>Rating</th><th>Ulasan</th></tr></thead>
                <tbody>
                  {(reviewsData.reviews || []).map((r) => (
                    <tr key={r.id}>
                      <td><strong>{r.customer_name}</strong></td>
                      <td>{r.rating} / 5</td>
                      <td>{r.comment || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {activeTab === 'admin' && (
        <main className="clz-card">
          <h2>Dashboard Admin &amp; Pesanan</h2>
          {dashboard && (
            <div className="clz-menu-grid" style={{ marginBottom: 20 }}>
              <div className="clz-card"><strong>Total Omzet</strong><div>{formatRupiah(dashboard.total_revenue)}</div></div>
              <div className="clz-card"><strong>Total Pesanan</strong><div>{dashboard.total_orders}</div></div>
              <div className="clz-card"><strong>Total Pengeluaran</strong><div>{formatRupiah(dashboard.total_expenses)}</div></div>
              <div className="clz-card"><strong>Estimasi Keuntungan</strong><div>{formatRupiah(dashboard.estimated_profit)}</div></div>
            </div>
          )}

          <div className="clz-table-wrap">
            <table className="clz-table">
              <thead>
                <tr><th>No. Pesanan</th><th>Pelanggan</th><th>Layanan</th><th>Pembayaran</th><th>Total</th><th>Status</th></tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td><strong>{order.order_number || `#${order.id}`}</strong></td>
                    <td>{order.customer_name}<br /><small className="clz-muted">{order.customer_phone}</small></td>
                    <td>{order.delivery_type}</td>
                    <td>{PAYMENT_LABELS[order.payment_method] || order.payment_method}<br /><small className="clz-muted">{order.payment_status}</small></td>
                    <td><strong>{formatRupiah(order.total_amount)}</strong></td>
                    <td>
                      <select
                        value={order.status}
                        onChange={async (e) => {
                          await api.updateOrderStatus(order.id, e.target.value);
                          await loadCore();
                          await loadOperationalModules();
                        }}
                      >
                        {ORDER_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </main>
      )}

      {activeTab === 'pos' && (
        <main className="clz-grid-customer">
          <section className="clz-card">
            <h2>Pilih Menu Kasir POS</h2>
            <div className="clz-menu-grid">
              {menus.map((m) => (
                <div key={m.id} className="clz-card">
                  <strong>{m.name}</strong>
                  <div className="clz-price">{formatRupiah(m.price)}</div>
                  <button type="button" className="clz-btn clz-btn--primary" style={{ marginTop: 8 }} onClick={() => addItemToList(setPosCart, m)}>
                    + Tambah
                  </button>
                </div>
              ))}
            </div>
          </section>
          <aside className="clz-card">
            <h2>Transaksi Kasir</h2>
            <ul className="clz-cart-list">
              {posCart.map((i) => (
                <li key={i.menu_id} className="clz-cart-row">
                  <span>{i.name} ({i.quantity}x)</span>
                  <strong>{formatRupiah(i.price * i.quantity)}</strong>
                </li>
              ))}
            </ul>
            <form onSubmit={handlePosSubmit} className="clz-form">
              <label>Nama Kasir / Pelanggan<input type="text" value={posCustomer} onChange={(e) => setPosCustomer(e.target.value)} /></label>
              <label>
                Metode Pembayaran
                <select value={posPayment} onChange={(e) => setPosPayment(e.target.value)}>
                  <option value="cash">Tunai</option>
                  <option value="bank_transfer">Transfer Bank</option>
                  <option value="qris">QRIS</option>
                </select>
              </label>
              <div className="clz-summary-total">
                <strong>Total: {formatRupiah(posCart.reduce((s, i) => s + i.price * i.quantity, 0))}</strong>
              </div>
              <button type="submit" className="clz-btn clz-btn--primary clz-btn--full" disabled={submitting || posCart.length === 0}>
                Simpan &amp; Cetak Struk
              </button>
            </form>
            {lastReceipt && (
              <div className="clz-receipt-banner clz-card" style={{ marginTop: 14 }}>
                <strong>STRUK {lastReceipt.order_number}</strong>
                <div>Total: {formatRupiah(lastReceipt.total_amount)}</div>
                <button type="button" className="clz-btn clz-btn--ghost" style={{ marginTop: 8 }} onClick={() => window.print()}>
                  Cetak Struk
                </button>
              </div>
            )}
          </aside>
        </main>
      )}

      {activeTab === 'menus' && (
        <main className="clz-grid-customer">
          <section className="clz-card">
            <h2>Daftar Menu</h2>
            <div className="clz-table-wrap">
              <table className="clz-table">
                <thead><tr><th>Menu</th><th>Kategori</th><th>Harga</th><th>Aksi</th></tr></thead>
                <tbody>
                  {menus.map((m) => (
                    <tr key={m.id}>
                      <td><strong>{m.name}</strong></td>
                      <td>{m.category || m.kategori}</td>
                      <td>{formatRupiah(m.price)}</td>
                      <td>
                        <button
                          type="button"
                          className="clz-btn clz-btn--ghost"
                          onClick={() => setMenuForm({ id: m.id, name: m.name, category: m.category || 'Ayam', price: m.price, description: m.description || '', is_active: Boolean(m.is_active ?? true), image: null })}
                        >
                          Edit
                        </button>{' '}
                        <button
                          type="button"
                          className="clz-btn clz-btn--ghost"
                          onClick={async () => {
                            await api.deleteMenu(m.id);
                            await loadCore();
                          }}
                        >
                          Hapus
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          <aside className="clz-card">
            <h2>{menuForm.id ? 'Edit Menu' : 'Tambah Menu Baru'}</h2>
            <form onSubmit={handleMenuSave} className="clz-form">
              <label>Nama Menu<input type="text" value={menuForm.name} onChange={(e) => setMenuForm({ ...menuForm, name: e.target.value })} required /></label>
              <label>Kategori<input type="text" value={menuForm.category} onChange={(e) => setMenuForm({ ...menuForm, category: e.target.value })} required /></label>
              <label>Harga (Rp)<input type="number" value={menuForm.price} onChange={(e) => setMenuForm({ ...menuForm, price: e.target.value })} required /></label>
              <label>Deskripsi<textarea rows="2" value={menuForm.description} onChange={(e) => setMenuForm({ ...menuForm, description: e.target.value })} /></label>
              <label>Foto Makanan<input type="file" accept="image/*" onChange={(e) => setMenuForm({ ...menuForm, image: e.target.files?.[0] || null })} /></label>
              <button type="submit" className="clz-btn clz-btn--primary">Simpan Menu</button>
            </form>
          </aside>
        </main>
      )}

      {activeTab === 'inventory' && (
        <main className="clz-card">
          <h2>Inventaris Bahan Baku &amp; HPP Produk</h2>
          <form onSubmit={handleAddMaterial} className="clz-form" style={{ marginBottom: 20 }}>
            <label>Kode<input type="text" value={materialForm.code} onChange={(e) => setMaterialForm({ ...materialForm, code: e.target.value })} placeholder="Opsional" /></label>
            <label>Nama Bahan<input type="text" value={materialForm.name} onChange={(e) => setMaterialForm({ ...materialForm, name: e.target.value })} required /></label>
            <label>Kategori<input type="text" value={materialForm.category} onChange={(e) => setMaterialForm({ ...materialForm, category: e.target.value })} required /></label>
            <label>Satuan<input type="text" value={materialForm.unit} onChange={(e) => setMaterialForm({ ...materialForm, unit: e.target.value })} required /></label>
            <label>Stok Awal<input type="number" step="0.01" value={materialForm.initial_stock} onChange={(e) => setMaterialForm({ ...materialForm, initial_stock: e.target.value })} required /></label>
            <label>Batas Minimum<input type="number" step="0.01" value={materialForm.minimum_stock} onChange={(e) => setMaterialForm({ ...materialForm, minimum_stock: e.target.value })} required /></label>
            <label>Harga Satuan (Rp)<input type="number" step="0.01" value={materialForm.unit_cost} onChange={(e) => setMaterialForm({ ...materialForm, unit_cost: e.target.value })} required /></label>
            <button type="submit" className="clz-btn clz-btn--primary">Tambah Bahan Baku</button>
          </form>

          <h3>Stok Bahan Baku</h3>
          <div className="clz-table-wrap" style={{ marginBottom: 20 }}>
            <table className="clz-table">
              <thead><tr><th>Kode</th><th>Nama</th><th>Stok Tersedia</th><th>Min</th><th>Status</th></tr></thead>
              <tbody>
                {materials.map((mat) => (
                  <tr key={mat.id}>
                    <td>{mat.code}</td>
                    <td><strong>{mat.name}</strong></td>
                    <td>{mat.current_stock} {mat.unit}</td>
                    <td>{mat.minimum_stock} {mat.unit}</td>
                    <td>{mat.is_low_stock ? 'Stok Menipis' : 'Aman'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h3>Perhitungan HPP Produk</h3>
          <div className="clz-table-wrap">
            <table className="clz-table">
              <thead><tr><th>Menu</th><th>Harga Jual</th><th>HPP / Item</th><th>Laba Kotor</th><th>Margin</th></tr></thead>
              <tbody>
                {(hppData?.items || []).map((row) => (
                  <tr key={row.menu_id}>
                    <td><strong>{row.menu_name}</strong></td>
                    <td>{formatRupiah(row.selling_price)}</td>
                    <td>{formatRupiah(row.hpp_per_item)}</td>
                    <td>{formatRupiah(row.gross_profit)}</td>
                    <td>{row.margin_percent}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </main>
      )}

      {activeTab === 'finance' && (
        <main className="clz-card">
          <h2>Keuangan &amp; Laporan</h2>
          {finances && (
            <div className="clz-menu-grid" style={{ marginBottom: 20 }}>
              <div className="clz-card"><strong>Pemasukan</strong><div>{formatRupiah(finances.total_income)}</div></div>
              <div className="clz-card"><strong>Pengeluaran</strong><div>{formatRupiah(finances.total_expense)}</div></div>
              <div className="clz-card"><strong>Saldo Bersih</strong><div>{formatRupiah(finances.balance)}</div></div>
            </div>
          )}

          <form onSubmit={handleAddExpense} className="clz-form" style={{ marginBottom: 20 }}>
            <h3>Catat Pengeluaran</h3>
            <label>Kategori<input type="text" value={expenseForm.category} onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value })} required /></label>
            <label>Keterangan<input type="text" value={expenseForm.description} onChange={(e) => setExpenseForm({ ...expenseForm, description: e.target.value })} required /></label>
            <label>Nominal (Rp)<input type="number" value={expenseForm.amount} onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })} required /></label>
            <button type="submit" className="clz-btn clz-btn--primary">Simpan Pengeluaran</button>
          </form>

          <div className="clz-section-head">
            <h3>Laporan Penjualan</h3>
            <div className="clz-categories">
              {['all', 'daily', 'weekly', 'monthly'].map((p) => (
                <button
                  key={p}
                  type="button"
                  className={`clz-chip ${reportPeriod === p ? 'clz-chip--active' : ''}`}
                  onClick={async () => {
                    setReportPeriod(p);
                    await loadOperationalModules(p);
                  }}
                >
                  {p.toUpperCase()}
                </button>
              ))}
              <button type="button" className="clz-btn clz-btn--ghost" onClick={() => window.print()}>
                Cetak / Simpan PDF
              </button>
            </div>
          </div>
          {reportData && (
            <p className="clz-muted">
              Periode: <strong>{reportData.period}</strong> · Pesanan Selesai: <strong>{reportData.completed_orders_count}</strong> · Omzet: <strong>{formatRupiah(reportData.gross_sales)}</strong>
            </p>
          )}
        </main>
      )}
    </div>
  );
}
