import { useEffect } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import { useAppDispatch, useAppSelector } from "../hooks";
import { fetchCart, fetchCombos, removeComboFromCart } from "../store";

export function CartPage() {
  const dispatch = useAppDispatch();
  const cart = useAppSelector((state) => state.cart.cart);
  const combosCatalog = useAppSelector((state) => state.combos.combos);
  const userId = useAppSelector((state) => state.auth.user?.id);

  useEffect(() => {
    dispatch(fetchCart());
    dispatch(fetchCombos());
  }, [dispatch]);

  const remove = async (item: (typeof cart.items)[number]) => {
    if (item.tipo === "combo") {
      if (!userId) return;
      dispatch(removeComboFromCart({ comboId: item.comboId, userId }));
      return;
    }
    await api(`/cart/items/${item.id}`, { method: "DELETE" });
    dispatch(fetchCart());
  };

  return (
    <section className="cart-page">
      <div className="section-title">
        <div>
          <p className="eyebrow">Tu seleccion</p>
          <h1>Carrito de compras</h1>
        </div>
        <div className="cart-more-links">
          <Link to="/catalogo">Seguir comprando catalogo</Link>
          <Link to="/combos">Explorar combos</Link>
        </div>
      </div>
      <div className="checkout-layout">
        <div className="cart-list">
          {cart.items.length === 0 && <p className="empty-state">Tu carrito esta vacio. Explorá el catálogo y agregá tus bebidas favoritas.</p>}
          {cart.items.map((item) => {
            const comboImage =
              item.tipo === "combo"
                ? combosCatalog.find((c) => c.id === item.comboId)?.imagenUrl ?? item.combo?.imagenUrl
                : null;

            return (
              <article className="cart-row" key={item.tipo === "combo" ? `combo-${item.comboId}` : item.id}>
                <div className="cart-row-inner">
                  {item.tipo === "combo" && comboImage && (
                    <img className="cart-thumb" src={comboImage} alt="" width={52} height={52} />
                  )}
                  {item.tipo === "producto" && item.product?.imagenUrl && (
                    <img className="cart-thumb" src={item.product.imagenUrl} alt="" width={52} height={52} />
                  )}
                  <div className="cart-row-text">
                    {item.tipo === "combo" && <span className="cart-line-tag">Combo</span>}
                    <strong>
                      {item.tipo === "combo"
                        ? item.combo?.nombre ?? `Combo #${item.comboId}`
                        : item.product?.nombre ?? "Producto"}
                    </strong>
                    <span>{item.cantidad} unidad(es) · ${item.precioUnitario.toLocaleString("es-AR")} c/u</span>
                  </div>
                </div>
                <strong>${item.subtotal.toLocaleString("es-AR")}</strong>
                <button className="ghost small" onClick={() => remove(item)}>Quitar</button>
              </article>
            );
          })}
        </div>
        <aside className="summary">
          <span>Total estimado</span>
          <strong>${cart.total.toLocaleString("es-AR")}</strong>
          <p>El stock se confirma al finalizar la compra.</p>
          <Link className="button" to="/checkout">Continuar al checkout</Link>
        </aside>
      </div>
    </section>
  );
}
