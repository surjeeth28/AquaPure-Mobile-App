
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ActivityIndicator,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';

import { auth, db } from './src/services/firebase';
import { CartProvider } from './src/screens/CartContext';

import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import HomeScreen from './src/screens/HomeScreen';
import OrdersScreen from './src/screens/OrdersScreen';
import ServiceScreen from './src/screens/ServiceScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import ProductDetailsScreen from './src/screens/ProductDetailsScreen';
import CartScreen from './src/screens/CartScreen';
import CheckoutScreen from './src/screens/CheckoutScreen';
import DealerBulkOrderScreen from './src/screens/DealerBulkOrderScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function MainTabs({ role }: { role: string }) {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: '#087fba',
        tabBarInactiveTintColor: '#94a3b8',
        tabBarIcon: ({ color, size }) => {
          const icons: Record<string, keyof typeof Ionicons.glyphMap> = {
            Home: 'home-outline',
            Orders: 'receipt-outline',
            Service: 'construct-outline',
            Profile: 'person-outline',
            'Dealer Bulk': 'business-outline',
          };

          return (
            <Ionicons
              name={icons[route.name] || 'ellipse-outline'}
              size={size}
              color={color}
            />
          );
        },
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Orders" component={OrdersScreen} />

      {role === 'dealer' && (
        <Tab.Screen
          name="Dealer Bulk"
          component={DealerBulkOrderScreen}
        />
      )}

      <Tab.Screen name="Service" component={ServiceScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

function PendingDealerScreen() {
  return (
    <View style={styles.pendingContainer}>
      <Ionicons name="time-outline" size={75} color="#087fba" />
      <Text style={styles.pendingTitle}>Application Under Review</Text>
      <Text style={styles.pendingText}>
        Your dealer account is awaiting Admin approval.
        You can access dealer features once approved.
      </Text>
      <TouchableOpacity
        style={styles.logoutButton}
        onPress={() => signOut(auth)}
      >
        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>
    </View>
  );
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState('customer');
  const [dealerStatus, setDealerStatus] = useState('approved');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async currentUser => {
      setLoading(true);

      if (!currentUser) {
        setUser(null);
        setRole('customer');
        setDealerStatus('approved');
        setLoading(false);
        return;
      }

      try {
        const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
        const data = userDoc.exists() ? userDoc.data() : {};

        setUser(currentUser);
        setRole(data.role || 'customer');
        setDealerStatus(data.dealerStatus || 'approved');
      } catch (error) {
        console.log('Unable to load account role:', error);
        setUser(currentUser);
        setRole('customer');
        setDealerStatus('approved');
      } finally {
        setLoading(false);
      }
    });

    return unsubscribe;
  }, []);

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#087fba" />
        <Text style={styles.loadingText}>Loading AquaCare...</Text>
      </View>
    );
  }

  return (
    <CartProvider>
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          {!user ? (
            <>
              <Stack.Screen name="Login" component={LoginScreen} />
              <Stack.Screen name="Register" component={RegisterScreen} />
            </>
          ) : role === 'dealer' && dealerStatus !== 'approved' ? (
            <Stack.Screen
              name="DealerPending"
              component={PendingDealerScreen}
            />
          ) : (
            <>
              <Stack.Screen name="Main">
                {() => <MainTabs role={role} />}
              </Stack.Screen>
              <Stack.Screen
                name="ProductDetails"
                component={ProductDetailsScreen}
              />
              <Stack.Screen name="Cart" component={CartScreen} />
              <Stack.Screen name="Checkout" component={CheckoutScreen} />
            </>
          )}
        </Stack.Navigator>
      </NavigationContainer>
    </CartProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  loadingText: { marginTop: 12, color: '#087fba' },
  pendingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
    backgroundColor: '#f2f8fc',
  },
  pendingTitle: {
    fontSize: 23,
    fontWeight: 'bold',
    color: '#123047',
    marginTop: 20,
    textAlign: 'center',
  },
  pendingText: {
    color: '#64748b',
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
    marginTop: 12,
  },
  logoutButton: {
    backgroundColor: '#087fba',
    paddingHorizontal: 40,
    paddingVertical: 14,
    borderRadius: 10,
    marginTop: 30,
  },
  logoutText: { color: '#fff', fontWeight: 'bold' },
});
