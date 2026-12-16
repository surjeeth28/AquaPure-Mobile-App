
import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Alert
} from 'react-native';

export default function ServiceScreen() {
  const [service, setService] = useState('Repair');
  const [date, setDate] = useState('');

  const services = ['Repair', 'Maintenance', 'Installation'];

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Book a Service</Text>
      <Text style={styles.subtitle}>How can we help you?</Text>

      <Text style={styles.heading}>Select Service</Text>

      {services.map(item => (
        <TouchableOpacity
          key={item}
          style={[styles.option, service === item && styles.selected]}
          onPress={() => setService(item)}
        >
          <Text style={styles.optionText}>{item}</Text>
        </TouchableOpacity>
      ))}

      <Text style={styles.heading}>Preferred Date</Text>
      <TextInput
        style={styles.input}
        placeholder="DD/MM/YYYY"
        value={date}
        onChangeText={setDate}
      />

      <Text style={styles.heading}>Address</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter your address"
      />

      <TouchableOpacity
        style={styles.button}
        onPress={() => Alert.alert('Request Submitted', `${service} service requested!`)}
      >
        <Text style={styles.buttonText}>Book Service</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F9FD', padding: 22, justifyContent: 'center' },
  title: { fontSize: 28, fontWeight: 'bold', color: '#0756A5' },
  subtitle: { color: '#718096', marginTop: 8, marginBottom: 20 },
  heading: { fontSize: 17, fontWeight: 'bold', color: '#172B4D', marginTop: 18, marginBottom: 10 },
  option: { backgroundColor: '#FFFFFF', padding: 14, borderRadius: 10, marginBottom: 8 },
  selected: { borderWidth: 2, borderColor: '#0756A5', backgroundColor: '#E5F3FF' },
  optionText: { color: '#172B4D', fontWeight: '600' },
  input: { backgroundColor: '#FFFFFF', padding: 15, borderRadius: 10, marginTop: 5 },
  button: { backgroundColor: '#0756A5', padding: 17, borderRadius: 12, alignItems: 'center', marginTop: 30 },
  buttonText: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 16 },
});
