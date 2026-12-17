
import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Alert,
} from 'react-native';
import { useCart } from './CartContext';

export default function CartScreen({ navigation }: any) {
  const { items, total, updateQuantity, removeFromCart } = useCart();

  const increaseQuantity = (id: string, quantity: number) => {
    const result = updateQuantity(id, quantity + 1);

    if (!result.success) {
      Alert.alert('Stock Limit Reached', result.message || 'No more stock available.');
    }
  };

  if (items.length === 0) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyTitle}>Your cart is empty</Text>
        <TouchableOpacity
          style={styles.button}
          onPress={() => navigation.navigate('Main')}
        >
          <Text style={styles.buttonText}>Continue Shopping</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>My Cart</Text>

      <FlatList
        data={items}
        keyExtractor={item => item.product.id}
        renderItem={({ item }) => {
          const stock = item.product.stock;
          const limit =
            stock === undefined || stock === null
              ? Infinity
              : Number(stock);

          const reachedLimit = item.quantity >= limit;

          return (
            <View style={styles.card}>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{item.product.name}</Text>
                <Text style={styles.price}>
                  ₹{item.product.price.toLocaleString('en-IN')}
                </Text>
                <Text style={styles.quantity}>
                  Quantity: {item.quantity}
                </Text>
                {stock !== undefined && (
                  <Text style={styles.stock}>
                    Available stock: {stock}
                  </Text>
                )}
              </View>

              <View>
                <TouchableOpacity
                  disabled={reachedLimit}
                  onPress={() =>
                    increaseQuantity(item.product.id, item.quantity)
                  }
                >
                  <Text
                    style={[
                      styles.action,
                      reachedLimit && styles.disabledAction,
                    ]}
                  >
                    ＋
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() =>
                    updateQuantity(item.product.id, item.quantity - 1)
                  }
                >
                  <Text style={styles.action}>－</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => removeFromCart(item.product.id)}
                >
                  <Text style={styles.remove}>Remove</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        }}
      />

      <View style={styles.footer}>
        <Text style={styles.total}>
          Total: ₹{total.toLocaleString('en-IN')}
        </Text>
        <TouchableOpacity
          style={styles.button}
          onPress={() => navigation.navigate('Checkout')}
        >
          <Text style={styles.buttonText}>Proceed to Checkout</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F9FD', padding: 18 },
  heading: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#0756A5',
    marginBottom: 18,
  },
  card: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    flexDirection: 'row',
  },
  name: { fontSize: 17, fontWeight: 'bold', color: '#172B4D' },
  price: { color: '#0756A5', fontSize: 16, marginTop: 8 },
  quantity: { color: '#718096', marginTop: 5 },
  stock: { color: '#16864b', marginTop: 5, fontSize: 12 },
  action: { fontSize: 24, color: '#0756A5', textAlign: 'center' },
  disabledAction: { color: '#94a3b8' },
  remove: { color: '#DC2626', marginTop: 8 },
  footer: { paddingVertical: 15 },
  total: { fontSize: 21, fontWeight: 'bold', marginBottom: 15 },
  button: {
    backgroundColor: '#0756A5',
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
  },
  buttonText: { color: '#fff', fontWeight: 'bold' },
  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F9FD',
  },
  emptyTitle: { fontSize: 22, fontWeight: 'bold', marginBottom: 20 },
});
