
import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { WebView } from 'react-native-webview';
import * as Location from 'expo-location';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../services/firebase';
import { useCart } from './CartContext';

const MAP_HTML = `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <link rel="stylesheet"
    href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
  <style>
    html, body, #map { height: 100%; width: 100%; margin: 0; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script>
    const map = L.map('map').setView([20.5937, 78.9629], 5);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19
    }).addTo(map);

    let marker;

    function selectLocation(lat, lng) {
      if (marker) map.removeLayer(marker);
      marker = L.marker([lat, lng]).addTo(map);

      window.ReactNativeWebView.postMessage(JSON.stringify({
        latitude: lat,
        longitude: lng
      }));
    }

    map.on('click', function(event) {
      selectLocation(event.latlng.lat, event.latlng.lng);
    });

    window.setMapLocation = function(lat, lng) {
      map.setView([lat, lng], 16);
      selectLocation(lat, lng);
    };

    window.addEventListener('load', function() {
      setTimeout(() => map.invalidateSize(), 300);
    });
  </script>
</body>
</html>
`;

export default function CheckoutScreen({ navigation }: any) {
  const { items, total, clearCart } = useCart();
 const mapRef = useRef<WebView<{}> | null>(null);

  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const [gettingLocation, setGettingLocation] = useState(false);

  useEffect(() => {
    if (mapReady && latitude !== null && longitude !== null) {
      mapRef.current?.injectJavaScript(
        `window.setMapLocation(${latitude}, ${longitude}); true;`
      );
    }
  }, [mapReady, latitude, longitude]);

  const getCurrentLocation = async () => {
    try {
      setGettingLocation(true);

      const permission =
        await Location.requestForegroundPermissionsAsync();

      if (permission.status !== 'granted') {
        Alert.alert(
          'Location permission',
          'Please allow location access to select your delivery location.'
        );
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      setLatitude(location.coords.latitude);
      setLongitude(location.coords.longitude);
    } catch (error: any) {
      Alert.alert(
        'Location error',
        error.message || 'Unable to get your current location.'
      );
    } finally {
      setGettingLocation(false);
    }
  };

  const handleMapMessage = (event: any) => {
    try {
      const location = JSON.parse(event.nativeEvent.data);

      setLatitude(location.latitude);
      setLongitude(location.longitude);
    } catch {
      Alert.alert('Map error', 'Unable to read the selected location.');
    }
  };

  const placeOrder = async () => {
    if (!address.trim() || !phone.trim()) {
      Alert.alert('Required', 'Please enter your address and phone number.');
      return;
    }

    if (items.length === 0 || !auth.currentUser) {
      Alert.alert('Error', 'Your cart is empty or you are not logged in.');
      return;
    }

    if (latitude === null || longitude === null) {
      Alert.alert(
        'Location required',
        'Please select your delivery location on the map or use your current location.'
      );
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
        location: {
          latitude,
          longitude,
        },
        status: 'Pending',
        paymentMethod: 'Cash on Delivery',
        createdAt: serverTimestamp(),
      });

      clearCart();

      Alert.alert(
        'Order placed!',
        'Your AquaCare order was placed successfully.',
        [
          {
            text: 'View Orders',
            onPress: () =>
              navigation.navigate('Main', { screen: 'Orders' }),
          },
        ]
      );
    } catch (error: any) {
      Alert.alert('Order failed', error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.heading}>Checkout</Text>

      <Text style={styles.label}>Delivery Address</Text>

      <TextInput
        style={styles.input}
        placeholder="Enter full delivery address"
        value={address}
        onChangeText={setAddress}
        multiline
      />

      <Text style={styles.label}>Select Delivery Location</Text>

      <TouchableOpacity
        style={styles.locationButton}
        onPress={getCurrentLocation}
        disabled={gettingLocation}
      >
        {gettingLocation ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>
            Use My Current Location
          </Text>
        )}
      </TouchableOpacity>

      <Text style={styles.mapHint}>
        You can also tap anywhere on the map to select your delivery location.
      </Text>

      <View style={styles.mapContainer}>
        <WebView<{}> 
          ref={mapRef}
          source={{ html: MAP_HTML }}
          onMessage={handleMapMessage}
          onLoadEnd={() => setMapReady(true)}
          javaScriptEnabled
          domStorageEnabled
          style={styles.map}
        />
      </View>

      {latitude !== null && longitude !== null && (
        <View style={styles.coordinates}>
          <Text style={styles.coordinateText}>
            Selected latitude: {latitude.toFixed(6)}
          </Text>
          <Text style={styles.coordinateText}>
            Selected longitude: {longitude.toFixed(6)}
          </Text>
        </View>
      )}

      <Text style={styles.label}>Phone Number</Text>

      <TextInput
        style={styles.input}
        placeholder="Enter phone number"
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
      />

      <View style={styles.summary}>
        <Text style={styles.total}>
          Order Total: ₹{total.toLocaleString('en-IN')}
        </Text>
        <Text style={styles.note}>
          Payment method: Cash on Delivery
        </Text>
      </View>

      <TouchableOpacity
        style={styles.button}
        onPress={placeOrder}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Place Order</Text>
        )}
      </TouchableOpacity>

      <View style={{ height: 30 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 22,
    backgroundColor: '#F5F9FD',
  },
  heading: {
    fontSize: 27,
    fontWeight: 'bold',
    color: '#0756A5',
    marginBottom: 25,
  },
  label: {
    fontWeight: '600',
    marginBottom: 8,
    color: '#172B4D',
  },
  input: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 10,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    minHeight: 50,
  },
  locationButton: {
    backgroundColor: '#087E8B',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 12,
  },
  mapHint: {
    color: '#718096',
    marginBottom: 10,
  },
  mapContainer: {
    height: 300,
    overflow: 'hidden',
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  map: {
    flex: 1,
  },
  coordinates: {
    backgroundColor: '#E6F4EA',
    padding: 12,
    borderRadius: 8,
    marginBottom: 18,
  },
  coordinateText: {
    color: '#176B37',
    marginVertical: 3,
  },
  summary: {
    backgroundColor: '#fff',
    padding: 18,
    borderRadius: 12,
    marginVertical: 15,
  },
  total: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#172B4D',
  },
  note: {
    color: '#718096',
    marginTop: 10,
  },
  button: {
    backgroundColor: '#0756A5',
    padding: 17,
    borderRadius: 10,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
});
