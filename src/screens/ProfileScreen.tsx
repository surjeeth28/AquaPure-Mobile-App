
import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { signOut } from 'firebase/auth';
import { auth } from '../services/firebase';

export default function ProfileScreen() {
  const user = auth.currentUser;

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            try {
              await signOut(auth);
            } catch (error: any) {
              Alert.alert('Error', error.message);
            }
          },
        },
      ],
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Ionicons name="person" size={45} color="#087fba" />
        </View>
        <Text style={styles.name}>
          {user?.displayName || 'AquaCare Customer'}
        </Text>
        <Text style={styles.email}>{user?.email}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Account Information</Text>

        <View style={styles.item}>
          <Ionicons name="person-outline" size={22} color="#087fba" />
          <View style={styles.itemContent}>
            <Text style={styles.label}>Full Name</Text>
            <Text style={styles.value}>
              {user?.displayName || 'Not available'}
            </Text>
          </View>
        </View>

        <View style={styles.item}>
          <Ionicons name="mail-outline" size={22} color="#087fba" />
          <View style={styles.itemContent}>
            <Text style={styles.label}>Email Address</Text>
            <Text style={styles.value}>{user?.email || 'Not available'}</Text>
          </View>
        </View>

        <View style={styles.item}>
          <Ionicons name="shield-checkmark-outline" size={22} color="#087fba" />
          <View style={styles.itemContent}>
            <Text style={styles.label}>Account Status</Text>
            <Text style={styles.value}>
              {user?.emailVerified ? 'Verified' : 'Registered'}
            </Text>
          </View>
        </View>
      </View>

      <TouchableOpacity style={styles.logout} onPress={handleLogout}>
        <Ionicons name="log-out-outline" size={22} color="#fff" />
        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>

      <Text style={styles.footer}>
        AquaCare · Pure Water. Healthy Life.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f2f8fc', padding: 16 },
  header: {
    backgroundColor: '#087fba',
    borderRadius: 16,
    padding: 25,
    alignItems: 'center',
  },
  avatar: {
    backgroundColor: '#fff',
    width: 85,
    height: 85,
    borderRadius: 45,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    color: '#fff',
    fontSize: 22,
    fontWeight: 'bold',
    marginTop: 12,
  },
  email: { color: '#e4f5ff', marginTop: 5 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 18,
    marginTop: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#123047',
    marginBottom: 12,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#edf2f7',
  },
  itemContent: { marginLeft: 14, flex: 1 },
  label: { color: '#64748b', fontSize: 13 },
  value: {
    color: '#123047',
    fontSize: 15,
    fontWeight: '600',
    marginTop: 4,
  },
  logout: {
    backgroundColor: '#dc3545',
    borderRadius: 10,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    marginTop: 25,
  },
  logoutText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  footer: {
    textAlign: 'center',
    color: '#94a3b8',
    marginTop: 25,
  },
});
