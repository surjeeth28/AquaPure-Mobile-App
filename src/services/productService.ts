
import { collection, getDocs, addDoc } from 'firebase/firestore';
import { db } from './firebase';

export type Product = {
  id: string;
  name?: string;
  price?: number;
  dealerPrice?: number;
  category?: string;
  stock?: number;
  description?: string;
  image?: string;
  isActive?: boolean;
};

export const getProducts = async (): Promise<Product[]> => {
  const snapshot = await getDocs(collection(db, 'products'));

  const products: Product[] = snapshot.docs.map((productDocument) => ({
    id: productDocument.id,
    ...productDocument.data(),
  })) as Product[];

  return products.filter((product) => product.isActive !== false);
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
