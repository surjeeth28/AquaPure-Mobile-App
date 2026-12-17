
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../services/firebase';
import { getProducts } from '../services/productService';

type DealerProduct = {
  id: string;
  name: string;
  price: number;
  dealerPrice?: number;
  stock?: number;
  category?: string;
};

export default function DealerBulkOrderScreen() {
  const [products, setProducts] = useState<DealerProduct[]>([]);
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    try {
      const result = await getProducts();
      setProducts(result as DealerProduct[]);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Unable to load products.');
    } finally {
      setLoading(false);
    }
  };

  const getPrice = (product: DealerProduct) =>
    Number(product.dealerPrice ?? product.price);

  const selectedItems = products
    .map(product => ({
      product,
      quantity: Math.max(0, parseInt(quantities[product.id] || '0', 10) || 0),
    }))
    .filter(item => item.quantity > 0);

  const total = selectedItems.reduce(
    (sum, item) => sum + getPrice(item.product) * item.quantity,
    0
  );

  const submitBulkOrder = async () => {
    if (selectedItems.length === 0) {
      Alert.alert('No products', 'Please select at least one product.');
      return;
    }

    const invalidItem = selectedItems.find(
      item => item.product.stock !== undefined &&
        item.quantity > item.product.stock
    );

    if (invalidItem) {
      Alert.alert(
        'Insufficient stock',
        `Available stock for ${invalidItem.product.name} is ${invalidItem.product.stock}.`
      );
      return;
    }

    try {
      setSubmitting(true);

      await addDoc(collection(db, 'orders'), {
        userId: auth.currentUser?.uid,
        customerEmail: auth.currentUser?.email || '',
        orderType: 'bulk',
        items: selectedItems.map(item => ({
          productId: item.product.id,
          name: item.product.name,
          quantity: item.quantity,
          unitPrice: getPrice(item.product),
          subtotal: getPrice(item.product) * item.quantity,
        })),
        total,
        status: 'Pending',
        paymentMethod: 'Cash on Delivery',
        createdAt: serverTimestamp(),
      });

      setQuantities({});
      Alert.alert('Success', 'Your bulk order has been submitted.');
    } catch (error: any) {
      Alert.alert('Order failed', error.message || 'Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#087fba" />
        <Text>Loading products...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Dealer Bulk Orders</Text>
        <Text style={styles.subtitle}>
          Order products at dealer wholesale prices.
        </Text>
      </View>

      <FlatList
        data={products}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <Text style={styles.empty}>No products available.</Text>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.productName}>{item.name}</Text>
            <Text style={styles.category}>
              {item.category || 'General'}
            </Text>
            <Text style={styles.price}>
              ₹{getPrice(item).toLocaleString('en-IN')} per unit
            </Text>

            {item.dealerPrice == null && (
              <Text style={styles.note}>
                Wholesale price not configured; retail price shown.
              </Text>
            )}

            <Text style={styles.stock}>
              Stock: {item.stock ?? 'Not specified'}
            </Text>

            <Text style={styles.quantityLabel}>Quantity</Text>
            <TextInput
              style={styles.quantityInput}
              keyboardType="number-pad"
              placeholder="Enter quantity"
              value={quantities[item.id] || ''}
              onChangeText={value => {
                const cleaned = value.replace(/[^0-9]/g, '');
                setQuantities(current => ({
                  ...current,
                  [item.id]: cleaned,
                }));
              }}
            />
          </View>
        )}
      />

      <View style={styles.footer}>
        <Text style={styles.total}>
          Total: ₹{total.toLocaleString('en-IN')}
        </Text>
        <Text style={styles.itemCount}>
          {selectedItems.length} product types selected
        </Text>

        <TouchableOpacity
          style={styles.button}
          onPress={submitBulkOrder}
          disabled={submitting}
        >
          <Text style={styles.buttonText}>
            {submitting ? 'Submitting...' : 'Submit Bulk Order'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f2f8fc' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { backgroundColor: '#087fba', padding: 20 },
  title: { color: '#fff', fontSize: 23, fontWeight: 'bold' },
  subtitle: { color: '#e4f5ff', marginTop: 6 },
  list: { padding: 14, paddingBottom: 20 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  productName: { color: '#123047', fontSize: 17, fontWeight: 'bold' },
  category: { color: '#64748b', marginTop: 4 },
  price: { color: '#087fba', fontSize: 18, fontWeight: 'bold', marginTop: 10 },
  note: { color: '#b7791f', fontSize: 12, marginTop: 5 },
  stock: { color: '#16864b', marginTop: 7 },
  quantityLabel: { color: '#123047', fontWeight: '600', marginTop: 12 },
  quantityInput: {
    borderWidth: 1,
    borderColor: '#d6e3ec',
    borderRadius: 8,
    padding: 11,
    marginTop: 6,
    color: '#123047',
  },
  footer: {
    backgroundColor: '#fff',
    padding: 16,
    borderTopWidth: 1,
    borderColor: '#d6e3ec',
  },
  total: { fontSize: 21, fontWeight: 'bold', color: '#123047' },
  itemCount: { color: '#64748b', marginTop: 4 },
  button: {
    backgroundColor: '#087fba',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 12,
  },
  buttonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  empty: { textAlign: 'center', marginTop: 30, color: '#64748b' },
});
