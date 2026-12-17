
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';

import {
  createUserWithEmailAndPassword,
  updateProfile,
} from 'firebase/auth';

import {
  doc,
  setDoc,
  serverTimestamp,
} from 'firebase/firestore';

import { auth, db } from '../services/firebase';

export default function RegisterScreen({ navigation }: any) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [accountType, setAccountType] = useState<'customer' | 'dealer'>('customer');
  const [loading, setLoading] = useState(false);

  const register = async () => {
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    // Required field validation
    if (!cleanName || !cleanEmail || !password) {
      Alert.alert('Required Fields', 'Please fill in all fields.');
      return;
    }

    // Name validation: letters, spaces, apostrophes and hyphens only
    const namePattern = /^[A-Za-z]+(?:[ '-][A-Za-z]+)*$/;

    if (!namePattern.test(cleanName)) {
      Alert.alert(
        'Invalid Name',
        'Name must contain only letters. Numbers and special characters are not allowed.'
      );
      return;
    }

    // Email validation
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(cleanEmail)) {
      Alert.alert('Invalid Email', 'Please enter a valid email address.');
      return;
    }

    // Password validation
    if (password.length < 6) {
      Alert.alert(
        'Weak Password',
        'Password must contain at least 6 characters.'
      );
      return;
    }

    if (loading) return;

    try {
      setLoading(true);

      const result = await createUserWithEmailAndPassword(
        auth,
        cleanEmail,
        password
      );

      await updateProfile(result.user, {
        displayName: cleanName,
      });

      await setDoc(doc(db, 'users', result.user.uid), {
        name: cleanName,
        email: cleanEmail,
        role: accountType,
        dealerStatus: accountType === 'dealer' ? 'pending' : 'approved',
        createdAt: serverTimestamp(),
      });

      if (accountType === 'dealer') {
        Alert.alert(
          'Application Submitted',
          'Your dealer account is awaiting Admin approval.'
        );
      } else {
        Alert.alert(
          'Registration Successful',
          'Customer account created successfully.'
        );
      }

    } catch (error: any) {
      console.log('Registration error:', error?.code, error?.message);

      let message = 'Something went wrong. Please try again.';

      switch (error?.code) {
        case 'auth/email-already-in-use':
          message = 'This email is already registered.';
          break;

        case 'auth/invalid-email':
          message = 'Please enter a valid email address.';
          break;

        case 'auth/weak-password':
          message = 'Password must contain at least 6 characters.';
          break;

        case 'auth/network-request-failed':
          message = 'Please check your internet connection.';
          break;

        case 'permission-denied':
        case 'firestore/permission-denied':
          message = 'Unable to save account details. Please contact Admin.';
          break;
      }

      Alert.alert('Registration Failed', message);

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
          disabled={loading}
        >
          <Text style={styles.typeText}>Customer</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.type, accountType === 'dealer' && styles.selected]}
          onPress={() => setAccountType('dealer')}
          disabled={loading}
        >
          <Text style={styles.typeText}>Dealer</Text>
        </TouchableOpacity>
      </View>

      <TextInput
        style={styles.input}
        placeholder="Full Name / Business Name"
        value={name}
        onChangeText={setName}
        autoCapitalize="words"
        editable={!loading}
      />

      <TextInput
        style={styles.input}
        placeholder="Email Address"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        value={email}
        onChangeText={setEmail}
        editable={!loading}
      />

      <TextInput
        style={styles.input}
        placeholder="Password (minimum 6 characters)"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
        editable={!loading}
      />

      {accountType === 'dealer' && (
        <Text style={styles.note}>
          Dealer access will be enabled after Admin approval.
        </Text>
      )}

      <TouchableOpacity
        style={[styles.button, loading && { opacity: 0.6 }]}
        onPress={register}
        disabled={loading}
      >
        <Text style={styles.buttonText}>
          {loading ? 'Creating Account...' : 'Create Account'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => navigation.navigate('Login')}
        disabled={loading}
      >
        <Text style={styles.login}>Already registered? Login</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    justifyContent: 'center',
    padding: 24,
  },
  title: {
    fontSize: 25,
    fontWeight: 'bold',
    color: '#123047',
    textAlign: 'center',
  },
  subtitle: {
    color: '#64748b',
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 20,
  },
  types: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 18,
  },
  type: {
    flex: 1,
    padding: 14,
    borderWidth: 1,
    borderColor: '#d6e3ec',
    borderRadius: 10,
    alignItems: 'center',
  },
  selected: {
    backgroundColor: '#e4f5ff',
    borderColor: '#087fba',
  },
  typeText: {
    color: '#123047',
    fontWeight: 'bold',
  },
  input: {
    borderWidth: 1,
    borderColor: '#d6e3ec',
    padding: 14,
    borderRadius: 10,
    marginBottom: 14,
    color: '#123047',
  },
  note: {
    color: '#b7791f',
    marginBottom: 14,
    lineHeight: 20,
  },
  button: {
    backgroundColor: '#087fba',
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  login: {
    color: '#087fba',
    textAlign: 'center',
    marginTop: 22,
    fontWeight: '600',
  },
});
