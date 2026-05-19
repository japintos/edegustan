import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api/client";
import type { PublicCombo } from "../types";
import { useAppDispatch, useAppSelector } from "../hooks";
import { addComboToCart } from "../store";

export function ComboDetailPage() {
  const { id } = useParams();
  const dispatch = useAppDispatch();
  const authenticated = useAppSelector((state) => Boolean(state.auth.token));

  const [combo, setCombo] = useState<PublicCombo | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    const n = Number(id);
    if (!Number.isFinite(n)) {
      setErr("Combo no válido");
      setLoading(false);
      return;
    }
    api<{ combo: PublicCombo }>(`/store/combos/${n}`)
      .then((d) => {
        setCombo(d.combo);
        setQty(1);
      })
      .catch(() => setErr("No encontramos este combo o no está disponible en la web."))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!combo) return;
    setQty((q) => Math.min(Math.max(1, q), Math.max(combo.stockDisponible, 1)));
  }, [combo]);

  if (loading) {
    return <p className="loading-card">Cargando combo...</p>;
  }

  if (err || !combo) {
    return (
      <section className="catalog-page">
        <p className="empty-state">{err ?? "Combo no encontrado"}</p>
        <Link className="button" to="/combos">Ver todos los combos</Link>
      </section>
    );
  }

  const userId = useAppSelector((state) => state.auth.user?.id);

  const inStock = combo.stockDisponible > 0;
  const add = () => {
    if (!userId) return;
    dispatch(
      addComboToCart({
        comboId: combo.id,
        cantidad: qty,
        nombre: combo.nombre,
        precioUnitario: combo.precioVenta,
        imagenUrl: combo.imagenUrl,
        userId
      })
    );
  };

  return (
    <section className="combo-detail-page">
      <nav className="combo-breadcrumb" aria-label="Ruta">
        <Link to="/">Inicio</Link>
        <span aria-hidden>/</span>
        <Link to="/combos">Combos</Link>
        <span aria-hidden>/</span>
        <span>{combo.nombre}</span>
      </nav>

      <div className="combo-detail-layout">
        <div className="combo-detail-gallery">
          {combo.imagenUrl ? (
            <img src={combo.imagenUrl} alt={combo.nombre} />
          ) : (
            <div className="combo-placeholder">Degustan</div>
          )}
        </div>

        <div className="combo-detail-main">
          <p className="eyebrow">Combo • {combo.tipoStock === "armado" ? "Stock del pack" : "Stock por componentes"}</p>
          <h1>{combo.nombre}</h1>
          {combo.descripcion && <p className="combo-desc">{combo.descripcion}</p>}

          <div className="combo-price-block">
            <div>
              <strong className="combo-price">${combo.precioVenta.toLocaleString("es-AR")}</strong>
              {combo.precioIndividual > combo.precioVenta && (
                <p className="combo-save">
                  Ahorrás ${combo.ahorroVsSeparado.toLocaleString("es-AR")}{" "}
                  {combo.porcentajeAhorro > 0 ? `(${combo.porcentajeAhorro}% vs separado)` : ""}
                </p>
              )}
            </div>
            <p className={`combo-stock-badge ${inStock ? "ok" : "bad"}`}>
              {inStock ? `${combo.stockDisponible} disponibles` : "Sin stock"}
            </p>
          </div>

          <div className="combo-actions">
            <label className="qty-field">
              Cantidad
              <input
                type="number"
                min={1}
                max={Math.max(combo.stockDisponible, 1)}
                disabled={!inStock}
                value={qty}
                onChange={(e) => setQty(Number(e.target.value))}
              />
            </label>
            {authenticated ? (
              <button type="button" className="add-button wide" disabled={!inStock || qty < 1 || qty > combo.stockDisponible} onClick={add}>
                Agregar al carrito
              </button>
            ) : (
              <Link className="button add-button wide" to="/registro">Creá cuenta para comprar</Link>
            )}
          </div>
        </div>
      </div>

      <div className="combo-components">
        <h2>Incluye</h2>
        <ul className="combo-component-list">
          {combo.productos.map((row) => (
            <li key={`${combo.id}-${row.productoId}-${row.nombre}`}>
              <span className="cc-qty">{row.cantidad}×</span>
              <span className="cc-name">{row.nombre}</span>
              <span className="cc-price">${row.precioUnitario.toLocaleString("es-AR")} / u.</span>
            </li>
          ))}
        </ul>
        <p className="combo-price-note">
          Total a pagar: precio del combo (${combo.precioVenta.toLocaleString("es-AR")}). Los precios unitarios son referencia si compraras cada ítem aparte.
        </p>
      </div>

      <div className="section-title combo-foot">
        <Link to="/combos">← Volver a combos</Link>
      </div>
    </section>
  );
}
