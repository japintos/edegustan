import { configureStore, createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";
import { api, clearToken, setToken } from "./api/client";
import {
  clearLocalComboLines,
  loadLocalComboLines,
  LocalComboCartLine,
  mergeCartView,
  saveLocalComboLines
} from "./cartComboStorage";
import type { Cart, CombosStoreMeta, Product, PublicCombo, User } from "./types";

interface AuthState {
  user: User | null;
  token: string | null;
}

interface CatalogState {
  products: Product[];
  loading: boolean;
}

interface CartState {
  cart: Cart;
  comboLines: LocalComboCartLine[];
}

interface CombosState {
  combos: PublicCombo[];
  meta: CombosStoreMeta | null;
  loading: boolean;
  error: string | null;
}

export const login = createAsyncThunk("auth/login", async (payload: { email: string; password: string }) =>
  api<{ token: string; user: User }>("/auth/login", { method: "POST", body: JSON.stringify(payload) })
);

export const register = createAsyncThunk(
  "auth/register",
  async (payload: { email: string; password: string; nombre: string; apellido: string }) =>
    api<{ message: string; user: User }>("/auth/register", { method: "POST", body: JSON.stringify(payload) })
);

export const fetchMe = createAsyncThunk("auth/me", async () => api<{ user: User }>("/auth/me"));

export const fetchProducts = createAsyncThunk<{ products: Product[] }, string | undefined>("catalog/fetch", async (query = "") =>
  api<{ products: Product[] }>(`/products${query}`)
);

export const fetchCart = createAsyncThunk("cart/fetch", async (_, { getState }) =>
  api<{ cart: Cart }>("/cart").then((data) => {
    const userId = (getState() as { auth: AuthState }).auth.user?.id;
    const comboLines = userId ? loadLocalComboLines(userId) : [];
    return { cart: mergeCartView(data.cart, comboLines), comboLines };
  })
);

export const addToCart = createAsyncThunk("cart/add", async (payload: { productoId: number; cantidad: number }, { getState }) =>
  api<{ cart: Cart }>("/cart/items", { method: "POST", body: JSON.stringify(payload) }).then((data) => {
    const userId = (getState() as { auth: AuthState }).auth.user?.id;
    const comboLines = userId ? loadLocalComboLines(userId) : [];
    return { cart: mergeCartView(data.cart, comboLines), comboLines };
  })
);

export const fetchCombos = createAsyncThunk("combos/fetch", async () =>
  api<{ combos: PublicCombo[]; meta?: CombosStoreMeta }>("/store/combos")
);

const authSlice = createSlice({
  name: "auth",
  initialState: { user: null, token: localStorage.getItem("degustan_token") } as AuthState,
  reducers: {
    logout(state) {
      if (state.user?.id) clearLocalComboLines(state.user.id);
      state.user = null;
      state.token = null;
      clearToken();
    },
    setUser(state, action: PayloadAction<User>) {
      state.user = action.payload;
    }
  },
  extraReducers: (builder) => {
    builder.addCase(login.fulfilled, (state, action) => {
      state.user = action.payload.user;
      state.token = action.payload.token;
      setToken(action.payload.token);
    });
    builder.addCase(fetchMe.fulfilled, (state, action) => {
      state.user = action.payload.user;
    });
    builder.addCase(fetchMe.rejected, (state) => {
      state.user = null;
      state.token = null;
      clearToken();
    });
  }
});

const catalogSlice = createSlice({
  name: "catalog",
  initialState: { products: [], loading: false } as CatalogState,
  reducers: {},
  extraReducers: (builder) => {
    builder.addCase(fetchProducts.pending, (state) => {
      state.loading = true;
    });
    builder.addCase(fetchProducts.fulfilled, (state, action) => {
      state.products = action.payload.products;
      state.loading = false;
    });
    builder.addCase(fetchProducts.rejected, (state) => {
      state.loading = false;
    });
  }
});

const combosSlice = createSlice({
  name: "combos",
  initialState: { combos: [], meta: null, loading: false, error: null } as CombosState,
  reducers: {},
  extraReducers: (builder) => {
    builder.addCase(fetchCombos.pending, (s) => {
      s.loading = true;
      s.error = null;
    });
    builder.addCase(fetchCombos.fulfilled, (s, a) => {
      s.loading = false;
      s.combos = a.payload.combos ?? [];
      s.meta = a.payload.meta ?? null;
    });
    builder.addCase(fetchCombos.rejected, (s, a) => {
      s.loading = false;
      s.error = a.error.message ?? "No se pudieron cargar los combos";
    });
  }
});

const { logout, setUser } = authSlice.actions;

const cartSlice = createSlice({
  name: "cart",
  initialState: { cart: { items: [], total: 0 }, comboLines: [] } as CartState,
  reducers: {
    addComboToCart(
      state,
      action: PayloadAction<{
        comboId: number;
        cantidad: number;
        nombre: string;
        precioUnitario: number;
        imagenUrl: string | null;
        userId: number;
      }>
    ) {
      const { comboId, cantidad, nombre, precioUnitario, imagenUrl, userId } = action.payload;
      const existing = state.comboLines.find((line) => line.comboId === comboId);
      if (existing) {
        existing.cantidad += cantidad;
      } else {
        state.comboLines.push({ comboId, cantidad, nombre, precioUnitario, imagenUrl });
      }
      saveLocalComboLines(userId, state.comboLines);
      state.cart = mergeCartView(
        {
          id: state.cart.id,
          items: state.cart.items.filter((item) => item.tipo === "producto"),
          total: 0
        },
        state.comboLines
      );
    },
    removeComboFromCart(state, action: PayloadAction<{ comboId: number; userId: number }>) {
      state.comboLines = state.comboLines.filter((line) => line.comboId !== action.payload.comboId);
      saveLocalComboLines(action.payload.userId, state.comboLines);
      state.cart = mergeCartView(
        {
          id: state.cart.id,
          items: state.cart.items.filter((item) => item.tipo === "producto"),
          total: 0
        },
        state.comboLines
      );
    },
    clearLocalCombos(state, action: PayloadAction<number>) {
      state.comboLines = [];
      clearLocalComboLines(action.payload);
      state.cart = mergeCartView(
        {
          id: state.cart.id,
          items: state.cart.items.filter((item) => item.tipo === "producto"),
          total: 0
        },
        []
      );
    }
  },
  extraReducers: (builder) => {
    builder.addCase(fetchCart.fulfilled, (state, action) => {
      state.comboLines = action.payload.comboLines;
      state.cart = action.payload.cart;
    });
    builder.addCase(addToCart.fulfilled, (state, action) => {
      state.comboLines = action.payload.comboLines;
      state.cart = action.payload.cart;
    });
    builder.addCase(fetchMe.fulfilled, (state, action) => {
      const comboLines = loadLocalComboLines(action.payload.user.id);
      state.comboLines = comboLines;
      state.cart = mergeCartView(
        {
          id: state.cart.id,
          items: state.cart.items.filter((item) => item.tipo === "producto"),
          total: 0
        },
        comboLines
      );
    });
    builder.addCase(logout, () => ({ cart: { items: [], total: 0 }, comboLines: [] }));
  }
});

export { logout, setUser };

export const { addComboToCart, removeComboFromCart, clearLocalCombos } = cartSlice.actions;

export const store = configureStore({
  reducer: {
    auth: authSlice.reducer,
    catalog: catalogSlice.reducer,
    combos: combosSlice.reducer,
    cart: cartSlice.reducer
  }
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export const selectCheckoutCombos = (state: RootState) =>
  state.cart.comboLines.map((line) => ({ comboId: line.comboId, cantidad: line.cantidad }));
