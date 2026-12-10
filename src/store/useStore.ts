import { create } from "zustand";
import { BEERS } from "@/data/beers";

export type Cart = Record<string, number>;

type StoreState = {
  activeIndex: number;
  direction: 1 | -1;
  hoveredCard: number | null;
  openCard: number | null;
  ready: boolean;
  entered: boolean;
  logoDone: boolean;
  cart: Cart;
  toast: string | null;
  setActive: (index: number, direction?: 1 | -1) => void;
  nextBeer: (direction?: 1 | -1) => void;
  tapCard: (index: number) => void;
  closeCard: () => void;
  addToCart: (id: string, opts?: { quiet?: boolean; count?: number }) => void;
  setReady: (ready: boolean) => void;
  setEntered: (entered: boolean) => void;
  setLogoDone: (done: boolean) => void;
  setHoveredCard: (index: number | null) => void;
  showToast: (message: string) => void;
  clearToast: () => void;
};

let toastTimer: ReturnType<typeof setTimeout> | null = null;

function wrapIndex(index: number, length: number) {
  return ((index % length) + length) % length;
}

function shortestDirection(from: number, to: number, length: number): 1 | -1 {
  const forward = wrapIndex(to - from, length);
  const backward = wrapIndex(from - to, length);
  if (forward === 0) return 1;
  return forward <= backward ? 1 : -1;
}

export const useStore = create<StoreState>((set, get) => ({
  activeIndex: 0,
  direction: 1,
  hoveredCard: null,
  openCard: null,
  ready: false,
  entered: false,
  logoDone: false,
  cart: {},
  toast: null,

  setActive: (index, direction) => {
    const length = BEERS.length;
    const next = wrapIndex(index, length);
    const current = get().activeIndex;
    if (next === current && direction === undefined) return;
    const dir = direction ?? shortestDirection(current, next, length);
    set({ activeIndex: next, direction: dir });
  },

  nextBeer: (direction = 1) => {
    const { activeIndex } = get();
    get().setActive(activeIndex + direction, direction);
  },

  tapCard: (index) =>
    set((state) => ({
      openCard: state.openCard === index ? null : index,
    })),

  closeCard: () => set({ openCard: null }),

  addToCart: (id, opts) => {
    const count = Math.max(1, opts?.count ?? 1);
    const beer = BEERS.find((b) => b.id === id);
    set((state) => ({
      cart: {
        ...state.cart,
        [id]: (state.cart[id] ?? 0) + count,
      },
    }));
    if (!opts?.quiet && beer) {
      get().showToast(`${beer.name} added to cart`);
    }
  },

  setReady: (ready) => set({ ready }),
  setEntered: (entered) => set({ entered }),
  setLogoDone: (logoDone) => set({ logoDone }),
  setHoveredCard: (hoveredCard) => set({ hoveredCard }),

  showToast: (message) => {
    if (toastTimer) clearTimeout(toastTimer);
    set({ toast: message });
    toastTimer = setTimeout(() => {
      set({ toast: null });
      toastTimer = null;
    }, 2200);
  },

  clearToast: () => {
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = null;
    set({ toast: null });
  },
}));

export const selectActiveBeer = (state: StoreState) => BEERS[state.activeIndex];
export const selectCartCount = (state: StoreState) =>
  Object.values(state.cart).reduce((sum, n) => sum + n, 0);
