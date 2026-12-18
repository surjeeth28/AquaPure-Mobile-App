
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

import { auth } from '../services/firebase';
import { getProducts } from '../services/productService';
import { placeOrderWithStockDeduction } from '../services/orderService';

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

  const isOutOfStock = (product: DealerProduct) =>
    typeof product.stock === 'number' && product.stock <= 0;

  const selectedItems = products
    .map(product => ({
      product,
      quantity: Math.max(
        0,
        parseInt(quantities[product.id] || '0', 10) || 0
      ),
    }))
    .filter(item => item.quantity > 0);

  const total = selectedItems.reduce(
    (sum, item) => sum + getPrice(item.product) * item.quantity,
    0
  );

  const submitBulkOrder = async () => {
    const user = auth.currentUser;

    if (!user) {
      Alert.alert('Login required', 'Please log in again.');
      return;
    }

    if (selectedItems.length === 0) {
      Alert.alert('No products', 'Please select at least one product.');
      return;
    }

    if (selectedItems.length > 5) {
      Alert.alert(
        'Limit reached',
        'You can order a maximum of 5 different products at once.'
      );
      return;
    }

    const invalidItem = selectedItems.find(
      item =>
        isOutOfStock(item.product) ||
        (typeof item.product.stock === 'number' &&
          item.quantity > item.product.stock)
    );

    if (invalidItem) {
      Alert.alert(
        'Insufficient stock',
        `Available stock for ${invalidItem.product.name} is ${
          invalidItem.product.stock ?? 0
        }.`
      );
      return;
    }

    try {
      setSubmitting(true);

      const orderItems = selectedItems.map(item => ({
        productId: item.product.id,
        name: item.product.name,
        price: getPrice(item.product),
        quantity: item.quantity,
      }));

      const stockItems = selectedItems.map(item => ({
        productId: item.product.id,
        quantity: item.quantity,
      }));

      const orderData = {
        userId: user.uid,
        customerEmail: user.email || '',
        orderType: 'bulk',
        items: orderItems,
        total,
        status: 'Pending',
        paymentMethod: 'Cash on Delivery',
      };

      const result = await placeOrderWithStockDeduction(
        orderData,
        stockItems
      );

      setQuantities({});

      Alert.alert(
        'Success',
        `Your bulk order has been submitted.\nOrder ID: ${result.orderId}`
      );

      await loadProducts();
    } catch (error: any) {
      Alert.alert(
        'Order failed',
        error.message || 'Please try again.'
      );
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
        renderItem={({ item }) => {
          const outOfStock = isOutOfStock(item);

          return (
            <View
              style={[
                styles.card,
                outOfStock && styles.outOfStockCard,
              ]}
            >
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

              <Text
                style={[
                  styles.stock,
                  outOfStock && styles.outOfStockText,
                ]}
              >
                Stock: {item.stock ?? 'Not specified'}
              </Text>

              {outOfStock ? (
                <View style={styles.unavailableBox}>
                  <Text style={styles.unavailableText}>
                    Out of Stock
                  </Text>
                </View>
              ) : (
                <>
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
                </>
              )}
            </View>
          );
        }}
      />

      <View style={styles.footer}>
        <Text style={styles.total}>
          Total: ₹{total.toLocaleString('en-IN')}
        </Text>

        <Text style={styles.itemCount}>
          {selectedItems.length} product types selected
        </Text>

        <TouchableOpacity
          style={[
            styles.button,
            submitting && styles.disabledButton,
          ]}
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
  container: {
    flex: 1,
    backgroundColor: '#f2f8fc',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    backgroundColor: '#087fba',
    padding: 20,
  },
  title: {
    color: '#fff',
    fontSize: 23,
    fontWeight: 'bold',
  },
  subtitle: {
    color: '#e4f5ff',
    marginTop: 6,
  },
  list: {
    padding: 14,
    paddingBottom: 20,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  outOfStockCard: {
    opacity: 0.75,
  },
  productName: {
    color: '#123047',
    fontSize: 17,
    fontWeight: 'bold',
  },
  category: {
    color: '#64748b',
    marginTop: 4,
  },
  price: {
    color: '#087fba',
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 10,
  },
  note: {
    color: '#b7791f',
    fontSize: 12,
    marginTop: 5,
  },
  stock: {
    color: '#16864b',
    marginTop: 7,
  },
  outOfStockText: {
    color: '#dc2626',
  },
  quantityLabel: {
    color: '#123047',
    fontWeight: '600',
    marginTop: 12,
  },
  quantityInput: {
    borderWidth: 1,
    borderColor: '#d6e3ec',
    borderRadius: 8,
    padding: 11,
    marginTop: 6,
    color: '#123047',
  },
  unavailableBox: {
    backgroundColor: '#fee2e2',
    borderRadius: 8,
    padding: 11,
    marginTop: 12,
    alignItems: 'center',
  },
  unavailableText: {
    color: '#b91c1c',
    fontWeight: 'bold',
  },
  footer: {
    backgroundColor: '#fff',
    padding: 16,
    borderTopWidth: 1,
    borderColor: '#d6e3ec',
  },
  total: {
    fontSize: 21,
    fontWeight: 'bold',
    color: '#123047',
  },
  itemCount: {
    color: '#64748b',
    marginTop: 4,
  },
  button: {
    backgroundColor: '#087fba',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 12,
  },
  disabledButton: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  empty: {
    textAlign: 'center',
    marginTop: 30,
    color: '#64748b',
  },
});
