import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  Image,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';

import { getProducts } from '../services/productService';
import { useCart, Product } from './CartContext';
import { useAccountRole } from '../services/useAccountRole';

export default function HomeScreen() {
  const navigation = useNavigation<any>();
  const { addToCart, itemCount } = useCart();
  const { role, loadingRole } = useAccountRole();

  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    try {
      setLoading(true);
      const result = await getProducts();
      setProducts(result as Product[]);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Unable to load products.');
    } finally {
      setLoading(false);
    }
  };

  const getProductPrice = (product: Product) => {
    const dealerPrice = (product as any).dealerPrice;

    if (role === 'dealer' && dealerPrice != null) {
      return Number(dealerPrice);
    }

    return Number(product.price);
  };

  const handleAddToCart = (product: Product) => {
    const price = getProductPrice(product);

    addToCart({
      ...product,
      price,
    });

    Alert.alert('Added', `${product.name} added to cart.`);
  };

  const filteredProducts = products.filter(product =>
    product.name.toLowerCase().includes(search.toLowerCase())
  );

  const renderProduct = ({ item }: { item: Product }) => (
    <View style={styles.productCard}>
      <Image
        source={{
          uri: item.image ||
            'https://images.unsplash.com/photo-1548839140-29a749e1cf4d?w=600',
        }}
        style={styles.productImage}
        resizeMode="cover"
      />

      <View style={styles.productContent}>
        <Text style={styles.category}>
          {item.category || 'Water Purifier'}
        </Text>

        <Text style={styles.productName} numberOfLines={2}>
          {item.name}
        </Text>

        <Text style={styles.price}>
          ₹{getProductPrice(item).toLocaleString('en-IN')}
        </Text>

        {role === 'dealer' && (item as any).dealerPrice != null && (
          <Text style={styles.dealerLabel}>
            Dealer Wholesale Price
          </Text>
        )}

        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.detailsButton}
            onPress={() =>
              navigation.navigate('ProductDetails', { product: item })
            }
          >
            <Text style={styles.detailsText}>Details</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.cartButton}
            onPress={() => handleAddToCart(item)}
          >
            <Ionicons name="cart-outline" size={19} color="#fff" />
            <Text style={styles.cartText}>Add</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  if (loading || loadingRole) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#087fba" />
        <Text style={styles.loadingText}>Loading AquaCare...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.brand}>AquaCare</Text>
          <Text style={styles.tagline}>Pure Water. Healthy Life.</Text>
        </View>

        <TouchableOpacity
          style={styles.cartIcon}
          onPress={() => navigation.navigate('Cart')}
        >
          <Ionicons name="cart-outline" size={27} color="#fff" />
          {itemCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{itemCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.welcome}>
        <Text style={styles.welcomeTitle}>Welcome to AquaCare!</Text>
        <Text style={styles.welcomeSubtitle}>
          Find the right water solution for your home.
        </Text>
      </View>

      {role === 'dealer' && (
        <View style={styles.dealerBanner}>
          <Ionicons name="business-outline" size={20} color="#087fba" />
          <Text style={styles.dealerBannerText}>
            Dealer account – Wholesale pricing enabled
          </Text>
        </View>
      )}

      <View style={styles.searchBox}>
        <Ionicons name="search-outline" size={21} color="#64748b" />
        <TextInput
          style={styles.searchInput}
          placeholder="Search products..."
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <Text style={styles.sectionTitle}>Our Products</Text>

      {filteredProducts.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyText}>No products found.</Text>
        </View>
      ) : (
        <FlatList
          data={filteredProducts}
          keyExtractor={item => item.id}
          renderItem={renderProduct}
          numColumns={2}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshing={loading}
          onRefresh={loadProducts}
        />
      )}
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
  loadingText: {
    color: '#087fba',
    marginTop: 10,
  },
  header: {
    backgroundColor: '#087fba',
    padding: 20,
    paddingTop: 35,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brand: {
    color: '#fff',
    fontSize: 25,
    fontWeight: 'bold',
  },
  tagline: {
    color: '#e4f5ff',
    marginTop: 3,
  },
  cartIcon: {
    padding: 8,
  },
  badge: {
    position: 'absolute',
    right: 0,
    top: 0,
    backgroundColor: '#ff5722',
    width: 19,
    height: 19,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: 'bold',
  },
  welcome: {
    padding: 18,
  },
  welcomeTitle: {
    fontSize: 21,
    fontWeight: 'bold',
    color: '#123047',
  },
  welcomeSubtitle: {
    color: '#64748b',
    marginTop: 5,
  },
  dealerBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#e4f5ff',
    marginHorizontal: 15,
    padding: 12,
    borderRadius: 9,
    gap: 8,
  },
  dealerBannerText: {
    color: '#087fba',
    fontWeight: '600',
    flex: 1,
  },
  searchBox: {
    backgroundColor: '#fff',
    marginHorizontal: 15,
    paddingHorizontal: 13,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#d6e3ec',
  },
  searchInput: {
    flex: 1,
    padding: 12,
    color: '#123047',
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#123047',
    margin: 16,
  },
  list: {
    paddingHorizontal: 10,
    paddingBottom: 25,
  },
  row: {
    justifyContent: 'space-between',
  },
  productCard: {
    backgroundColor: '#fff',
    width: '48%',
    borderRadius: 12,
    marginBottom: 14,
    overflow: 'hidden',
    elevation: 2,
  },
  productImage: {
    width: '100%',
    height: 125,
    backgroundColor: '#e4f5ff',
  },
  productContent: {
    padding: 11,
  },
  category: {
    color: '#087fba',
    fontSize: 12,
  },
  productName: {
    color: '#123047',
    fontWeight: 'bold',
    fontSize: 15,
    marginTop: 5,
    minHeight: 38,
  },
  price: {
    color: '#087fba',
    fontSize: 17,
    fontWeight: 'bold',
    marginTop: 7,
  },
  dealerLabel: {
    color: '#16864b',
    fontSize: 10,
    marginTop: 3,
  },
  actions: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 12,
  },
  detailsButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#087fba',
    padding: 9,
    borderRadius: 7,
    alignItems: 'center',
  },
  detailsText: {
    color: '#087fba',
    fontWeight: '600',
    fontSize: 12,
  },
  cartButton: {
    flex: 1,
    backgroundColor: '#087fba',
    padding: 9,
    borderRadius: 7,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 3,
  },
  cartText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 12,
  },
  emptyText: {
    color: '#64748b',
    marginTop: 30,
  },
});
