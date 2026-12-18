
import { useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { auth, db } from './firebase';
import './App.css';

type Dealer = { id: string; name?: string; email?: string; role?: string; dealerStatus?: string };
type Order = {
  id: string; userId?: string; customerEmail?: string; total?: number; status?: string; orderType?: string;
  items?: { name: string; quantity: number; unitPrice?: number; price?: number }[];
};
type ServiceBooking = {
  id: string; userId?: string; customerEmail?: string; serviceType?: string; address?: string;
  phone?: string; preferredDate?: string; description?: string; status?: string;
};
type Product = {
  id: string; name?: string; category?: string; description?: string; price?: number;
  dealerPrice?: number; stock?: number; image?: string; isActive?: boolean;
};
type ProductForm = {
  name: string; category: string; description: string; price: string;
  dealerPrice: string; stock: string; image: string;
};
type Tab = 'dealers' | 'orders' | 'bulk' | 'services' | 'products';

const CLOUD_NAME = 'gdwgi6w5';
const UPLOAD_PRESET = 'aquacare_products';
const emptyProductForm: ProductForm = {
  name: '', category: '', description: '', price: '', dealerPrice: '', stock: '0', image: '',
};

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [activeTab, setActiveTab] = useState<Tab>('dealers');
  const [dealers, setDealers] = useState<Dealer[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [services, setServices] = useState<ServiceBooking[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [productSearch, setProductSearch] = useState('');
  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [productForm, setProductForm] = useState<ProductForm>(emptyProductForm);
  const [productImageFile, setProductImageFile] = useState<File | null>(null);
  const [savingProduct, setSavingProduct] = useState(false);
  const [productMessage, setProductMessage] = useState('');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setIsAdmin(false);
      if (!currentUser) { setLoading(false); return; }
      try {
        const userSnapshot = await getDoc(doc(db, 'users', currentUser.uid));
        if (userSnapshot.exists() && userSnapshot.data().role === 'admin') setIsAdmin(true);
        else { setLoginError('This account does not have admin access.'); await signOut(auth); }
      } catch (error) {
        console.error('Admin verification error:', error);
        setLoginError('Unable to verify admin access.');
        await signOut(auth);
      } finally { setLoading(false); }
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!user || !isAdmin) return;
    const unsubscribeDealers = onSnapshot(collection(db, 'users'), (snapshot) => {
      setDealers(snapshot.docs.map((item) => {
        const data = item.data();
        return { id: item.id, name: data.name, email: data.email, role: data.role, dealerStatus: data.dealerStatus };
      }).filter((item) => item.role === 'dealer'));
    }, (error) => console.error('Dealer loading error:', error));
    const unsubscribeOrders = onSnapshot(collection(db, 'orders'), (snapshot) => {
      setOrders(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as Order));
    }, (error) => console.error('Order loading error:', error));
    const unsubscribeServices = onSnapshot(collection(db, 'serviceBookings'), (snapshot) => {
      setServices(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as ServiceBooking));
    }, (error) => console.error('Service loading error:', error));
    const unsubscribeProducts = onSnapshot(collection(db, 'products'), (snapshot) => {
      setProducts(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as Product));
    }, (error) => {
      console.error('Product loading error:', error);
      setProductMessage('Unable to load products. Check your Firestore read rules.');
    });
    return () => { unsubscribeDealers(); unsubscribeOrders(); unsubscribeServices(); unsubscribeProducts(); };
  }, [user, isAdmin]);

  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setLoginError('');
    try { await signInWithEmailAndPassword(auth, email.trim(), password); }
    catch (error) { console.error('Login error:', error); setLoginError('Login failed. Check your email and password.'); }
  };
  const handleLogout = async () => { await signOut(auth); setUser(null); setIsAdmin(false); };
  const updateDealerStatus = async (dealerId: string, status: 'approved' | 'rejected') => {
    try { await updateDoc(doc(db, 'users', dealerId), { dealerStatus: status }); }
    catch (error) { console.error('Dealer update error:', error); alert('Could not update dealer status.'); }
  };
  const updateOrderStatus = async (orderId: string, status: string) => {
    try { await updateDoc(doc(db, 'orders', orderId), { status }); }
    catch (error) { console.error('Order update error:', error); alert('Could not update order status.'); }
  };
  const updateServiceStatus = async (serviceId: string, status: string) => {
    try { await updateDoc(doc(db, 'serviceBookings', serviceId), { status }); }
    catch (error) { console.error('Service update error:', error); alert('Could not update service status.'); }
  };

  const openNewProductForm = () => {
    setEditingProductId(null); setProductForm(emptyProductForm); setProductImageFile(null);
    setProductMessage(''); setShowProductForm(true);
  };
  const openEditProductForm = (product: Product) => {
    setEditingProductId(product.id);
    setProductForm({
      name: product.name || '', category: product.category || '', description: product.description || '',
      price: product.price == null ? '' : String(product.price),
      dealerPrice: product.dealerPrice == null ? '' : String(product.dealerPrice),
      stock: product.stock == null ? '0' : String(product.stock), image: product.image || '',
    });
    setProductImageFile(null); setProductMessage(''); setShowProductForm(true);
  };
  const setProductField = (field: keyof ProductForm, value: string) => {
    setProductForm((current) => ({ ...current, [field]: value }));
  };
  const uploadProductImage = async (): Promise<string> => {
    if (!productImageFile) return productForm.image.trim();
    if (!productImageFile.type.startsWith('image/')) throw new Error('Choose a valid image file.');
    if (productImageFile.size > 5 * 1024 * 1024) throw new Error('Image must be smaller than 5 MB.');
    const formData = new FormData();
    formData.append('file', productImageFile);
    formData.append('upload_preset', UPLOAD_PRESET);
    const response = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, { method: 'POST', body: formData });
    const result = await response.json();
    if (!response.ok || !result.secure_url) throw new Error(result.error?.message || 'Cloudinary image upload failed.');
    return result.secure_url as string;
  };
  const saveProduct = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setProductMessage('');
    const name = productForm.name.trim();
    const category = productForm.category.trim();
    const price = Number(productForm.price);
    const dealerPrice = Number(productForm.dealerPrice);
    const stock = Number(productForm.stock);
    if (!name) { setProductMessage('Product name is required.'); return; }
    if (!productForm.price.trim() || !Number.isFinite(price) || price <= 0) { setProductMessage('Enter a valid selling price greater than zero.'); return; }
    if (!productForm.stock.trim() || !Number.isInteger(stock) || stock < 0) { setProductMessage('Stock must be a whole number and cannot be negative.'); return; }
    if (productForm.dealerPrice.trim() && (!Number.isFinite(dealerPrice) || dealerPrice <= 0 || dealerPrice >= price)) {
      setProductMessage('Dealer price must be greater than zero and lower than the selling price.'); return;
    }
    setSavingProduct(true);
    try {
      const image = await uploadProductImage();
      const productData: Record<string, unknown> = {
        name, category, description: productForm.description.trim(), price, stock,
        dealerPrice: productForm.dealerPrice.trim() ? dealerPrice : null,
        image, isActive: editingProductId ? (products.find((item) => item.id === editingProductId)?.isActive !== false) : true,
        updatedAt: serverTimestamp(),
      };
      if (editingProductId) await updateDoc(doc(db, 'products', editingProductId), productData);
      else await addDoc(collection(db, 'products'), { ...productData, createdAt: serverTimestamp() });
      setProductMessage(editingProductId ? 'Product updated successfully.' : 'Product added successfully.');
      setShowProductForm(false); setEditingProductId(null); setProductForm(emptyProductForm); setProductImageFile(null);
    } catch (error) {
      console.error('Product save error:', error);
      setProductMessage(error instanceof Error ? error.message : 'Could not save product.');
    } finally { setSavingProduct(false); }
  };
  const toggleProductActive = async (product: Product) => {
    const nextActive = product.isActive === false;
    const confirmed = window.confirm(`${nextActive ? 'Activate' : 'Deactivate'} ${product.name || 'this product'}?`);
    if (!confirmed) return;
    try { await updateDoc(doc(db, 'products', product.id), { isActive: nextActive, updatedAt: serverTimestamp() }); }
    catch (error) { console.error('Product status error:', error); alert('Could not change product status.'); }
  };
  const removeProduct = async (product: Product) => {
    if (!window.confirm(`Permanently delete ${product.name || 'this product'}? This cannot be undone.`)) return;
    try { await deleteDoc(doc(db, 'products', product.id)); }
    catch (error) { console.error('Product delete error:', error); alert('Could not delete product.'); }
  };

  const pendingDealers = dealers.filter((dealer) => dealer.dealerStatus === 'pending');
  const customerOrders = orders.filter((order) => order.orderType !== 'bulk');
  const bulkOrders = orders.filter((order) => order.orderType === 'bulk');
  const filteredProducts = useMemo(() => products.filter((product) =>
    `${product.name || ''} ${product.category || ''}`.toLowerCase().includes(productSearch.toLowerCase().trim())), [products, productSearch]);

  if (loading) return <div className="loading">Loading AquaCare Admin...</div>;
  if (!user || !isAdmin) return (
    <div className="login-page"><form className="login-card" onSubmit={handleLogin}>
      <h1>AquaCare</h1><p>Admin Dashboard</p>
      <input type="email" placeholder="Admin email" value={email} onChange={(event) => setEmail(event.target.value)} required />
      <input type="password" placeholder="Password" value={password} onChange={(event) => setPassword(event.target.value)} required />
      {loginError && <p className="error">{loginError}</p>}<button type="submit">Login</button>
    </form></div>
  );

  return (
    <div className="dashboard">
      <header className="topbar"><div><h1>AquaCare</h1><span>Pure Water. Healthy Life.</span></div>
        <div className="admin-info"><span>{user.email}</span><button onClick={handleLogout}>Logout</button></div>
      </header>
      <main className="dashboard-content">
        <h2>Admin Dashboard</h2>
        <section className="stats-grid">
          <div className="stat-card"><span>Total Dealers</span><strong>{dealers.length}</strong></div>
          <div className="stat-card"><span>Pending Dealers</span><strong>{pendingDealers.length}</strong></div>
          <div className="stat-card"><span>Total Orders</span><strong>{orders.length}</strong></div>
          <div className="stat-card"><span>Products</span><strong>{products.length}</strong></div>
        </section>
        <nav className="tabs">
          <button className={activeTab === 'dealers' ? 'active' : ''} onClick={() => setActiveTab('dealers')}>Dealer Applications</button>
          <button className={activeTab === 'orders' ? 'active' : ''} onClick={() => setActiveTab('orders')}>Customer Orders</button>
          <button className={activeTab === 'bulk' ? 'active' : ''} onClick={() => setActiveTab('bulk')}>Bulk Orders</button>
          <button className={activeTab === 'services' ? 'active' : ''} onClick={() => setActiveTab('services')}>Service Bookings</button>
          <button className={activeTab === 'products' ? 'active' : ''} onClick={() => setActiveTab('products')}>Product Management</button>
        </nav>

        {activeTab === 'dealers' && <section className="panel"><h3>Dealer Applications</h3>
          {dealers.length === 0 ? <p>No dealer applications found.</p> : dealers.map((dealer) => <article className="data-card" key={dealer.id}>
            <div><strong>{dealer.name || 'Dealer'}</strong><p>{dealer.email}</p><span className={`status ${dealer.dealerStatus || ''}`}>{dealer.dealerStatus || 'Unknown'}</span></div>
            {dealer.dealerStatus === 'pending' && <div className="actions"><button className="approve" onClick={() => updateDealerStatus(dealer.id, 'approved')}>Approve</button><button className="reject" onClick={() => updateDealerStatus(dealer.id, 'rejected')}>Reject</button></div>}
          </article>)}</section>}

        {activeTab === 'orders' && <section className="panel"><h3>Customer Orders</h3>
          {customerOrders.length === 0 ? <p>No customer orders found.</p> : customerOrders.map((order) => <article className="data-card" key={order.id}>
            <div><strong>Order #{order.id.slice(0, 8)}</strong><p>{order.customerEmail || order.userId}</p><p>₹{Number(order.total || 0).toLocaleString('en-IN')}</p><p>Status: {order.status || 'Pending'}</p></div>
            <select value={order.status || 'Pending'} onChange={(event) => updateOrderStatus(order.id, event.target.value)}><option>Pending</option><option>Processing</option><option>Shipped</option><option>Delivered</option><option>Cancelled</option></select>
          </article>)}</section>}

        {activeTab === 'bulk' && <section className="panel"><h3>Dealer Bulk Orders</h3>
          {bulkOrders.length === 0 ? <p>No bulk orders found.</p> : bulkOrders.map((order) => <article className="data-card" key={order.id}>
            <div><strong>Bulk Order #{order.id.slice(0, 8)}</strong><p>{order.customerEmail || order.userId}</p><p>₹{Number(order.total || 0).toLocaleString('en-IN')}</p><p>Status: {order.status || 'Pending'}</p>
              {order.items?.map((item, index) => <p key={index}>{item.name} × {item.quantity}</p>)}</div>
            <select value={order.status || 'Pending'} onChange={(event) => updateOrderStatus(order.id, event.target.value)}><option>Pending</option><option>Processing</option><option>Shipped</option><option>Delivered</option><option>Cancelled</option></select>
          </article>)}</section>}

        {activeTab === 'services' && <section className="panel"><h3>Service Bookings</h3>
          {services.length === 0 ? <p>No service bookings found.</p> : services.map((service) => <article className="data-card" key={service.id}>
            <div><strong>{service.serviceType || 'Service Request'}</strong><p>{service.customerEmail || service.userId}</p><p>{service.phone}</p><p>{service.address}</p><p>Preferred date: {service.preferredDate}</p><p>{service.description}</p><p>Status: {service.status || 'Pending'}</p></div>
            <select value={service.status || 'Pending'} onChange={(event) => updateServiceStatus(service.id, event.target.value)}><option>Pending</option><option>Scheduled</option><option>In Progress</option><option>Completed</option><option>Cancelled</option></select>
          </article>)}</section>}

        {activeTab === 'products' && <section className="panel product-management">
          <div className="product-heading"><div><h3>Product Management</h3><p>Manage catalogue details, pricing, images and inventory.</p></div>
            <button className="primary-button" onClick={openNewProductForm}>+ Add Product</button></div>
          {productMessage && <p className="product-message" role="status">{productMessage}</p>}
          <div className="product-toolbar"><input type="search" placeholder="Search products by name or category..." value={productSearch} onChange={(event) => setProductSearch(event.target.value)} />
            <span>{filteredProducts.length} of {products.length} products</span></div>
          {showProductForm && <form className="product-form" onSubmit={saveProduct}>
            <div className="product-form-title"><h4>{editingProductId ? 'Edit Product' : 'Add New Product'}</h4><button type="button" className="close-button" onClick={() => setShowProductForm(false)}>✕</button></div>
            <div className="form-grid">
              <label>Product name *<input value={productForm.name} onChange={(event) => setProductField('name', event.target.value)} placeholder="e.g. AquaPure RO System" required /></label>
              <label>Category *<input value={productForm.category} onChange={(event) => setProductField('category', event.target.value)} placeholder="e.g. Water Purifier" required /></label>
              <label>Selling price (₹) *<input type="number" min="0.01" step="0.01" value={productForm.price} onChange={(event) => setProductField('price', event.target.value)} placeholder="14999" required /></label>
              <label>Dealer price (₹)<input type="number" min="0.01" step="0.01" value={productForm.dealerPrice} onChange={(event) => setProductField('dealerPrice', event.target.value)} placeholder="Optional; must be below selling price" /></label>
              <label>Stock quantity *<input type="number" min="0" step="1" value={productForm.stock} onChange={(event) => setProductField('stock', event.target.value)} required /></label>
              <label>Product image<input type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => setProductImageFile(event.target.files?.[0] || null)} /><small>Cloudinary upload · JPG, PNG or WebP · max 5 MB</small></label>
              <label className="full-width">Description<textarea rows={3} value={productForm.description} onChange={(event) => setProductField('description', event.target.value)} placeholder="Product description and key features" /></label>
            </div>
            {productForm.image && !productImageFile && <div className="current-image"><img src={productForm.image} alt="Current product" /><span>Current product image (choose a file to replace)</span></div>}
            {productMessage && <p className="error product-form-error">{productMessage}</p>}
            <div className="form-actions"><button type="button" className="secondary-button" onClick={() => setShowProductForm(false)}>Cancel</button><button type="submit" className="primary-button" disabled={savingProduct}>{savingProduct ? 'Saving...' : editingProductId ? 'Save Changes' : 'Add Product'}</button></div>
          </form>}
          {filteredProducts.length === 0 ? <p className="empty-products">No products found. Add your first product above.</p> : <div className="product-grid">
            {filteredProducts.map((product) => <article className={`managed-product ${product.isActive === false ? 'inactive-product' : ''}`} key={product.id}>
              <div className="managed-product-image">{product.image ? <img src={product.image} alt={product.name || 'Product'} /> : <span>No image</span>}
                <span className={`product-state ${product.isActive === false ? 'inactive' : 'active'}`}>{product.isActive === false ? 'Inactive' : 'Active'}</span></div>
              <div className="managed-product-body"><div className="managed-product-title"><h4>{product.name || 'Unnamed product'}</h4><span>{product.category || 'Uncategorised'}</span></div>
                <div className="price-lines"><strong>₹{Number(product.price || 0).toLocaleString('en-IN')}</strong><span>Dealer: {product.dealerPrice == null ? 'Not set' : `₹${Number(product.dealerPrice).toLocaleString('en-IN')}`}</span></div>
                <p className={`stock-line ${Number(product.stock || 0) <= 0 ? 'stock-empty' : ''}`}>Stock: {Number(product.stock || 0)}</p>
                <div className="managed-product-actions"><button className="secondary-button" onClick={() => openEditProductForm(product)}>Edit</button><button className="secondary-button" onClick={() => toggleProductActive(product)}>{product.isActive === false ? 'Activate' : 'Deactivate'}</button><button className="danger-button" onClick={() => removeProduct(product)}>Delete</button></div>
              </div>
            </article>)}
          </div>}
        </section>}
      </main>
    </div>
  );
}
