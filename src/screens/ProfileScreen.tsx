
import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';

import { signOut } from 'firebase/auth';
import { auth } from '../services/firebase';

export default function ProfileScreen() {
  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error: any) {
      Alert.alert('Error', error.message);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.logo}>💧 AquaCare</Text>
      <Text style={styles.heading}>My Profile</Text>

      <View style={styles.card}>
        <Text style={styles.avatar}>👤</Text>
        <Text style={styles.email}>
          {auth.currentUser?.email || 'Customer'}
        </Text>
        <Text style={styles.role}>Customer Account</Text>
      </View>

      <TouchableOpacity
        style={styles.button}
        onPress={handleLogout}
      >
        <Text style={styles.buttonText}>Logout</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F9FD',
    padding: 25,
    justifyContent: 'center',
  },
  logo: {
    fontSize: 25,
    fontWeight: 'bold',
    color: '#0756A5',
    textAlign: 'center',
  },
  heading: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#172B4D',
    marginTop: 35,
    marginBottom: 25,
  },
  card: {
    backgroundColor: '#FFFFFF',
    padding: 30,
    borderRadius: 18,
    alignItems: 'center',
  },
  avatar: {
    fontSize: 55,
  },
  email: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#172B4D',
    marginTop: 15,
  },
  role: {
    color: '#718096',
    marginTop: 8,
  },
  button: {
    backgroundColor: '#DC2626',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 30,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
