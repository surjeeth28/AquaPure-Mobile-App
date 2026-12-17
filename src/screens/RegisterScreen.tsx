
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../services/firebase';

export default function RegisterScreen({ navigation }: any) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [accountType, setAccountType] = useState<'customer' | 'dealer'>('customer');
  const [loading, setLoading] = useState(false);

  const register = async () => {
    if (!name.trim() || !email.trim() || !password.trim()) {
      Alert.alert('Required', 'Please fill in all fields.');
      return;
    }

    if (password.length < 6) {
      Alert.alert('Password', 'Password must contain at least 6 characters.');
      return;
    }

    try {
      setLoading(true);

      const result = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        password,
      );

      await updateProfile(result.user, {
        displayName: name.trim(),
      });

      await setDoc(doc(db, 'users', result.user.uid), {
        name: name.trim(),
        email: email.trim(),
        role: accountType,
        dealerStatus: accountType === 'dealer' ? 'pending' : 'approved',
        createdAt: serverTimestamp(),
      });

      if (accountType === 'dealer') {
        Alert.alert(
          'Application Submitted',
          'Your dealer account is awaiting Admin approval.',
        );
      } else {
        Alert.alert('Success', 'Customer account created successfully.');
      }
    } catch (error: any) {
      Alert.alert('Registration Failed', error.message || 'Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Create AquaCare Account</Text>
      <Text style={styles.subtitle}>Choose your account type</Text>

      <View style={styles.types}>
        <TouchableOpacity
          style={[styles.type, accountType === 'customer' && styles.selected]}
          onPress={() => setAccountType('customer')}
        >
          <Text style={styles.typeText}>Customer</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.type, accountType === 'dealer' && styles.selected]}
          onPress={() => setAccountType('dealer')}
        >
          <Text style={styles.typeText}>Dealer</Text>
        </TouchableOpacity>
      </View>

      <TextInput
        style={styles.input}
        placeholder="Full Name / Business Name"
        value={name}
        onChangeText={setName}
      />

      <TextInput
        style={styles.input}
        placeholder="Email Address"
        keyboardType="email-address"
        autoCapitalize="none"
        value={email}
        onChangeText={setEmail}
      />

      <TextInput
        style={styles.input}
        placeholder="Password (minimum 6 characters)"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      {accountType === 'dealer' && (
        <Text style={styles.note}>
          Dealer access will be enabled after Admin approval.
        </Text>
      )}

      <TouchableOpacity
        style={styles.button}
        onPress={register}
        disabled={loading}
      >
        <Text style={styles.buttonText}>
          {loading ? 'Creating Account...' : 'Create Account'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.navigate('Login')}>
        <Text style={styles.login}>Already registered? Login</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', justifyContent: 'center', padding: 24 },
  title: { fontSize: 25, fontWeight: 'bold', color: '#123047', textAlign: 'center' },
  subtitle: { color: '#64748b', textAlign: 'center', marginTop: 10, marginBottom: 20 },
  types: { flexDirection: 'row', gap: 12, marginBottom: 18 },
  type: { flex: 1, padding: 14, borderWidth: 1, borderColor: '#d6e3ec', borderRadius: 10, alignItems: 'center' },
  selected: { backgroundColor: '#e4f5ff', borderColor: '#087fba' },
  typeText: { color: '#123047', fontWeight: 'bold' },
  input: { borderWidth: 1, borderColor: '#d6e3ec', padding: 14, borderRadius: 10, marginBottom: 14, color: '#123047' },
  note: { color: '#b7791f', marginBottom: 14, lineHeight: 20 },
  button: { backgroundColor: '#087fba', padding: 16, borderRadius: 10, alignItems: 'center', marginTop: 8 },
  buttonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  login: { color: '#087fba', textAlign: 'center', marginTop: 22, fontWeight: '600' },
});
