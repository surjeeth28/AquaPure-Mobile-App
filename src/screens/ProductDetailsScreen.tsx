
import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, Alert
} from 'react-native';

export default function ProductDetailsScreen() {
  const [quantity, setQuantity] = useState(1);

  const price = 12999;

  return (
    <View style={styles.container}>
      <View style={styles.image}>
        <Text style={styles.emoji}>💧</Text>
        <Text style={styles.imageText}>AquaCare Premium RO</Text>
      </View>

      <Text style={styles.title}>Aqua RO Water Purifier</Text>
      <Text style={styles.rating}>⭐ 4.8 | Best Seller</Text>
      <Text style={styles.price}>₹{price.toLocaleString('en-IN')}</Text>

      <Text style={styles.description}>
        Advanced multi-stage purification system
        for clean, safe and healthy drinking water.
      </Text>

      <Text style={styles.heading}>Quantity</Text>

      <View style={styles.quantity}>
        <TouchableOpacity onPress={() => setQuantity(Math.max(1, quantity - 1))}>
          <Text style={styles.symbol}>−</Text>
        </TouchableOpacity>

        <Text style={styles.count}>{quantity}</Text>

        <TouchableOpacity onPress={() => setQuantity(quantity + 1)}>
          <Text style={styles.symbol}>+</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.total}>
        Total: ₹{(price * quantity).toLocaleString('en-IN')}
      </Text>

      <TouchableOpacity
        style={styles.button}
        onPress={() => Alert.alert('Added to Cart', 'Product added successfully!')}
      >
        <Text style={styles.buttonText}>Add to Cart</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F9FD', padding: 22, justifyContent: 'center' },
  image: { height: 230, backgroundColor: '#E5F3FF', borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  emoji: { fontSize: 85 },
  imageText: { color: '#0756A5', fontWeight: 'bold' },
  title: { fontSize: 25, fontWeight: 'bold', color: '#172B4D', marginTop: 25 },
  rating: { color: '#718096', marginTop: 10 },
  price: { color: '#0756A5', fontSize: 25, fontWeight: 'bold', marginTop: 15 },
  description: { color: '#718096', fontSize: 15, lineHeight: 23, marginTop: 15 },
  heading: { fontSize: 17, fontWeight: 'bold', marginTop: 25 },
  quantity: { flexDirection: 'row', alignItems: 'center', gap: 25, marginTop: 15 },
  symbol: { fontSize: 25, color: '#0756A5', backgroundColor: '#E5F3FF', paddingHorizontal: 15, borderRadius: 8 },
  count: { fontSize: 20, fontWeight: 'bold' },
  total: { fontSize: 20, fontWeight: 'bold', marginTop: 25, color: '#172B4D' },
  button: { backgroundColor: '#0756A5', padding: 17, borderRadius: 12, alignItems: 'center', marginTop: 25 },
  buttonText: { color: '#FFFFFF', fontSize: 17, fontWeight: 'bold' },
});
