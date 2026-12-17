
import { useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';

import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  updateDoc,
} from 'firebase/firestore';

import { auth, db } from './firebase';
import './App.css';

type Dealer = {
  id: string;
  name?: string;
  email?: string;
  role?: string;
  dealerStatus?: string;
};

type Order = {
  id: string;
  userId?: string;
  customerEmail?: string;
  total?: number;
  status?: string;
  orderType?: string;
  items?: {
    name: string;
    quantity: number;
    unitPrice?: number;
  }[];
};

type ServiceBooking = {
  id: string;
  userId?: string;
  customerEmail?: string;
  serviceType?: string;
  address?: string;
  phone?: string;
  preferredDate?: string;
  description?: string;
  status?: string;
};

type Tab = 'dealers' | 'orders' | 'bulk' | 'services';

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

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setIsAdmin(false);

      if (!currentUser) {
        setLoading(false);
        return;
      }

      try {
        const userSnapshot = await getDoc(
          doc(db, 'users', currentUser.uid)
        );

        if (userSnapshot.exists() && userSnapshot.data().role === 'admin') {
          setIsAdmin(true);
        } else {
          setLoginError('This account does not have admin access.');
          await signOut(auth);
        }
      } catch (error) {
        console.error('Admin verification error:', error);
        setLoginError('Unable to verify admin access.');
        await signOut(auth);
      } finally {
        setLoading(false);
      }
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!user || !isAdmin) return;

    const unsubscribeDealers = onSnapshot(
      collection(db, 'users'),
      (snapshot) => {
        const data: Dealer[] = snapshot.docs.map((item) => {
          const userData = item.data();

          return {
            id: item.id,
            name: userData.name,
            email: userData.email,
            role: userData.role,
            dealerStatus: userData.dealerStatus,
          };
        }).filter((item) => item.role === 'dealer');

        setDealers(data);
      },
      (error) => console.error('Dealer loading error:', error)
    );

    const unsubscribeOrders = onSnapshot(
      collection(db, 'orders'),
      (snapshot) => {
        const data: Order[] = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));

        setOrders(data);
      },
      (error) => console.error('Order loading error:', error)
    );

    const unsubscribeServices = onSnapshot(
      collection(db, 'serviceBookings'),
      (snapshot) => {
        const data: ServiceBooking[] = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));

        setServices(data);
      },
      (error) => console.error('Service loading error:', error)
    );

    return () => {
      unsubscribeDealers();
      unsubscribeOrders();
      unsubscribeServices();
    };
  }, [user, isAdmin]);

  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoginError('');

    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (error) {
      console.error('Login error:', error);
      setLoginError('Login failed. Check your email and password.');
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setUser(null);
    setIsAdmin(false);
  };

  const updateDealerStatus = async (
    dealerId: string,
    status: 'approved' | 'rejected'
  ) => {
    try {
      await updateDoc(doc(db, 'users', dealerId), {
        dealerStatus: status,
      });
    } catch (error) {
      console.error('Dealer update error:', error);
      alert('Could not update dealer status.');
    }
  };

  const updateOrderStatus = async (orderId: string, status: string) => {
    try {
      await updateDoc(doc(db, 'orders', orderId), { status });
    } catch (error) {
      console.error('Order update error:', error);
      alert('Could not update order status.');
    }
  };

  const updateServiceStatus = async (serviceId: string, status: string) => {
    try {
      await updateDoc(doc(db, 'serviceBookings', serviceId), { status });
    } catch (error) {
      console.error('Service update error:', error);
      alert('Could not update service status.');
    }
  };

  if (loading) {
    return <div className="loading">Loading AquaCare Admin...</div>;
  }

  if (!user || !isAdmin) {
    return (
      <div className="login-page">
        <form className="login-card" onSubmit={handleLogin}>
          <h1>AquaCare</h1>
          <p>Admin Dashboard</p>

          <input
            type="email"
            placeholder="Admin email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />

          {loginError && <p className="error">{loginError}</p>}

          <button type="submit">Login</button>
        </form>
      </div>
    );
  }

  const pendingDealers = dealers.filter(
    (dealer) => dealer.dealerStatus === 'pending'
  );

  const customerOrders = orders.filter(
    (order) => order.orderType !== 'bulk'
  );

  const bulkOrders = orders.filter(
    (order) => order.orderType === 'bulk'
  );

  return (
    <div className="dashboard">
      <header className="topbar">
        <div>
          <h1>AquaCare</h1>
          <span>Pure Water. Healthy Life.</span>
        </div>

        <div className="admin-info">
          <span>{user.email}</span>
          <button onClick={handleLogout}>Logout</button>
        </div>
      </header>

      <main className="dashboard-content">
        <h2>Admin Dashboard</h2>

        <section className="stats-grid">
          <div className="stat-card">
            <span>Total Dealers</span>
            <strong>{dealers.length}</strong>
          </div>
          <div className="stat-card">
            <span>Pending Dealers</span>
            <strong>{pendingDealers.length}</strong>
          </div>
          <div className="stat-card">
            <span>Total Orders</span>
            <strong>{orders.length}</strong>
          </div>
          <div className="stat-card">
            <span>Service Requests</span>
            <strong>{services.length}</strong>
          </div>
        </section>

        <nav className="tabs">
          <button className={activeTab === 'dealers' ? 'active' : ''} onClick={() => setActiveTab('dealers')}>Dealer Applications</button>
          <button className={activeTab === 'orders' ? 'active' : ''} onClick={() => setActiveTab('orders')}>Customer Orders</button>
          <button className={activeTab === 'bulk' ? 'active' : ''} onClick={() => setActiveTab('bulk')}>Bulk Orders</button>
          <button className={activeTab === 'services' ? 'active' : ''} onClick={() => setActiveTab('services')}>Service Bookings</button>
        </nav>

        {activeTab === 'dealers' && (
          <section className="panel">
            <h3>Dealer Applications</h3>
            {dealers.length === 0 ? <p>No dealer applications found.</p> :
              dealers.map((dealer) => (
                <article className="data-card" key={dealer.id}>
                  <div>
                    <strong>{dealer.name || 'Dealer'}</strong>
                    <p>{dealer.email}</p>
                    <span className={`status ${dealer.dealerStatus || ''}`}>{dealer.dealerStatus || 'Unknown'}</span>
                  </div>
                  {dealer.dealerStatus === 'pending' && (
                    <div className="actions">
                      <button className="approve" onClick={() => updateDealerStatus(dealer.id, 'approved')}>Approve</button>
                      <button className="reject" onClick={() => updateDealerStatus(dealer.id, 'rejected')}>Reject</button>
                    </div>
                  )}
                </article>
              ))
            }
          </section>
        )}

        {activeTab === 'orders' && (
          <section className="panel">
            <h3>Customer Orders</h3>
            {customerOrders.length === 0 ? <p>No customer orders found.</p> :
              customerOrders.map((order) => (
                <article className="data-card" key={order.id}>
                  <div>
                    <strong>Order #{order.id.slice(0, 8)}</strong>
                    <p>{order.customerEmail || order.userId}</p>
                    <p>₹{Number(order.total || 0).toLocaleString('en-IN')}</p>
                    <p>Status: {order.status || 'Pending'}</p>
                  </div>
                  <select value={order.status || 'Pending'} onChange={(event) => updateOrderStatus(order.id, event.target.value)}>
                    <option>Pending</option>
                    <option>Processing</option>
                    <option>Shipped</option>
                    <option>Delivered</option>
                    <option>Cancelled</option>
                  </select>
                </article>
              ))
            }
          </section>
        )}

        {activeTab === 'bulk' && (
          <section className="panel">
            <h3>Dealer Bulk Orders</h3>
            {bulkOrders.length === 0 ? <p>No bulk orders found.</p> :
              bulkOrders.map((order) => (
                <article className="data-card" key={order.id}>
                  <div>
                    <strong>Bulk Order #{order.id.slice(0, 8)}</strong>
                    <p>{order.customerEmail || order.userId}</p>
                    <p>₹{Number(order.total || 0).toLocaleString('en-IN')}</p>
                    <p>Status: {order.status || 'Pending'}</p>
                    {order.items?.map((item, index) => (
                      <p key={index}>{item.name} × {item.quantity}</p>
                    ))}
                  </div>
                  <select value={order.status || 'Pending'} onChange={(event) => updateOrderStatus(order.id, event.target.value)}>
                    <option>Pending</option>
                    <option>Processing</option>
                    <option>Shipped</option>
                    <option>Delivered</option>
                    <option>Cancelled</option>
                  </select>
                </article>
              ))
            }
          </section>
        )}

        {activeTab === 'services' && (
          <section className="panel">
            <h3>Service Bookings</h3>
            {services.length === 0 ? <p>No service bookings found.</p> :
              services.map((service) => (
                <article className="data-card" key={service.id}>
                  <div>
                    <strong>{service.serviceType || 'Service Request'}</strong>
                    <p>{service.customerEmail || service.userId}</p>
                    <p>{service.phone}</p>
                    <p>{service.address}</p>
                    <p>Preferred date: {service.preferredDate}</p>
                    <p>{service.description}</p>
                    <p>Status: {service.status || 'Pending'}</p>
                  </div>
                  <select value={service.status || 'Pending'} onChange={(event) => updateServiceStatus(service.id, event.target.value)}>
                    <option>Pending</option>
                    <option>Scheduled</option>
                    <option>In Progress</option>
                    <option>Completed</option>
                    <option>Cancelled</option>
                  </select>
                </article>
              ))
            }
          </section>
        )}
      </main>
    </div>
  );
}
