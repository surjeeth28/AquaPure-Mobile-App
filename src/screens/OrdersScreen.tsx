
import React, { useEffect, useState } from 'react';
import {
  View, Text, FlatList, StyleSheet, ActivityIndicator,
} from 'react-native';
import { collection, onSnapshot, query, where, orderBy } from 'firebase/firestore';
import { auth, db } from '../services/firebase';

export default function OrdersScreen() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const user = auth.currentUser;

    if (!user) {
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, 'orders'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, snapshot => {
      setOrders(snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      })));
      setLoading(false);
    }, error => {
      console.log('Orders error:', error);
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  if (loading) {
    return <ActivityIndicator size="large" color="#0756A5" style={{ flex: 1 }} />;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>My Orders</Text>

      <FlatList
        data={orders}
        keyExtractor={item => item.id}
        ListEmptyComponent={
          <Text style={styles.empty}>You haven't placed any orders yet.</Text>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.orderId}>Order #{item.id.slice(-6)}</Text>
            <Text style={styles.amount}>₹{item.total?.toLocaleString('en-IN')}</Text>
            <Text style={styles.status}>Status: {item.status}</Text>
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
  container: { flex: 1, backgroundColor: '#F5F9FD', padding: 18 },
  heading: { fontSize: 26, fontWeight: 'bold', color: '#0756A5', marginBottom: 18 },
  card: { backgroundColor: '#fff', padding: 17, borderRadius: 12, marginBottom: 14 },
  orderId: { fontWeight: 'bold', fontSize: 16, color: '#172B4D' },
  amount: { fontSize: 19, fontWeight: 'bold', color: '#0756A5', marginVertical: 8 },
  status: { color: '#16A34A', marginBottom: 8 },
  product: { color: '#718096', marginTop: 4 },
  empty: { textAlign: 'center', marginTop: 50, color: '#718096' },
});
