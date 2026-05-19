import { useEffect } from "react";
import { Link } from "react-router-dom";
import { ComboCard } from "../components/ComboCard";
import { useAppDispatch, useAppSelector } from "../hooks";
import { fetchCombos } from "../store";

function emptyCombosMessage(meta: { totalActivos: number; soloCanalLocal: number; incluyoCanalLocal: boolean } | null) {
  if (!meta || meta.totalActivos === 0) {
    return {
      title: "Todavía no hay combos cargados",
      body: "Los combos se crean desde el sistema de mostrador (POS) de Degustan. Cuando existan en la base de datos y estén activos, van a aparecer acá automáticamente."
    };
  }

  if (meta.soloCanalLocal > 0 && meta.totalActivos === meta.soloCanalLocal) {
    return {
      title: "Hay combos en el sistema, pero no están publicados para la web",
      body: "Todos los combos activos tienen canal «solo local». Desde el POS o HeidiSQL cambiá el canal a «todos» o «web» para que se vean en la tienda online."
    };
  }

  return {
    title: "No hay combos disponibles en este momento",
    body: "Puede que estén inactivos, fuera de fecha de vigencia o con canal «solo local». Revisá en el POS que el combo esté activo, vigente y con canal «todos» o «web»."
  };
}

export function CombosPage() {
  const dispatch = useAppDispatch();
  const { combos, meta, loading, error } = useAppSelector((state) => state.combos);

  useEffect(() => {
    dispatch(fetchCombos());
  }, [dispatch]);

  const emptyInfo = emptyCombosMessage(meta);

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

      {error && (
        <div className="combos-alert error" role="alert">
          <strong>No se pudieron cargar los combos</strong>
          <p>{error}</p>
          <button type="button" className="ghost small" onClick={() => dispatch(fetchCombos())}>
            Reintentar
          </button>
        </div>
      )}

      {meta?.incluyoCanalLocal && combos.length > 0 && (
        <p className="combos-alert info">
          Mostramos combos que en el POS figuran como «solo local». Si querés separar venta web y local, cambiá el canal en el mostrador.
        </p>
      )}

      {!loading && combos.length === 0 && !error && (
        <div className="empty-state wide-empty combos-empty">
          <strong>{emptyInfo.title}</strong>
          <p>{emptyInfo.body}</p>
          {meta && (
            <p className="muted">
              Base: <strong>{meta.databaseName ?? "?"}</strong>.
              {" "}Tablas: {(meta.tablesQueried ?? ["combos"]).join(", ")}.
              {" "}Filas en combos: {meta.rawTotalInTable ?? "?"}.
              {" "}Activos: {meta.totalActivos}. Web: {meta.publicadosWeb}.
              {meta.usedLegacySchema && " (esquema POS viejo, sin filtro canal)"}
            </p>
          )}
          <Link to="/catalogo">Ir al catálogo de productos</Link>
        </div>
      )}

      {loading ? (
        <p className="loading-card">Cargando combos...</p>
      ) : (
        combos.length > 0 && (
          <div className="grid combo-grid">{combos.map((c) => <ComboCard key={c.id} combo={c} />)}</div>
        )
      )}

      <div className="section-title combo-foot">
        <Link to="/catalogo">Ir al catálogo de productos</Link>
      </div>
    </section>
  );
}
