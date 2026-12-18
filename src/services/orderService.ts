
import {
  collection,
  doc,
  runTransaction,
  serverTimestamp,
} from 'firebase/firestore';

import { db } from './firebase';

export type StockOrderItem = {
  productId: string;
  quantity: number;
};

export async function placeOrderWithStockDeduction(
  orderData: Record<string, any>,
  items: StockOrderItem[],
): Promise<{ orderId: string }> {
  if (!items.length) {
    throw new Error('Your cart is empty.');
  }

  // Combine duplicate products.
  const quantities = new Map<string, number>();

  for (const item of items) {
    const productId = String(item.productId || '').trim();
    const quantity = Number(item.quantity);

    if (!productId || !Number.isInteger(quantity) || quantity <= 0) {
      throw new Error('Invalid product or order quantity.');
    }

    quantities.set(
      productId,
      (quantities.get(productId) || 0) + quantity,
    );
  }

  const productIds = Array.from(quantities.keys());

  if (productIds.length > 5) {
    throw new Error('You can order a maximum of 5 different products at once.');
  }

  // Build order items with combined quantities.
  const normalizedItems = productIds.map(productId => {
    const originalItem = orderData.items?.find(
      (item: any) => item.productId === productId,
    );

    return {
      ...originalItem,
      productId,
      quantity: quantities.get(productId)!,
    };
  });

  const orderRef = doc(collection(db, 'orders'));

  const productRefs = productIds.map(productId =>
    doc(db, 'products', productId),
  );

  await runTransaction(db, async transaction => {
    const productSnapshots = [];

    // Read all products before writing.
    for (const productRef of productRefs) {
      const snapshot = await transaction.get(productRef);
      productSnapshots.push(snapshot);
    }

    const stockChanges: Record<string, number> = {};

    productSnapshots.forEach((snapshot, index) => {
      if (!snapshot.exists()) {
        throw new Error('A product in your cart no longer exists.');
      }

      const productId = snapshot.id;
      const requestedQuantity = quantities.get(productId)!;
      const product = snapshot.data();
      const currentStock = product.stock;

      if (
        typeof currentStock !== 'number' ||
        !Number.isInteger(currentStock) ||
        currentStock < 0
      ) {
        throw new Error(
          `${product.name || 'A product'} has invalid stock information.`,
        );
      }

      if (requestedQuantity > currentStock) {
        throw new Error(
          `Insufficient stock for ${product.name}. Available: ${currentStock}, requested: ${requestedQuantity}.`,
        );
      }

      stockChanges[productId] = requestedQuantity;

      transaction.update(productRefs[index], {
        stock: currentStock - requestedQuantity,
        lastStockOrderId: orderRef.id,
      });
    });

    // Create order atomically with stock deduction.
    transaction.set(orderRef, {
      ...orderData,
      items: normalizedItems,
      productIds,
      stockChanges,
      createdAt: serverTimestamp(),
    });
  });

  return { orderId: orderRef.id };
}
