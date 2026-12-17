
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';

import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../services/firebase';

export default function LoginScreen({ navigation }: any) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const getLoginErrorMessage = (error: any) => {
    switch (error?.code) {
      case 'auth/user-not-found':
        return 'This email is not registered. Please create an account first.';

      case 'auth/wrong-password':
        return 'Incorrect password. Please try again.';

      case 'auth/invalid-credential':
        return 'Invalid email or password. Please check your login details or register first.';

      case 'auth/invalid-email':
        return 'Please enter a valid email address.';

      case 'auth/user-disabled':
        return 'Your account has been disabled. Please contact Admin.';

      case 'auth/too-many-requests':
        return 'Too many failed attempts. Please try again later.';

      case 'auth/network-request-failed':
        return 'Network error. Please check your internet connection.';

      default:
        return 'Unable to login right now. Please try again.';
    }
  };

  const handleLogin = async () => {
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !password) {
      Alert.alert(
        'Missing Details',
        'Please enter your email and password.'
      );
      return;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(cleanEmail)) {
      Alert.alert(
        'Invalid Email',
        'Please enter a valid email address.'
      );
      return;
    }

    if (loading) return;

    try {
      setLoading(true);

      await signInWithEmailAndPassword(
        auth,
        cleanEmail,
        password
      );

      // Firebase Auth state listener handles navigation.

    } catch (error: any) {
      console.log(
        'Login error:',
        error?.code,
        error?.message
      );

      Alert.alert(
        'Login Failed',
        getLoginErrorMessage(error)
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.logo}>AquaCare</Text>

      <Text style={styles.tagline}>
        Pure Water. Healthy Life.
      </Text>

      <Text style={styles.heading}>
        Welcome Back!
      </Text>

      <TextInput
        style={styles.input}
        placeholder="Email Address"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        editable={!loading}
      />

      <TextInput
        style={styles.input}
        placeholder="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        editable={!loading}
      />

      <TouchableOpacity
        style={[
          styles.button,
          loading && styles.disabledButton,
        ]}
        onPress={handleLogin}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>
            Login
          </Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.registerButton}
        onPress={() => navigation.navigate('Register')}
        disabled={loading}
      >
        <Text style={styles.registerText}>
          Don't have an account? Create Account
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 25,
    backgroundColor: '#F5F9FD',
  },

  logo: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#0756A5',
    textAlign: 'center',
  },

  tagline: {
    textAlign: 'center',
    color: '#718096',
    marginBottom: 45,
  },

  heading: {
    fontSize: 25,
    fontWeight: 'bold',
    color: '#172B4D',
    marginBottom: 25,
  },

  input: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 10,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    color: '#172B4D',
  },

  button: {
    backgroundColor: '#0756A5',
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
  },

  disabledButton: {
    opacity: 0.6,
  },

  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },

  registerButton: {
    marginTop: 25,
    alignItems: 'center',
  },

  registerText: {
    color: '#0756A5',
    fontWeight: '600',
  },
});
