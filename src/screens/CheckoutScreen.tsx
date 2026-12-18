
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

import { auth } from '../services/firebase';
import { placeOrderWithStockDeduction } from '../services/orderService';
import { useCart } from './CartContext';

const MAP_HTML = `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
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
  const [resolvingAddress, setResolvingAddress] = useState(false);
  const [mapError, setMapError] = useState(false);

  const updateAddressFromCoordinates = async (
    lat: number,
    lng: number
  ) => {
    try {
      setResolvingAddress(true);

      const results = await Location.reverseGeocodeAsync({
        latitude: lat,
        longitude: lng,
      });

      if (!results || results.length === 0) {
        Alert.alert(
          'Address unavailable',
          'Please enter your delivery address manually.'
        );
        return;
      }

      const result = results[0];

      const addressParts = [
        result.name,
        result.street,
        result.district,
        result.city,
        result.subregion,
        result.region,
        result.postalCode,
        result.country,
      ].filter(
        (part, index, array) =>
          Boolean(part) && array.indexOf(part) === index
      );

      const formattedAddress = addressParts.join(', ');

      if (formattedAddress) {
        setAddress(formattedAddress);
      } else {
        Alert.alert(
          'Address unavailable',
          'Please enter your delivery address manually.'
        );
      }
    } catch (error) {
      console.log('Reverse geocoding error:', error);
      Alert.alert(
        'Address error',
        'Unable to detect address automatically. Please enter it manually.'
      );
    } finally {
      setResolvingAddress(false);
    }
  };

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
          'Location permission denied',
          'You can enter your delivery address manually below.'
        );
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const lat = location.coords.latitude;
      const lng = location.coords.longitude;

      setLatitude(lat);
      setLongitude(lng);

      await updateAddressFromCoordinates(lat, lng);
    } catch (error: any) {
      Alert.alert(
        'Location unavailable',
        'You can enter your delivery address manually.'
      );
    } finally {
      setGettingLocation(false);
    }
  };

  const handleMapMessage = async (event: any) => {
    try {
      const location = JSON.parse(event.nativeEvent.data);

      const lat = Number(location.latitude);
      const lng = Number(location.longitude);

      if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
        return;
      }

      setLatitude(lat);
      setLongitude(lng);

      await updateAddressFromCoordinates(lat, lng);
    } catch {
      Alert.alert('Map error', 'Unable to read selected location.');
    }
  };

  const handlePhoneChange = (value: string) => {
    setPhone(value.replace(/[^0-9]/g, '').slice(0, 10));
  };

  const placeOrder = async () => {
    if (!address.trim()) {
      Alert.alert(
        'Address required',
        'Please enter your complete delivery address.'
      );
      return;
    }

    if (!/^[6-9][0-9]{9}$/.test(phone)) {
      Alert.alert(
        'Invalid phone number',
        'Please enter a valid 10-digit Indian mobile number.'
      );
      return;
    }

    if (items.length === 0 || !auth.currentUser) {
      Alert.alert('Error', 'Your cart is empty or you are not logged in.');
      return;
    }

    if (resolvingAddress) {
      Alert.alert('Please wait', 'Address detection is still in progress.');
      return;
    }

    try {
      setLoading(true);

      const orderData: Record<string, any> = {
        userId: auth.currentUser.uid,
        customerEmail: auth.currentUser.email || '',
        items: items.map(item => ({
          productId: item.product.id,
          name: item.product.name,
          price: item.product.price,
          quantity: item.quantity,
        })),
        total,
        address: address.trim(),
        phone,
        status: 'Pending',
        paymentMethod: 'Cash on Delivery',
      };

      // Save coordinates only when the customer selected a location.
      if (latitude !== null && longitude !== null) {
        orderData.location = {
          latitude,
          longitude,
        };
      }

      const orderItems = items.map(item => ({
        productId: item.product.id,
        quantity: item.quantity,
      }));

      const result = await placeOrderWithStockDeduction(
        orderData,
        orderItems
      );

      clearCart();

      Alert.alert(
        'Order placed!',
        `Your AquaCare order was placed successfully.\nOrder ID: ${result.orderId}`,
        [
          {
            text: 'View Orders',
            onPress: () => {
              navigation.navigate(
                'Main' as never,
                { screen: 'Orders' } as never
              );
            },
          },
        ]
      );
    } catch (error: any) {
      Alert.alert(
        'Order failed',
        error.message || 'Unable to place your order. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.heading}>Checkout</Text>

      <Text style={styles.label}>Delivery Address *</Text>

      <TextInput
        style={styles.input}
        placeholder="Enter house number, street, area, city and PIN code"
        value={address}
        onChangeText={setAddress}
        multiline
        textAlignVertical="top"
      />

      {resolvingAddress && (
        <Text style={styles.addressHint}>
          Detecting delivery address...
        </Text>
      )}

      <Text style={styles.label}>Delivery Location (Optional)</Text>

      <TouchableOpacity
        style={styles.locationButton}
        onPress={getCurrentLocation}
        disabled={gettingLocation || resolvingAddress}
      >
        {gettingLocation ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Use My Current Location</Text>
        )}
      </TouchableOpacity>

      <Text style={styles.mapHint}>
        You can select a location on the map, or skip this step and enter
        your delivery address manually.
      </Text>

      {!mapError && (
        <View style={styles.mapContainer}>
          <WebView
            ref={mapRef}
            source={{ html: MAP_HTML }}
            onMessage={handleMapMessage}
            onLoadEnd={() => setMapReady(true)}
            onError={() => setMapError(true)}
            onHttpError={() => setMapError(true)}
            javaScriptEnabled
            domStorageEnabled
            style={styles.map}
          />
        </View>
      )}

      {mapError && (
        <View style={styles.manualNotice}>
          <Text style={styles.manualNoticeText}>
            Map is currently unavailable. Please enter your delivery address
            manually above. You can still place your order.
          </Text>
        </View>
      )}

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

      <Text style={styles.label}>Phone Number *</Text>

      <TextInput
        style={styles.input}
        placeholder="Enter 10-digit mobile number"
        value={phone}
        onChangeText={handlePhoneChange}
        keyboardType="number-pad"
        maxLength={10}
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
        style={[styles.button, loading && styles.disabledButton]}
        onPress={placeOrder}
        disabled={loading || resolvingAddress}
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
  addressHint: {
    color: '#087E8B',
    marginTop: -12,
    marginBottom: 15,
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
    lineHeight: 20,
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
  manualNotice: {
    backgroundColor: '#FFF7E6',
    padding: 14,
    borderRadius: 10,
    marginBottom: 15,
  },
  manualNoticeText: {
    color: '#8A5A00',
    lineHeight: 20,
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
  disabledButton: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
});
