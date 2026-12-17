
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
  ScrollView,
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
  const [selectedCategory, setSelectedCategory] = useState('All');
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
      console.log('Product loading error:', error);
      Alert.alert('Error', error.message || 'Unable to load products.');
    } finally {
      setLoading(false);
    }
  };

  const categories = [
    'All',
    ...Array.from(
      new Set(
        products
          .map(product => String(product.category || '').trim())
          .filter(category => category.length > 0)
      )
    ).sort((a, b) => a.localeCompare(b)),
  ];

  const getProductPrice = (product: Product) => {
    const dealerPrice = (product as any).dealerPrice;

    if (role === 'dealer' && dealerPrice != null) {
      return Number(dealerPrice);
    }

    return Number(product.price);
  };

  const handleAddToCart = (product: Product) => {
    const result = addToCart({
      ...product,
      price: getProductPrice(product),
    });

    if (result.success) {
      Alert.alert(
        'Added to Cart',
        result.message || 'Product added successfully.'
      );
    } else {
      Alert.alert(
        'Stock Limit Reached',
        result.message || 'Unable to add this product.'
      );
    }
  };

  const filteredProducts = products.filter(product => {
    const matchesSearch = String(product.name || '')
      .toLowerCase()
      .includes(search.toLowerCase().trim());

    const matchesCategory =
      selectedCategory === 'All' ||
      String(product.category || '').trim().toLowerCase() ===
        selectedCategory.toLowerCase();

    return matchesSearch && matchesCategory;
  });

  const renderProduct = ({ item }: { item: Product }) => {
    const stock = Number(item.stock ?? 0);
    const outOfStock = stock <= 0;

    return (
      <View style={styles.productCard}>
        <Image
          source={{
            uri:
              item.image ||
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

          <Text style={outOfStock ? styles.outOfStock : styles.inStock}>
            {outOfStock ? 'Out of Stock' : `${stock} available`}
          </Text>

          {role === 'dealer' &&
            (item as any).dealerPrice != null && (
              <Text style={styles.dealerLabel}>
                Dealer Wholesale Price
              </Text>
            )}

          <View style={styles.actions}>
            <TouchableOpacity
              style={styles.detailsButton}
              onPress={() =>
                navigation.navigate('ProductDetails', {
                  product: item,
                })
              }
            >
              <Text style={styles.detailsText}>Details</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.cartButton,
                outOfStock && styles.disabledButton,
              ]}
              disabled={outOfStock}
              activeOpacity={outOfStock ? 1 : 0.7}
              onPress={() => handleAddToCart(item)}
            >
              <Ionicons
                name="cart-outline"
                size={19}
                color="#FFFFFF"
              />

              <Text style={styles.cartText}>Add to Cart</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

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
          <Text style={styles.tagline}>
            Pure Water. Healthy Life.
          </Text>
        </View>

        <TouchableOpacity
          style={styles.cartIcon}
          onPress={() => navigation.navigate('Cart')}
        >
          <Ionicons
            name="cart-outline"
            size={27}
            color="#FFFFFF"
          />

          {itemCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{itemCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.welcome}>
        <Text style={styles.welcomeTitle}>
          Welcome to AquaCare!
        </Text>
        <Text style={styles.welcomeSubtitle}>
          Find the right water solution for your home.
        </Text>
      </View>

      {role === 'dealer' && (
        <View style={styles.dealerBanner}>
          <Ionicons
            name="business-outline"
            size={20}
            color="#087fba"
          />
          <Text style={styles.dealerBannerText}>
            Dealer account – Wholesale pricing enabled
          </Text>
        </View>
      )}

      <View style={styles.searchBox}>
        <Ionicons
          name="search-outline"
          size={21}
          color="#64748b"
        />
        <TextInput
          style={styles.searchInput}
          placeholder="Search products..."
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <View style={styles.filterSection}>
        <Text style={styles.filterHeading}>
          Browse Categories
        </Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryList}
        >
          {categories.map(category => {
            const isSelected = selectedCategory === category;

            return (
              <TouchableOpacity
                key={category}
                style={[
                  styles.categoryChip,
                  isSelected && styles.selectedCategoryChip,
                ]}
                onPress={() => setSelectedCategory(category)}
                activeOpacity={0.75}
              >
                <Text
                  style={[
                    styles.categoryChipText,
                    isSelected && styles.selectedCategoryText,
                  ]}
                >
                  {category}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <View style={styles.productsHeading}>
        <Text style={styles.sectionTitle}>Our Products</Text>
        <Text style={styles.productCount}>
          {filteredProducts.length} products
        </Text>
      </View>

      {filteredProducts.length === 0 ? (
        <View style={styles.center}>
          <Ionicons
            name="search-outline"
            size={38}
            color="#94a3b8"
          />

          <Text style={styles.emptyText}>No products found.</Text>
          <Text style={styles.emptySubText}>
            Try another category or search.
          </Text>

          <TouchableOpacity
            onPress={() => {
              setSelectedCategory('All');
              setSearch('');
            }}
            style={styles.resetButton}
          >
            <Text style={styles.resetButtonText}>
              Clear Filters
            </Text>
          </TouchableOpacity>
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
    padding: 20,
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

  filterSection: {
    marginTop: 18,
  },

  filterHeading: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#123047',
    marginHorizontal: 16,
    marginBottom: 10,
  },

  categoryList: {
    paddingHorizontal: 15,
    paddingBottom: 5,
    gap: 9,
  },

  categoryChip: {
    paddingHorizontal: 17,
    paddingVertical: 9,
    borderRadius: 22,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#d6e3ec',
  },

  selectedCategoryChip: {
    backgroundColor: '#087fba',
    borderColor: '#087fba',
  },

  categoryChipText: {
    color: '#475569',
    fontSize: 13,
    fontWeight: '600',
  },

  selectedCategoryText: {
    color: '#ffffff',
  },

  productsHeading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: 16,
    marginTop: 10,
    marginBottom: 10,
  },

  sectionTitle: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#123047',
  },

  productCount: {
    fontSize: 12,
    color: '#64748b',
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

  inStock: {
    color: '#16864b',
    fontSize: 11,
    marginTop: 5,
  },

  outOfStock: {
    color: '#dc2626',
    fontSize: 11,
    marginTop: 5,
  },

  dealerLabel: {
    color: '#16864b',
    fontSize: 10,
    marginTop: 3,
  },

  // Buttons stacked vertically for better alignment
  actions: {
    flexDirection: 'column',
    gap: 8,
    marginTop: 12,
    width: '100%',
  },

  detailsButton: {
    width: '100%',
    borderWidth: 1,
    borderColor: '#087fba',
    paddingVertical: 10,
    borderRadius: 7,
    alignItems: 'center',
  },

  detailsText: {
    color: '#087fba',
    fontWeight: '600',
    fontSize: 12,
  },

  cartButton: {
    width: '100%',
    minHeight: 42,
    backgroundColor: '#087fba',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 7,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 7,
  },

  disabledButton: {
    backgroundColor: '#94a3b8',
    opacity: 0.75,
  },

  cartText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 13,
  },

  emptyText: {
    color: '#123047',
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 12,
  },

  emptySubText: {
    color: '#64748b',
    fontSize: 13,
    marginTop: 5,
  },

  resetButton: {
    backgroundColor: '#087fba',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    marginTop: 15,
  },

  resetButtonText: {
    color: '#ffffff',
    fontWeight: '600',
  },
});
