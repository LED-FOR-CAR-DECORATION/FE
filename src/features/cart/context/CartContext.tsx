"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { CartItem, CartStockAdjustment } from "@/features/cart/types";
import {
  effectiveCartMaxQuantity,
  isCartItemOutOfStock,
  isSingleUnit,
  maxQuantityOf,
} from "@/features/cart/quantity";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { getApiErrorMessage } from "@/lib/api/auth";
import {
  apiAddCartItem,
  apiClearCart,
  apiRemoveCartItem,
  apiUpdateCartItemQuantity,
  apiViewCartWithAdjustments,
} from "@/lib/api/cart";

const SELECTED_KEY = "led_controller_cart_selected";
/** Clicks on "add" for the same product within this window become one POST with the summed quantity. */
const ADD_COALESCE_MS = 300;
/** Clicks on +/- for the same line within this window become one PUT with the final quantity. */
const QUANTITY_COALESCE_MS = 350;

interface CartContextValue {
  items: CartItem[];
  isLoading: boolean;
  addItem: (item: Omit<CartItem, "quantity">, quantity?: number) => Promise<void>;
  /** Sets a line's quantity (clamped to 1..maxQuantity). The UI updates at once; the server write is batched. */
  updateQuantity: (id: string, quantity: number) => Promise<void>;
  /** Adds `delta` to the latest quantity of a line, safe for fast repeated clicks. */
  adjustQuantity: (id: string, delta: number) => Promise<void>;
  removeItem: (id: string) => Promise<void>;
  clearItems: (ids?: string[]) => Promise<void>;
  refreshCart: () => Promise<void>;
  /** Message of the last failed cart write (the cart has been reloaded from the server). */
  mutationError: string | null;
  clearMutationError: () => void;
  /** Automatic stock adjustments returned by GET /api/cart when stock changed while items sat in cart. */
  stockAdjustments: CartStockAdjustment[];
  clearStockAdjustments: () => void;
  subtotal: number;
  itemCount: number;
  /** Danh sách id sản phẩm đang được tick chọn để thanh toán */
  selectedIds: string[];
  /** Các sản phẩm đang được chọn để thanh toán */
  selectedItems: CartItem[];
  /** Tạm tính của các sản phẩm đang được chọn */
  selectedSubtotal: number;
  isSelected: (id: string) => boolean;
  toggleSelect: (id: string) => void;
  /** Chọn tất cả nếu chưa chọn hết, ngược lại bỏ chọn tất cả */
  toggleSelectAll: () => void;
  setSelectedIds: (ids: string[]) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

interface Waiter {
  resolve: () => void;
  reject: (err: unknown) => void;
}

interface PendingAdd {
  timer: ReturnType<typeof setTimeout>;
  quantity: number;
  waiters: Waiter[];
}

interface PendingQuantity {
  timer: ReturnType<typeof setTimeout>;
  waiters: Waiter[];
}

function settle(waiters: Waiter[], err?: unknown) {
  for (const waiter of waiters) {
    if (err === undefined) waiter.resolve();
    else waiter.reject(err);
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const [items, setItemsState] = useState<CartItem[]>([]);
  const [selectedIds, setSelectedIdsState] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [mutationError, setMutationError] = useState<string | null>(null);
  const [stockAdjustments, setStockAdjustments] = useState<CartStockAdjustment[]>([]);

  const isCustomer = isAuthenticated && user?.role === "CUSTOMER";

  // Always the latest items, so rapid clicks never act on a stale render.
  const itemsRef = useRef<CartItem[]>([]);
  const setItems = useCallback((next: CartItem[] | ((current: CartItem[]) => CartItem[])) => {
    const resolved = typeof next === "function" ? next(itemsRef.current) : next;
    itemsRef.current = resolved;
    setItemsState(resolved);
  }, []);

  // Writes run one after another; only the response of the last one is applied, and only when no batched click is
  // still waiting, so an older response never overwrites newer optimistic state.
  const writeChainRef = useRef<Promise<unknown>>(Promise.resolve());
  const runningWritesRef = useRef(0);
  const pendingAddsRef = useRef(new Map<number, PendingAdd>());
  const pendingQuantitiesRef = useRef(new Map<number, PendingQuantity>());
  /** Last add sent per product, resolving to the cart it returned (null on error), so the next one can read the limit. */
  const inflightAddsRef = useRef(new Map<number, Promise<CartItem[] | null>>());

  const hasQueuedClicks = () => pendingAddsRef.current.size > 0 || pendingQuantitiesRef.current.size > 0;

  const resyncFromServer = useCallback(async () => {
    try {
      const { items: remoteItems, stockAdjustments: adjustments } = await apiViewCartWithAdjustments();
      setItems(remoteItems);
      setSelectedIdsState((current) =>
        current.filter((id) => remoteItems.some((item) => item.id === id && !isCartItemOutOfStock(item))),
      );
      if (adjustments.length > 0) {
        setStockAdjustments(adjustments);
      }
    } catch {
      // Keep the optimistic state; the next successful write or page load reconciles it.
    }
  }, [setItems]);

  const runWrite = useCallback(
    (write: () => Promise<CartItem[]>): Promise<void> => {
      runningWritesRef.current += 1;
      const result = writeChainRef.current.then(write).then(
        (serverItems) => {
          runningWritesRef.current -= 1;
          if (runningWritesRef.current === 0 && !hasQueuedClicks()) {
            setItems(serverItems);
            setSelectedIdsState((current) =>
              current.filter((id) => serverItems.some((item) => item.id === id && !isCartItemOutOfStock(item))),
            );
          }
        },
        async (err: unknown) => {
          runningWritesRef.current -= 1;
          setMutationError(getApiErrorMessage(err, "Không thể cập nhật giỏ hàng. Vui lòng thử lại."));
          await resyncFromServer();
          throw err;
        },
      );
      writeChainRef.current = result.catch(() => undefined);
      return result;
    },
    [resyncFromServer, setItems],
  );

  const refreshCart = useCallback(async () => {
    if (!isCustomer) {
      setItems([]);
      setSelectedIdsState([]);
      setStockAdjustments([]);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const { items: remoteItems, stockAdjustments: adjustments } = await apiViewCartWithAdjustments();
      setItems(remoteItems);
      if (adjustments.length > 0) {
        setStockAdjustments(adjustments);
      }
      const savedSelected = typeof window !== "undefined" ? localStorage.getItem(SELECTED_KEY) : null;
      const parsedSelected = savedSelected ? (JSON.parse(savedSelected) as string[]) : [];
      setSelectedIdsState(
        parsedSelected.filter((id) =>
          remoteItems.some((item) => item.id === id && !isCartItemOutOfStock(item)),
        ),
      );
    } catch {
      setItems([]);
    } finally {
      setIsLoading(false);
    }
  }, [isCustomer, setItems]);

  useEffect(() => {
    if (authLoading) return;
    void refreshCart();
  }, [authLoading, refreshCart]);

  useEffect(() => {
    if (!isLoading && typeof window !== "undefined") {
      localStorage.setItem(SELECTED_KEY, JSON.stringify(selectedIds));
    }
  }, [selectedIds, isLoading]);

  // Batched clicks must not fire after logout / unmount.
  useEffect(() => {
    const adds = pendingAddsRef.current;
    const quantities = pendingQuantitiesRef.current;
    return () => {
      adds.forEach((pending) => clearTimeout(pending.timer));
      quantities.forEach((pending) => clearTimeout(pending.timer));
      adds.clear();
      quantities.clear();
    };
  }, [isCustomer]);

  const addItem = useCallback(
    (item: Omit<CartItem, "quantity">, quantity = 1): Promise<void> => {
      const productId = item.productId ?? Number(item.id);
      const existing = itemsRef.current.find((entry) => entry.id === item.id);
      const singleUnit = isSingleUnit({ ...item, maxQuantity: existing?.maxQuantity ?? item.maxQuantity });
      // A character, plan or bundle with a character is bought once: a second click is a no-op, not a 400.
      if (singleUnit && existing) return Promise.resolve();
      const amount = singleUnit ? 1 : Math.max(1, quantity);

      setItems((current) =>
        existing
          ? current.map((entry) => (entry.id === item.id ? { ...entry, quantity: entry.quantity + amount } : entry))
          : [{ ...item, productId: Number.isFinite(productId) ? productId : undefined, quantity: amount }, ...current],
      );

      if (!isCustomer || !Number.isFinite(productId) || productId <= 0) return Promise.resolve();
      setMutationError(null);

      return new Promise<void>((resolve, reject) => {
        const pending = pendingAddsRef.current.get(productId);
        if (pending) {
          clearTimeout(pending.timer);
          pending.quantity += amount;
          pending.waiters.push({ resolve, reject });
        }
        const entry: PendingAdd = pending ?? { timer: undefined as never, quantity: amount, waiters: [{ resolve, reject }] };
        entry.timer = setTimeout(() => {
          pendingAddsRef.current.delete(productId);
          // A list item does not say whether a bundle has a character: add one first and read the limit the cart
          // returns before sending the rest, instead of getting a 400 for the whole batch.
          const limitUnknown =
            item.productType === "BUNDLE" &&
            (existing?.maxQuantity ?? item.maxQuantity) === undefined &&
            !item.bundleDetails?.items?.length &&
            !item.components?.length;
          const send = async (count: number) => {
            let serverItems: CartItem[] = [];
            await runWrite(async () => {
              serverItems = await apiAddCartItem(productId, count);
              return serverItems;
            });
            return serverItems;
          };
          const keepServerLine = (serverItems: CartItem[] | null) => {
            const line = serverItems?.find((entryLine) => entryLine.productId === productId);
            if (!line || maxQuantityOf(line) !== 1) return false;
            setItems((current) => current.map((entryLine) => (entryLine.productId === productId ? line : entryLine)));
            return true;
          };
          const previous = inflightAddsRef.current.get(productId) ?? Promise.resolve(null);
          const job = previous.then(async (previousItems) => {
            if (keepServerLine(previousItems)) return previousItems;
            if (limitUnknown && entry.quantity > 1) {
              const first = await send(1);
              if (keepServerLine(first)) return first;
              return send(entry.quantity - 1);
            }
            return send(entry.quantity);
          });
          const tracked = job.catch(() => null);
          inflightAddsRef.current.set(productId, tracked);
          job.then(
            () => settle(entry.waiters),
            (err) => settle(entry.waiters, err),
          ).finally(() => {
            if (inflightAddsRef.current.get(productId) === tracked) inflightAddsRef.current.delete(productId);
          });
        }, ADD_COALESCE_MS);
        pendingAddsRef.current.set(productId, entry);
      });
    },
    [isCustomer, runWrite, setItems],
  );

  const dropPendingQuantity = useCallback((cartItemId?: number) => {
    if (!cartItemId) return;
    const pending = pendingQuantitiesRef.current.get(cartItemId);
    if (!pending) return;
    clearTimeout(pending.timer);
    pendingQuantitiesRef.current.delete(cartItemId);
    settle(pending.waiters);
  }, []);

  const removeItem = useCallback(
    (id: string): Promise<void> => {
      const target = itemsRef.current.find((item) => item.id === id);
      setItems((current) => current.filter((item) => item.id !== id));
      setSelectedIdsState((current) => current.filter((selectedId) => selectedId !== id));
      if (!isCustomer || !target?.cartItemId) return Promise.resolve();
      dropPendingQuantity(target.cartItemId);
      setMutationError(null);
      const cartItemId = target.cartItemId;
      return runWrite(() => apiRemoveCartItem(cartItemId));
    },
    [dropPendingQuantity, isCustomer, runWrite, setItems],
  );

  const updateQuantity = useCallback(
    (id: string, quantity: number): Promise<void> => {
      const target = itemsRef.current.find((item) => item.id === id);
      if (!target) return Promise.resolve();
      if (Math.floor(quantity) <= 0) {
        return removeItem(id);
      }
      const max = effectiveCartMaxQuantity(target);
      // Above the limit (an old cart line) the quantity may only go down, towards the limit.
      const ceiling = max === null ? Infinity : Math.max(max, Math.min(target.quantity, quantity));
      const next = Math.min(Math.max(1, Math.floor(quantity)), ceiling);
      if (next === target.quantity) return Promise.resolve();

      setItems((current) => current.map((item) => (item.id === id ? { ...item, quantity: next } : item)));

      const cartItemId = target.cartItemId;
      if (!isCustomer || !cartItemId) return Promise.resolve();
      setMutationError(null);

      return new Promise<void>((resolve, reject) => {
        const pending = pendingQuantitiesRef.current.get(cartItemId);
        if (pending) clearTimeout(pending.timer);
        const entry: PendingQuantity = pending ?? { timer: undefined as never, waiters: [] };
        entry.waiters.push({ resolve, reject });
        entry.timer = setTimeout(() => {
          pendingQuantitiesRef.current.delete(cartItemId);
          // Send the latest quantity on screen, whatever click produced it.
          const latest = itemsRef.current.find((item) => item.cartItemId === cartItemId);
          if (!latest) {
            settle(entry.waiters);
            return;
          }
          runWrite(() => apiUpdateCartItemQuantity(cartItemId, latest.quantity)).then(
            () => settle(entry.waiters),
            (err) => settle(entry.waiters, err),
          );
        }, QUANTITY_COALESCE_MS);
        pendingQuantitiesRef.current.set(cartItemId, entry);
      });
    },
    [isCustomer, removeItem, runWrite, setItems],
  );

  const adjustQuantity = useCallback(
    (id: string, delta: number) => {
      const target = itemsRef.current.find((item) => item.id === id);
      return target ? updateQuantity(id, target.quantity + delta) : Promise.resolve();
    },
    [updateQuantity],
  );

  const clearItems = useCallback(
    (ids?: string[]): Promise<void> => {
      const targets = ids ? itemsRef.current.filter((item) => ids.includes(item.id)) : itemsRef.current;
      setItems((current) => (ids ? current.filter((item) => !ids.includes(item.id)) : []));
      setSelectedIdsState((current) => (ids ? current.filter((id) => !ids.includes(id)) : []));
      if (!isCustomer) return Promise.resolve();
      targets.forEach((item) => dropPendingQuantity(item.cartItemId));
      setMutationError(null);
      if (!ids) {
        return runWrite(async () => {
          await apiClearCart();
          return [];
        });
      }
      const cartItemIds = targets.map((item) => item.cartItemId).filter((value): value is number => Boolean(value));
      if (!cartItemIds.length) return Promise.resolve();
      return runWrite(async () => {
        let latest: CartItem[] = itemsRef.current;
        for (const cartItemId of cartItemIds) {
          latest = await apiRemoveCartItem(cartItemId);
        }
        return latest;
      });
    },
    [dropPendingQuantity, isCustomer, runWrite, setItems],
  );

  const clearMutationError = useCallback(() => setMutationError(null), []);
  const clearStockAdjustments = useCallback(() => setStockAdjustments([]), []);

  const isSelected = useCallback((id: string) => selectedIds.includes(id), [selectedIds]);
  const toggleSelect = useCallback((id: string) => {
    const target = itemsRef.current.find((item) => item.id === id);
    if (target && isCartItemOutOfStock(target)) return;
    setSelectedIdsState((current) =>
      current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id],
    );
  }, []);
  const toggleSelectAll = useCallback(() => {
    setSelectedIdsState((current) => {
      const activeItems = items.filter((item) => !isCartItemOutOfStock(item));
      const allSelected = activeItems.length > 0 && activeItems.every((item) => current.includes(item.id));
      return allSelected ? [] : activeItems.map((item) => item.id);
    });
  }, [items]);
  const setSelectedIds = useCallback(
    (ids: string[]) => {
      setSelectedIdsState(
        ids.filter((id) => items.some((item) => item.id === id && !isCartItemOutOfStock(item))),
      );
    },
    [items],
  );

  const subtotal = useMemo(() => items.reduce((sum, item) => sum + item.price * item.quantity, 0), [items]);
  const itemCount = useMemo(() => items.reduce((sum, item) => sum + item.quantity, 0), [items]);
  const selectedItems = useMemo(
    () => items.filter((item) => selectedIds.includes(item.id) && !isCartItemOutOfStock(item)),
    [items, selectedIds],
  );
  const selectedSubtotal = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [selectedItems],
  );

  return (
    <CartContext.Provider
      value={{
        items,
        isLoading,
        addItem,
        updateQuantity,
        adjustQuantity,
        removeItem,
        clearItems,
        refreshCart,
        mutationError,
        clearMutationError,
        stockAdjustments,
        clearStockAdjustments,
        subtotal,
        itemCount,
        selectedIds,
        selectedItems,
        selectedSubtotal,
        isSelected,
        toggleSelect,
        toggleSelectAll,
        setSelectedIds,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used inside <CartProvider>");
  return context;
}
