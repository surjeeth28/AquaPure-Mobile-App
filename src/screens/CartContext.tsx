
import React, {
  createContext,
  useContext,
  useRef,
  useState,
} from 'react';

export type Product = {
  id: string;
  name: string;
  price: number;
  category?: string;
  description?: string;
  image?: string;
  stock?: number;
};

export type CartItem = {
  product: Product;
  quantity: number;
};

type CartActionResult = {
  success: boolean;
  message?: string;
};

type CartContextType = {
  items: CartItem[];
  addToCart: (product: Product) => CartActionResult;
  removeFromCart: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => CartActionResult;
  clearCart: () => void;
  total: number;
  itemCount: number;
};

const CartContext = createContext<CartContextType | undefined>(undefined);

const getStockLimit = (product: Product): number => {
  if (
    product.stock === undefined ||
    product.stock === null ||
    product.stock === ('' as any)
  ) {
    return Infinity;
  }

  const stock = Number(product.stock);

  return Number.isFinite(stock) ? Math.max(0, stock) : Infinity;
};

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const itemsRef = useRef<CartItem[]>([]);

  const commitItems = (nextItems: CartItem[]) => {
    itemsRef.current = nextItems;
    setItems(nextItems);
  };

  const addToCart = (product: Product): CartActionResult => {
    const stockLimit = getStockLimit(product);

    if (stockLimit <= 0) {
      return {
        success: false,
        message: 'This product is out of stock.',
      };
    }

    const currentItems = itemsRef.current;
    const existing = currentItems.find(
      item => item.product.id === product.id
    );

    const currentQuantity = existing?.quantity ?? 0;

    if (currentQuantity >= stockLimit) {
      return {
        success: false,
        message: `Only ${stockLimit} item(s) available. You already have ${currentQuantity} in your cart.`,
      };
    }

    let nextItems: CartItem[];

    if (existing) {
      nextItems = currentItems.map(item =>
        item.product.id === product.id
          ? {
              ...item,
              product,
              quantity: item.quantity + 1,
            }
          : item
      );
    } else {
      nextItems = [...currentItems, { product, quantity: 1 }];
    }

    commitItems(nextItems);

    return {
      success: true,
      message: `${product.name} added to cart.`,
    };
  };

  const removeFromCart = (id: string) => {
    commitItems(
      itemsRef.current.filter(item => item.product.id !== id)
    );
  };

  const updateQuantity = (
    id: string,
    quantity: number
  ): CartActionResult => {
    const currentItems = itemsRef.current;
    const existing = currentItems.find(
      item => item.product.id === id
    );

    if (!existing) {
      return { success: false, message: 'Product not found in cart.' };
    }

    if (quantity <= 0) {
      removeFromCart(id);
      return { success: true };
    }

    const stockLimit = getStockLimit(existing.product);

    if (quantity > stockLimit) {
      return {
        success: false,
        message: `Only ${stockLimit} item(s) available in stock.`,
      };
    }

    commitItems(
      currentItems.map(item =>
        item.product.id === id
          ? { ...item, quantity }
          : item
      )
    );

    return { success: true };
  };

  const clearCart = () => commitItems([]);

  const total = items.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );

  const itemCount = items.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  return (
    <CartContext.Provider
      value={{
        items,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        total,
        itemCount,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error('useCart must be used inside CartProvider');
  }

  return context;
}
