
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';

import { onAuthStateChanged } from 'firebase/auth';
import {
  collection,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';

import { auth, db } from '../services/firebase';

export default function OrdersScreen() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let unsubscribeOrders: (() => void) | undefined;

    const unsubscribeAuth = onAuthStateChanged(auth, user => {
      // Stop listening to the previous user's orders.
      if (unsubscribeOrders) {
        unsubscribeOrders();
        unsubscribeOrders = undefined;
      }

      setOrders([]);
      setError('');

      if (!user) {
        setLoading(false);
        return;
      }

      console.log('Logged-in UID:', user.uid);

      // Fetch orders belonging to the logged-in user.
      // Sorting is done locally to avoid requiring a composite index.
      const q = query(
        collection(db, 'orders'),
        where('userId', '==', user.uid)
      );

      setLoading(true);

      unsubscribeOrders = onSnapshot(
        q,
        snapshot => {
          const fetchedOrders = snapshot.docs.map(orderDoc => ({
            id: orderDoc.id,
            ...orderDoc.data(),
          }));

          fetchedOrders.sort((a: any, b: any) => {
            const timeA = a.createdAt?.toMillis?.() ?? 0;
            const timeB = b.createdAt?.toMillis?.() ?? 0;
            return timeB - timeA;
          });

          console.log('Orders found:', fetchedOrders.length);

          setOrders(fetchedOrders);
          setError('');
          setLoading(false);
        },
        err => {
          console.log('Orders fetch error:', err.code, err.message);
          setError(err.message);
          setLoading(false);
        }
      );
    });

    return () => {
      unsubscribeAuth();

      if (unsubscribeOrders) {
        unsubscribeOrders();
      }
    };
  }, []);

  if (loading) {
    return (
      <ActivityIndicator
        size="large"
        color="#0756A5"
        style={{ flex: 1 }}
      />
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>My Orders</Text>

      {error !== '' && (
        <Text style={styles.error}>
          Unable to load orders: {error}
        </Text>
      )}

      <FlatList
        data={orders}
        keyExtractor={item => item.id}
        ListEmptyComponent={
          <Text style={styles.empty}>
            {error
              ? 'Please check your connection and try again.'
              : "You haven't placed any orders yet."}
          </Text>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.orderId}>
              Order #{item.id.slice(-6)}
            </Text>

            <Text style={styles.amount}>
              ₹{Number(item.total || 0).toLocaleString('en-IN')}
            </Text>

            <Text style={styles.status}>
              Status: {item.status || 'Pending'}
            </Text>

            {item.items?.map((product: any, index: number) => (
              <Text key={index} style={styles.product}>
                {product.name} × {product.quantity}
              </Text>
            ))}
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F9FD',
    padding: 18,
  },
  heading: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#0756A5',
    marginBottom: 18,
  },
  card: {
    backgroundColor: '#fff',
    padding: 17,
    borderRadius: 12,
    marginBottom: 14,
  },
  orderId: {
    fontWeight: 'bold',
    fontSize: 16,
    color: '#172B4D',
  },
  amount: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#0756A5',
    marginVertical: 8,
  },
  status: {
    color: '#16A34A',
    marginBottom: 8,
  },
  product: {
    color: '#718096',
    marginTop: 4,
  },
  empty: {
    textAlign: 'center',
    marginTop: 50,
    color: '#718096',
  },
  error: {
    color: '#DC2626',
    marginBottom: 12,
  },
});
