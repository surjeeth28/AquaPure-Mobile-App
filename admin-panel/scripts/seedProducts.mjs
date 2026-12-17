
import { initializeApp } from 'firebase/app';
import {
  getFirestore,
  doc,
  setDoc,
} from 'firebase/firestore';
import {
  getAuth,
  signInWithEmailAndPassword,
} from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyD4spnt9FInCa7gcULCtP8OkK4caP3vvYA",
  authDomain: "aquacare-c6429.firebaseapp.com",
  projectId: "aquacare-c6429",
  storageBucket: "aquacare-c6429.firebasestorage.app",
  messagingSenderId: "719564465921",
  appId: "1:719564465921:web:c3c126330f3e47d491dd00"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

const products = [
  ['Aqua RO Supreme', 'Purifiers', 15999, 13000],
  ['Aqua RO Classic', 'Purifiers', 12999, 10500],
  ['Aqua RO Premium', 'Purifiers', 18999, 15500],
  ['Aqua Smart RO', 'Purifiers', 17499, 14500],
  ['Aqua Compact RO', 'Purifiers', 9999, 8200],
  ['Aqua UV Shield', 'Purifiers', 8999, 7400],
  ['Aqua UV Plus', 'Purifiers', 10999, 9000],
  ['Aqua UF Pure', 'Purifiers', 6999, 5700],
  ['Aqua RO UV Combo', 'Purifiers', 19999, 16500],
  ['Aqua Alkaline RO', 'Purifiers', 21999, 18200],

  ['Aqua Tabletop Dispenser', 'Dispensers', 4999, 4100],
  ['Aqua Hot Cold Dispenser', 'Dispensers', 8999, 7400],
  ['Aqua Bottom Load Dispenser', 'Dispensers', 11999, 9900],
  ['Aqua Stainless Dispenser', 'Dispensers', 6999, 5700],
  ['Aqua Office Dispenser', 'Dispensers', 9999, 8200],

  ['Aqua Booster Pump 75 GPD', 'Pumps', 1499, 1150],
  ['Aqua Booster Pump 100 GPD', 'Pumps', 1899, 1500],
  ['Aqua Pressure Pump', 'Pumps', 2499, 2000],
  ['Aqua Adapter Pump', 'Pumps', 1299, 1000],
  ['Aqua Pump Kit', 'Pumps', 2999, 2450],

  ['Aqua RO Membrane 75 GPD', 'Membranes', 1999, 1600],
  ['Aqua RO Membrane 100 GPD', 'Membranes', 2499, 2050],
  ['Aqua RO Membrane 150 GPD', 'Membranes', 3499, 2900],
  ['Aqua Commercial Membrane', 'Membranes', 5999, 5000],
  ['Aqua Membrane Housing', 'Membranes', 699, 550],

  ['Aqua Sediment Filter', 'Filters', 299, 220],
  ['Aqua Carbon Filter', 'Filters', 399, 300],
  ['Aqua Pre Filter', 'Filters', 599, 450],
  ['Aqua Post Carbon Filter', 'Filters', 499, 380],
  ['Aqua Inline Filter', 'Filters', 699, 550],
  ['Aqua UF Cartridge', 'Filters', 799, 620],
  ['Aqua Alkaline Cartridge', 'Filters', 999, 800],
  ['Aqua Mineral Cartridge', 'Filters', 899, 720],
  ['Aqua Spun Filter 10 Inch', 'Filters', 249, 180],
  ['Aqua Activated Carbon Block', 'Filters', 549, 420],

  ['Aqua Solenoid Valve', 'Spare Parts', 499, 380],
  ['Aqua Float Valve', 'Spare Parts', 299, 220],
  ['Aqua SMPS 24V', 'Spare Parts', 899, 700],
  ['Aqua Flow Restrictor', 'Spare Parts', 199, 140],
  ['Aqua Auto Shutoff Valve', 'Spare Parts', 349, 260],
  ['Aqua Pressure Switch', 'Spare Parts', 599, 450],
  ['Aqua Tap Faucet', 'Spare Parts', 399, 300],
  ['Aqua Filter Housing', 'Spare Parts', 799, 620],
  ['Aqua RO Pipe Set', 'Accessories', 299, 220],
  ['Aqua Installation Kit', 'Accessories', 999, 800],
  ['Aqua Storage Tank 8L', 'Accessories', 1499, 1200],
  ['Aqua Storage Tank 12L', 'Accessories', 1999, 1600],
  ['Aqua TDS Meter', 'Accessories', 499, 380],
  ['Aqua Water Pressure Gauge', 'Accessories', 599, 450],
  ['Aqua Cleaning Kit', 'Accessories', 399, 300],
  ['Aqua Wall Mount Bracket', 'Accessories', 699, 550],
];

async function seedProducts() {
  const email = process.env.AQUACARE_ADMIN_EMAIL;
  const password = process.env.AQUACARE_ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error('Set AQUACARE_ADMIN_EMAIL and AQUACARE_ADMIN_PASSWORD first.');
  }

  await signInWithEmailAndPassword(auth, email, password);

  console.log('Admin signed in. Adding products...');

  for (let i = 0; i < products.length; i++) {
    const [name, category, price, dealerPrice] = products[i];

    const product = {
      name,
      category,
      price,
      dealerPrice,
      stock: 20,
      description: `${name} from AquaCare. Quality water purification product.`,
    };

    const id = `aquacare-seed-${String(i + 1).padStart(3, '0')}`;

    await setDoc(doc(db, 'products', id), product, { merge: true });

    console.log(`Added ${i + 1}/50: ${name}`);
  }

  console.log('Successfully added all 50 products!');
  process.exit(0);
}

seedProducts().catch((error) => {
  console.error('Product upload failed:', error);
  process.exit(1);
});
