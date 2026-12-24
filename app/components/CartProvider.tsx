"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { formatPrice, shopProducts, type ShopProductId } from "./cartData";
import styles from "./CartProvider.module.css";

const STORAGE_KEY = "terrain-shop-bag-v1";

type CartItems = Partial<Record<ShopProductId, number>>;

type CartContextValue = {
  items: CartItems;
  totalCount: number;
  isOpen: boolean;
  addItem: (id: ShopProductId, quantity?: number) => void;
  setQuantity: (id: ShopProductId, quantity: number) => void;
  removeItem: (id: ShopProductId) => void;
  openCart: () => void;
  closeCart: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

function sanitizeCart(value: unknown): CartItems {
  if (!value || typeof value !== "object") return {};

  const validIds = new Set(shopProducts.map((product) => product.id));
  const next: CartItems = {};

  for (const [id, quantity] of Object.entries(value)) {
    if (
      validIds.has(id as ShopProductId) &&
      Number.isInteger(quantity) &&
      Number(quantity) > 0
    ) {
      next[id as ShopProductId] = Math.min(99, Number(quantity));
    }
  }

  return next;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used inside CartProvider");
  return context;
}

/* ------------------------------------------------------
   Persistent bag shared by every page.
   localStorage is the single source of truth, read through
   useSyncExternalStore so the server render (empty bag) and
   the browser never disagree during hydration. Other tabs
   stay in sync through the `storage` event.
------------------------------------------------------ */

const CART_EVENT = "terrain:cart-change";

function readCartRaw() {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? "{}";
  } catch {
    return "{}";
  }
}

function subscribeCart(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) onChange();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(CART_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CART_EVENT, onChange);
  };
}

function parseCart(raw: string): CartItems {
  try {
    return sanitizeCart(JSON.parse(raw));
  } catch {
    return {};
  }
}

function writeCart(update: (current: CartItems) => CartItems) {
  const next = update(parseCart(readCartRaw()));
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable (private mode): nothing to persist */
  }
  window.dispatchEvent(new Event(CART_EVENT));
}

export default function CartProvider({ children }: { children: ReactNode }) {
  const raw = useSyncExternalStore(subscribeCart, readCartRaw, () => "{}");
  const items = useMemo(() => parseCart(raw), [raw]);
  const [isOpen, setIsOpen] = useState(false);
  const openerRef = useRef<HTMLElement | null>(null);

  const openCart = useCallback(() => {
    openerRef.current = document.activeElement as HTMLElement | null;
    setIsOpen(true);
  }, []);

  const closeCart = useCallback(() => {
    setIsOpen(false);
    // give focus back to whatever opened the bag (e.g. the header bag icon)
    window.requestAnimationFrame(() => openerRef.current?.focus?.());
  }, []);

  const addItem = useCallback((id: ShopProductId, quantity = 1) => {
    writeCart((current) => ({
      ...current,
      [id]: Math.min(99, (current[id] ?? 0) + Math.max(1, quantity)),
    }));
  }, []);

  const setQuantity = useCallback((id: ShopProductId, quantity: number) => {
    writeCart((current) => {
      if (quantity <= 0) {
        const next = { ...current };
        delete next[id];
        return next;
      }
      return { ...current, [id]: Math.min(99, quantity) };
    });
  }, []);

  const removeItem = useCallback((id: ShopProductId) => {
    writeCart((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
  }, []);

  const totalCount = useMemo(
    () => Object.values(items).reduce((sum, quantity) => sum + (quantity ?? 0), 0),
    [items],
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      totalCount,
      isOpen,
      addItem,
      setQuantity,
      removeItem,
      openCart,
      closeCart,
    }),
    [addItem, closeCart, isOpen, items, openCart, removeItem, setQuantity, totalCount],
  );

  return (
    <CartContext.Provider value={value}>
      {children}
      <CartDrawer />
    </CartContext.Provider>
  );
}

function CartDrawer() {
  const { closeCart, isOpen, items, removeItem, setQuantity } = useCart();
  const [paymentNote, setPaymentNote] = useState(
    "Payment integration pending. Preview only.",
  );
  const closeRef = useRef<HTMLButtonElement>(null);

  const selectedProducts = shopProducts.filter((product) => items[product.id]);
  const subtotal = selectedProducts.length
    ? selectedProducts.some((product) => product.price === null)
      ? "TBA"
      : formatPrice(
          selectedProducts.reduce(
            (sum, product) => sum + (product.price ?? 0) * (items[product.id] ?? 0),
            0,
          ),
        )
    : formatPrice(0);

  useEffect(() => {
    if (!isOpen) return;

    closeRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeCart();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [closeCart, isOpen]);

  if (!isOpen) return null;

  return (
    <>
      <button
        className={styles.shade}
        type="button"
        aria-label="Close shopping bag"
        onClick={closeCart}
      />
      <aside
        className={styles.drawer}
        role="dialog"
        aria-modal="true"
        aria-label="Shopping bag"
      >
        <div className={styles.drawerHead}>
          <h2>Your bag.</h2>
          <button
            ref={closeRef}
            className={styles.close}
            type="button"
            aria-label="Close shopping bag"
            onClick={closeCart}
          >
            ×
          </button>
        </div>

        <div className={styles.items}>
          {selectedProducts.length ? (
            selectedProducts.map((product) => {
              const quantity = items[product.id] ?? 0;
              return (
                <article className={styles.cartItem} key={product.id}>
                  <img
                    src={product.image}
                    alt=""
                    onError={(event) => {
                      event.currentTarget.style.visibility = "hidden";
                    }}
                  />
                  <div>
                    <strong>{product.subtitle}</strong>
                    <p>{formatPrice(product.price)}</p>
                    <div className={styles.cartControls}>
                      <button
                        type="button"
                        aria-label={`Decrease ${product.subtitle} quantity`}
                        onClick={() => setQuantity(product.id, quantity - 1)}
                      >
                        −
                      </button>
                      <span>{quantity}</span>
                      <button
                        type="button"
                        aria-label={`Increase ${product.subtitle} quantity`}
                        onClick={() => setQuantity(product.id, quantity + 1)}
                      >
                        +
                      </button>
                      <button
                        className={styles.remove}
                        type="button"
                        onClick={() => removeItem(product.id)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </article>
              );
            })
          ) : (
            <p className={styles.empty}>Your bag is empty.</p>
          )}
        </div>

        <div className={styles.total}>
          <span>Subtotal</span>
          <span>{subtotal}</span>
        </div>
        <button
          className={styles.checkout}
          type="button"
          disabled={!selectedProducts.length}
          onClick={() => {
            setPaymentNote("Checkout is not connected yet. No payment has been taken.");
            // Checkout entry point for the future payment integration (same event as the design).
            window.dispatchEvent(
              new CustomEvent("terrain:checkout", {
                detail: selectedProducts.map((product) => ({
                  id: product.id,
                  quantity: items[product.id] ?? 0,
                  price: product.price,
                })),
              }),
            );
          }}
        >
          CHECKOUT　→
        </button>
        <p className={styles.note} role="status">
          {paymentNote}
        </p>
      </aside>
    </>
  );
}
