
import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Alert, ActivityIndicator,
} from 'react-native';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../services/firebase';
import { useCart } from '../services/CartContext';

export default function CheckoutScreen({ navigation }: any) {
  const { items, total, clearCart } = useCart();
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);

  const placeOrder = async () => {
    if (!address.trim() || !phone.trim()) {
      Alert.alert('Required', 'Please enter your address and phone number.');
      return;
    }

    if (items.length === 0 || !auth.currentUser) {
      Alert.alert('Error', 'Your cart is empty or you are not logged in.');
      return;
    }

    try {
      setLoading(true);

      await addDoc(collection(db, 'orders'), {
        userId: auth.currentUser.uid,
        customerEmail: auth.currentUser.email,
        items: items.map(item => ({
          productId: item.product.id,
          name: item.product.name,
          price: item.product.price,
          quantity: item.quantity,
        })),
        total,
        address: address.trim(),
        phone: phone.trim(),
        status: 'Pending',
        createdAt: serverTimestamp(),
      });

      clearCart();

      Alert.alert('Order placed!', 'Your AquaCare order was placed successfully.', [
        {
          text: 'View Orders',
          onPress: () => navigation.navigate('Main', { screen: 'Orders' }),
        },
      ]);
    } catch (error: any) {
      Alert.alert('Order failed', error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Checkout</Text>
      <Text style={styles.label}>Delivery Address</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter full address"
        value={address}
        onChangeText={setAddress}
        multiline
      />

      <Text style={styles.label}>Phone Number</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter phone number"
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
      />

      <View style={styles.summary}>
        <Text style={styles.total}>Order Total: ₹{total.toLocaleString('en-IN')}</Text>
        <Text style={styles.note}>Payment method: Cash on Delivery</Text>
      </View>

      <TouchableOpacity
        style={styles.button}
        onPress={placeOrder}
        disabled={loading}
      >
        {loading
          ? <ActivityIndicator color="#fff" />
          : <Text style={styles.buttonText}>Place Order</Text>}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 22, backgroundColor: '#F5F9FD' },
  heading: { fontSize: 27, fontWeight: 'bold', color: '#0756A5', marginBottom: 25 },
  label: { fontWeight: '600', marginBottom: 8, color: '#172B4D' },
  input: { backgroundColor: '#fff', padding: 15, borderRadius: 10, marginBottom: 20, borderWidth: 1, borderColor: '#E2E8F0', minHeight: 50 },
  summary: { backgroundColor: '#fff', padding: 18, borderRadius: 12, marginVertical: 15 },
  total: { fontSize: 20, fontWeight: 'bold', color: '#172B4D' },
  note: { color: '#718096', marginTop: 10 },
  button: { backgroundColor: '#0756A5', padding: 17, borderRadius: 10, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
});
