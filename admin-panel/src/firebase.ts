
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyD4spnt9FInCa7gcULCtP8OkK4caP3vvYA",
  authDomain: "aquacare-c6429.firebaseapp.com",
  projectId: "aquacare-c6429",
  storageBucket: "aquacare-c6429.firebasestorage.app",
  messagingSenderId: "719564465921",
  appId: "1:719564465921:web:c3c126330f3e47d491dd00"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
