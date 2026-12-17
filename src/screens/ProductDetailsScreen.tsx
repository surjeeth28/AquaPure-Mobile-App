
import React from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useCart, Product } from './CartContext';
import { useAccountRole } from '../services/useAccountRole';

export default function ProductDetailsScreen({ route, navigation }: any) {
  const { product } = route.params as { product: Product };
  const { addToCart } = useCart();
  const { role, loadingRole } = useAccountRole();

  const dealerPrice = (product as any).dealerPrice;

  const displayPrice =
    role === 'dealer' && dealerPrice != null
      ? Number(dealerPrice)
      : Number(product.price);

  const stock = product.stock;
  const outOfStock = stock !== undefined && Number(stock) <= 0;

  const handleAddToCart = () => {
    const result = addToCart({
      ...product,
      price: displayPrice,
    });

    if (result.success) {
      Alert.alert('Success', result.message || 'Product added to cart.');
    } else {
      Alert.alert('Cannot Add Product', result.message || 'Unable to add product.');
    }
  };

  if (loadingRole) {
    return (
      <View style={styles.center}>
        <Text style={styles.description}>Loading product...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <Image
        source={{
          uri: product.image ||
            'https://images.unsplash.com/photo-1548839140-29a749e1cf4d?w=800',
        }}
        style={styles.image}
        resizeMode="cover"
      />

      <View style={styles.content}>
        <Text style={styles.category}>
          {product.category || 'Water Purifier'}
        </Text>

        <Text style={styles.name}>{product.name}</Text>

        <Text style={styles.price}>
          ₹{displayPrice.toLocaleString('en-IN')}
        </Text>

        {role === 'dealer' && dealerPrice != null && (
          <Text style={styles.dealerLabel}>
            Dealer Wholesale Price
          </Text>
        )}

        <Text style={outOfStock ? styles.outOfStock : styles.stock}>
          {outOfStock
            ? 'Out of Stock'
            : stock === undefined
              ? 'Stock available'
              : `${stock} item(s) available`}
        </Text>

        <Text style={styles.heading}>Product Description</Text>

        <Text style={styles.description}>
          {product.description ||
            'High-quality AquaCare water purification product designed to provide clean and safe drinking water.'}
        </Text>

        <TouchableOpacity
          style={[
            styles.cartButton,
            outOfStock && styles.disabledButton,
          ]}
          onPress={handleAddToCart}
          disabled={outOfStock}
        >
          <Ionicons name="cart-outline" size={22} color="#fff" />
          <Text style={styles.buttonText}>
            {outOfStock ? 'Out of Stock' : 'Add to Cart'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backText}>Continue Shopping</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  image: { width: '100%', height: 300, backgroundColor: '#eef6fb' },
  content: { padding: 20 },
  category: { color: '#1685c5', fontSize: 14, fontWeight: '600' },
  name: {
    fontSize: 25,
    fontWeight: 'bold',
    color: '#123047',
    marginTop: 8,
  },
  price: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#087fba',
    marginTop: 12,
  },
  dealerLabel: { color: '#16864b', marginTop: 5, fontWeight: '600' },
  stock: { color: '#16864b', marginTop: 8, fontWeight: '600' },
  outOfStock: { color: '#dc2626', marginTop: 8, fontWeight: '600' },
  heading: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 25,
    color: '#123047',
  },
  description: {
    fontSize: 15,
    lineHeight: 23,
    color: '#64748b',
    marginTop: 10,
  },
  cartButton: {
    backgroundColor: '#087fba',
    padding: 16,
    borderRadius: 12,
    marginTop: 30,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  disabledButton: { backgroundColor: '#94a3b8' },
  buttonText: { color: '#fff', fontSize: 17, fontWeight: 'bold' },
  backButton: { padding: 15, alignItems: 'center' },
  backText: { color: '#087fba', fontWeight: '600' },
});
