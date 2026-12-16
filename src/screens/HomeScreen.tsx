
import React, { useEffect, useState } from 'react';
import {
  View, Text, TextInput, ScrollView, TouchableOpacity,
  StyleSheet, ActivityIndicator, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useNavigation } from '@react-navigation/native';
import { getProducts } from '../services/productService';
import { useCart } from '../services/CartContext';

export default function HomeScreen() {
  const navigation = useNavigation<any>();
  const { addToCart, itemCount } = useCart();

  const [products, setProducts] = useState<any[]>([]);
  const [filtered, setFiltered] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    try {
      const data = await getProducts();
      setProducts(data as any[]);
      setFiltered(data as any[]);
    } catch (error: any) {
      Alert.alert('Products', error.message || 'Unable to load products');
    } finally {
      setLoading(false);
    }
  };

  const searchProducts = (value: string) => {
    setSearch(value);
    setFiltered(
      products.filter(product =>
        product.name?.toLowerCase().includes(value.toLowerCase())
      )
    );
  };

  const handleAdd = (product: any) => {
    addToCart({
      id: product.id,
      name: product.name,
      price: Number(product.price),
      category: product.category,
      description: product.description,
      stock: product.stock,
    });

    Alert.alert('Added to cart', `${product.name} added successfully.`);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.logo}>AquaCare</Text>
          <Text style={styles.tagline}>Pure Water. Healthy Life.</Text>
        </View>

        <TouchableOpacity
          style={styles.cart}
          onPress={() => navigation.navigate('Cart')}
        >
          <Ionicons name="cart-outline" size={27} color="#0756A5" />
          {itemCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{itemCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <TextInput
        style={styles.search}
        placeholder="Search water purifiers, filters..."
        value={search}
        onChangeText={searchProducts}
      />

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.banner}>
          <Text style={styles.bannerTitle}>Pure Water for Every Home</Text>
          <Text style={styles.bannerSubtitle}>
            Explore our water purification solutions.
          </Text>
        </View>

        <Text style={styles.sectionTitle}>Our Products</Text>

        {loading ? (
          <ActivityIndicator size="large" color="#0756A5" />
        ) : filtered.length === 0 ? (
          <Text style={styles.empty}>No products found.</Text>
        ) : (
          <View style={styles.grid}>
            {filtered.map(product => (
              <View style={styles.card} key={product.id}>
                <Image
                  source={{ uri: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=500' }}
                  style={styles.productImage}
                  contentFit="cover"
                />

                <Text style={styles.productName}>{product.name}</Text>
                <Text style={styles.price}>
                  ₹{Number(product.price).toLocaleString('en-IN')}
                </Text>

                <TouchableOpacity
                  style={styles.detailsButton}
                  onPress={() => navigation.navigate('ProductDetails', { product })}
                >
                  <Text style={styles.detailsText}>View Details</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.addButton}
                  onPress={() => handleAdd(product)}
                >
                  <Text style={styles.addText}>Add to Cart</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F9FD', paddingHorizontal: 16, paddingTop: 12 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 },
  logo: { fontSize: 27, fontWeight: 'bold', color: '#0756A5' },
  tagline: { fontSize: 12, color: '#718096' },
  cart: { padding: 10, backgroundColor: '#fff', borderRadius: 12 },
  badge: { position: 'absolute', right: 0, top: 0, backgroundColor: '#DC2626', borderRadius: 10, minWidth: 17, alignItems: 'center' },
  badgeText: { color: '#fff', fontSize: 11, fontWeight: 'bold' },
  search: { backgroundColor: '#fff', padding: 14, borderRadius: 12, marginBottom: 18 },
  banner: { backgroundColor: '#0756A5', padding: 24, borderRadius: 16, marginBottom: 22 },
  bannerTitle: { color: '#fff', fontSize: 22, fontWeight: 'bold' },
  bannerSubtitle: { color: '#E0F2FE', marginTop: 8 },
  sectionTitle: { fontSize: 21, fontWeight: 'bold', color: '#172B4D', marginBottom: 15 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  card: { width: '48%', backgroundColor: '#fff', padding: 10, borderRadius: 13, marginBottom: 15 },
  productImage: { width: '100%', height: 115, borderRadius: 9 },
  productName: { fontWeight: 'bold', color: '#172B4D', marginTop: 10, minHeight: 38 },
  price: { color: '#0756A5', fontWeight: 'bold', fontSize: 17, marginVertical: 8 },
  detailsButton: { borderWidth: 1, borderColor: '#0756A5', padding: 9, borderRadius: 8, alignItems: 'center' },
  detailsText: { color: '#0756A5', fontWeight: '600' },
  addButton: { backgroundColor: '#0756A5', padding: 10, borderRadius: 8, alignItems: 'center', marginTop: 8 },
  addText: { color: '#fff', fontWeight: 'bold' },
  empty: { textAlign: 'center', marginTop: 30, color: '#718096' },
});
