import { useEffect } from "react";
import { Link } from "react-router-dom";
import { ComboCard } from "../components/ComboCard";
import { useAppDispatch, useAppSelector } from "../hooks";
import { fetchCombos } from "../store";

export function CombosPage() {
  const dispatch = useAppDispatch();
  const { combos, loading, error } = useAppSelector((state) => state.combos);

  useEffect(() => {
    dispatch(fetchCombos());
  }, [dispatch]);

  return (
    <section className="catalog-page combos-page">
      <div className="catalog-hero">
        <p className="eyebrow">Degustan Drink-Store</p>
        <h1>Combos y promos</h1>
        <p>Packs con precio cerrado: vinos, cervezas y más. Stock validado en tiempo real según componentes o unidades del combo.</p>
      </div>

      <nav className="combo-breadcrumb" aria-label="Ruta">
        <Link to="/">Inicio</Link>
        <span aria-hidden>/</span>
        <span>Combos</span>
      </nav>

      {error && <p className="loading-card" role="alert">{error}</p>}

      {!loading && combos.length === 0 && !error && (
        <p className="empty-state wide-empty">Por ahora no hay combos publicados para la web. Volvé pronto o explorá el catálogo.</p>
      )}

      {loading ? <p className="loading-card">Cargando combos...</p> : (
        <div className="grid combo-grid">{combos.map((c) => <ComboCard key={c.id} combo={c} />)}</div>
      )}

      <div className="section-title combo-foot">
        <Link to="/catalogo">Ir al catálogo de productos</Link>
      </div>
    </section>
  );
}
