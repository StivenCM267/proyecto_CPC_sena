import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Banner from "../components/common/Banner";
import ItemCard from "../components/catalog/ItemCard";
import { Feedback } from "../components/common/Feedback";
import { SkeletonCards } from "../components/common/Skeleton";
import { useApi } from "../hooks/useApi";
export default function CatalogPage() {
  const { data, error, loading } = useApi("/catalog");
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(""),
    [type, setType] = useState("PLAN"),
    [destination, setDestination] = useState("");
  const focus = params.get("item");
  const items =
    data?.items.filter(
      (i) =>
        (focus ? String(i.id_item) === focus : i.tipo_item === type) &&
        (!destination ||
          i.id_destino_item == null ||
          String(i.id_destino_item) === destination) &&
        (i.nombre_item + " " + i.descripcion_item)
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .toLowerCase()
          .includes(
            q
              .normalize("NFD")
              .replace(/[\u0300-\u036f]/g, "")
              .toLowerCase(),
          ),
    ) || [];
  return (
    <>
      <section className="cat-banner">
        <div className="container">
          <div className="cat-breadcrumb">
            <Link to="/#inicio">Inicio</Link>
            <span aria-hidden="true">/</span>
            <span>Planes</span>
          </div>
          <h1 className="cat-banner-title">Encuentra tu próximo viaje</h1>
          <p className="cat-banner-sub">
            Planes completos con hotel, transporte y actividades, listos para
            reservar. Reserva con o sin cuenta.
          </p>
        </div>
      </section>
      <section className="section cat-section" id="catalogo">
        <div className="container">
          <Link className="vj-builder-cta" to="/armar-plan">
            <span className="vj-builder-text">
              <strong>¿Quieres armar tu propio plan?</strong>
              <span>
                Elige destino, días, hotel, transporte y actividades, y mira el
                total al instante.
              </span>
            </span>
            <span className="vj-builder-btn">Armar mi plan</span>
          </Link>

          <div className="cat-toolbar">
            <div
              className="cat-focus-banner"
              id="catFocusBanner"
              hidden={!focus}
            >
              <span>
                <i className="ti ti-corner-left-up" aria-hidden="true"></i>{" "}
                Mostrando solo lo que elegiste.
              </span>
              <button
                type="button"
                id="catFocusClear"
                onClick={() => setParams({})}
              >
                Ver todo el catálogo
              </button>
            </div>
            <div className="cat-toolbar-row">
              <div className="cat-search-wrap">
                <i className="ti ti-search" aria-hidden="true"></i>
                <input
                  type="text"
                  id="catSearch"
                  className="form-input"
                  placeholder="Buscar por nombre o descripción..."
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                />
              </div>
              <div className="form-group">
                <select
                  id="catDestinoSelect"
                  className="form-input form-select"
                  aria-label="Filtrar por destino"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                >
                  <option value="">Todos los destinos</option>
                  {data?.destinations.map((d) => (
                    <option key={d.id_destino} value={d.id_destino}>
                      {d.nombre_destino}
                    </option>
                  ))}
                </select>
              </div>
              <span className="cat-counter" id="catCounter" aria-live="polite">
                {items.length}{" "}
                {type === "PLAN"
                  ? items.length === 1
                    ? "plan"
                    : "planes"
                  : items.length === 1
                    ? "servicio"
                    : "servicios"}
              </span>
            </div>
            <div
              className="planes-filtros cat-toolbar-row"
              role="group"
              aria-label="Filtrar por tipo"
            >
              <button
                className={"planes-filtro" + (type === "PLAN" ? " active" : "")}
                onClick={() => {
                  setType("PLAN");
                  setParams({});
                }}
                data-filtro="PLAN"
                type="button"
              >
                Planes armados
              </button>
              <button
                className={
                  "planes-filtro" + (type === "HOTEL" ? " active" : "")
                }
                onClick={() => {
                  setType("HOTEL");
                  setParams({});
                }}
                data-filtro="HOTEL"
                type="button"
              >
                Hoteles
              </button>
              <button
                className={
                  "planes-filtro" + (type === "ACTIVIDAD" ? " active" : "")
                }
                onClick={() => {
                  setType("ACTIVIDAD");
                  setParams({});
                }}
                data-filtro="ACTIVIDAD"
                type="button"
              >
                Actividades
              </button>
              <button
                className={
                  "planes-filtro" + (type === "TRANSPORTE" ? " active" : "")
                }
                onClick={() => {
                  setType("TRANSPORTE");
                  setParams({});
                }}
                data-filtro="TRANSPORTE"
                type="button"
              >
                Transporte
              </button>
              <button
                className={
                  "planes-filtro" + (type === "EXTRA" ? " active" : "")
                }
                onClick={() => {
                  setType("EXTRA");
                  setParams({});
                }}
                data-filtro="EXTRA"
                type="button"
              >
                Extras
              </button>
            </div>
          </div>

          <div
            className={
              "cat-grid" + (type === "PLAN" ? " cat-grid--planes" : "")
            }
            id="catGrid"
            data-aos="fade-up"
          >
            {loading ? (
              <SkeletonCards count={6} planes={type === "PLAN"} />
            ) : error ? (
              <Feedback error={error} />
            ) : (
              items.map((i) => (
                <ItemCard
                  key={i.id_item}
                  item={i}
                  catalog={data.items}
                  destination={
                    data.destinations.find(
                      (d) => d.id_destino === i.id_destino_item,
                    )?.nombre_destino
                  }
                />
              ))
            )}
          </div>

          <div
            className="cat-empty"
            id="catEmpty"
            hidden={loading || !!items.length || !!error}
          >
            <i className="ti ti-map-off" aria-hidden="true"></i>
            <div className="cat-empty-title">
              No hay resultados con esos filtros
            </div>
            <p>Prueba con otro destino, otra categoría o borra tu búsqueda.</p>
          </div>
        </div>
      </section>
    </>
  );
}
