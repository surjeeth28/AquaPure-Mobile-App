
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../services/firebase';

const serviceTypes = [
  'Installation',
  'Repair',
  'Maintenance',
  'Filter Replacement',
];

export default function ServiceScreen() {
  const [service, setService] = useState('Installation');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [date, setDate] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);

  const bookService = async () => {
    if (!address.trim() || !phone.trim() || !date.trim()) {
      Alert.alert('Required', 'Please enter address, phone number and preferred date.');
      return;
    }

    if (!/^[0-9]{10}$/.test(phone.trim())) {
      Alert.alert('Invalid phone', 'Enter a valid 10-digit phone number.');
      return;
    }

    try {
      setLoading(true);

      await addDoc(collection(db, 'serviceBookings'), {
        userId: auth.currentUser?.uid,
        customerEmail: auth.currentUser?.email || '',
        serviceType: service,
        address: address.trim(),
        phone: phone.trim(),
        preferredDate: date.trim(),
        description: description.trim(),
        status: 'Pending',
        createdAt: serverTimestamp(),
      });

      Alert.alert('Success', 'Your service request has been submitted.');

      setAddress('');
      setPhone('');
      setDate('');
      setDescription('');
      setService('Installation');
    } catch (error: any) {
      Alert.alert('Booking failed', error.message || 'Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>AquaCare Service</Text>
        <Text style={styles.subtitle}>
          We are here to keep your water purifier running smoothly.
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>Select Service</Text>

        {serviceTypes.map((item) => (
          <TouchableOpacity
            key={item}
            style={[
              styles.option,
              service === item && styles.selectedOption,
            ]}
            onPress={() => setService(item)}
          >
            <Text
              style={[
                styles.optionText,
                service === item && styles.selectedText,
              ]}
            >
              {item}
            </Text>
          </TouchableOpacity>
        ))}

        <Text style={styles.label}>Phone Number</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter 10-digit phone number"
          keyboardType="phone-pad"
          maxLength={10}
          value={phone}
          onChangeText={setPhone}
        />

        <Text style={styles.label}>Service Address</Text>
        <TextInput
          style={[styles.input, styles.multiline]}
          placeholder="Enter complete address"
          multiline
          value={address}
          onChangeText={setAddress}
        />

        <Text style={styles.label}>Preferred Date</Text>
        <TextInput
          style={styles.input}
          placeholder="DD-MM-YYYY"
          value={date}
          onChangeText={setDate}
        />

        <Text style={styles.label}>Additional Details</Text>
        <TextInput
          style={[styles.input, styles.multiline]}
          placeholder="Describe your issue (optional)"
          multiline
          value={description}
          onChangeText={setDescription}
        />

        <TouchableOpacity
          style={styles.button}
          onPress={bookService}
          disabled={loading}
        >
          <Text style={styles.buttonText}>
            {loading ? 'Submitting...' : 'Book Service'}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f2f8fc' },
  header: { backgroundColor: '#087fba', padding: 24 },
  title: { color: '#fff', fontSize: 25, fontWeight: 'bold' },
  subtitle: { color: '#e4f5ff', marginTop: 8, lineHeight: 21 },
  card: {
    backgroundColor: '#fff',
    margin: 16,
    padding: 18,
    borderRadius: 14,
  },
  label: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#123047',
    marginTop: 17,
    marginBottom: 8,
  },
  option: {
    borderWidth: 1,
    borderColor: '#d6e3ec',
    padding: 13,
    borderRadius: 9,
    marginBottom: 8,
  },
  selectedOption: {
    backgroundColor: '#e4f5ff',
    borderColor: '#087fba',
  },
  optionText: { color: '#334155', fontSize: 14 },
  selectedText: { color: '#087fba', fontWeight: 'bold' },
  input: {
    borderWidth: 1,
    borderColor: '#d6e3ec',
    borderRadius: 9,
    padding: 13,
    fontSize: 15,
    color: '#123047',
  },
  multiline: { minHeight: 75, textAlignVertical: 'top' },
  button: {
    backgroundColor: '#087fba',
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 25,
  },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});
