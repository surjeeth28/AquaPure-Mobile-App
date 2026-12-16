
import {
  collection,
  getDocs,
  addDoc,
} from 'firebase/firestore';

import { db } from './firebase';

export const getProducts = async () => {
  const snapshot = await getDocs(collection(db, 'products'));

  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  }));
};

export const addProduct = async (product: {
  name: string;
  price: number;
  category: string;
  stock: number;
  description: string;
}) => {
  return await addDoc(collection(db, 'products'), product);
};
