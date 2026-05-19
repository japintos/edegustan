import { Link } from "react-router-dom";
import type { PublicCombo } from "../types";
import { useAppDispatch, useAppSelector } from "../hooks";
import { addComboToCart } from "../store";

export function ComboCard({ combo }: { combo: PublicCombo }) {
  const dispatch = useAppDispatch();
  const authenticated = useAppSelector((state) => Boolean(state.auth.token));
  const inStock = combo.stockDisponible > 0;

  const userId = useAppSelector((state) => state.auth.user?.id);

  const add = () => {
    if (!userId) return;
    dispatch(
      addComboToCart({
        comboId: combo.id,
        cantidad: 1,
        nombre: combo.nombre,
        precioUnitario: combo.precioVenta,
        imagenUrl: combo.imagenUrl,
        userId
      })
    );
  };

  return (
    <article className="product-card combo-card">
      <Link to={`/combos/${combo.id}`} className="product-image combo-image-link">
        {combo.imagenUrl ? <img src={combo.imagenUrl} alt={combo.nombre} /> : <span>Degustan</span>}
        <span className="product-badge combo-badge">Combo</span>
        {combo.porcentajeAhorro > 0 && <span className="product-badge savings-badge">-{combo.porcentajeAhorro}%</span>}
      </Link>
      <div className="product-content">
        <p className="eyebrow">Promo</p>
        <h3>
          <Link to={`/combos/${combo.id}`}>{combo.nombre}</Link>
        </h3>
        <p>{combo.descripcion ?? "Pack seleccionado con precio especial."}</p>
      </div>
      <div className="stock-line">
        <span>{inStock ? `${combo.stockDisponible} disponibles` : "Sin stock"}</span>
        {combo.tipoStock === "armado" && inStock && <strong>Stock del pack</strong>}
      </div>
      <div className="product-footer">
        <div>
          <small>Precio combo</small>
          <strong>${combo.precioVenta.toLocaleString("es-AR")}</strong>
          {combo.precioIndividual > combo.precioVenta && (
            <small className="strike-price">${combo.precioIndividual.toLocaleString("es-AR")} separado</small>
          )}
        </div>
        {authenticated ? (
          <button type="button" className="add-button" disabled={!inStock} onClick={(e) => { e.preventDefault(); add(); }}>
            {inStock ? "Agregar" : "Sin stock"}
          </button>
        ) : (
          <Link className="button add-button" to="/registro" onClick={(e) => e.stopPropagation()}>
            Registrarme
          </Link>
        )}
      </div>
    </article>
  );
}
