import { useState } from "react";
import { Link } from "react-router-dom";
import { useApi } from "../../hooks/useApi";
import { asset, money } from "../../utils/format";
import { Feedback } from "../common/Feedback";
import { SkeletonCards } from "../common/Skeleton";
export default function FeaturedPlans() {
  const { data, error, loading } = useApi("/catalog"),
    [selected, setSelected] = useState(0);
  const items = data
    ? [
        ...data.items
          .filter((i) => i.tipo_item === "PLAN")
          .sort((a, b) => b.precio_base_item - a.precio_base_item),
        ...data.items
          .filter((i) => !["PLAN", "EXTRA"].includes(i.tipo_item))
          .sort((a, b) => b.precio_base_item - a.precio_base_item),
      ].slice(0, 5)
    : [];
  const item = items[selected] || items[0],
    destination = data?.destinations.find(
      (d) => d.id_destino === item?.id_destino_item,
    );
  const types = {
      PLAN: "Plan",
      HOTEL: "Hotel",
      ACTIVIDAD: "Actividad",
      TRANSPORTE: "Transporte",
      EXTRA: "Extra",
    },
    units = {
      unico: "",
      por_persona: "/persona",
      por_noche: "/noche",
      por_dia: "/día",
    };
  return (
    <section
      className="section planes-dest-section"
      id="planes"
      aria-labelledby="planes-dest-heading"
    >
      <div className="container">
        <div className="section-header">
          <h2 className="section-title" id="planes-dest-heading">
            Planes destacados
          </h2>
          <p className="section-sub">
            Una muestra de lo que te espera — el catálogo completo tiene mucho
            más para cotizar
          </p>
        </div>
        <div id="planesDestacadosWrap">
          {loading && (
            <div className="planes-catalogo">
              <SkeletonCards count={3} planes />
            </div>
          )}
          <Feedback error={error} />
          {item && (
            <div className="planes-catalogo">
              <div className="spotlight">
                <div
                  className="spotlight-list"
                  role="tablist"
                  aria-label="Planes y servicios destacados"
                >
                  {items.map((i, index) => (
                    <button
                      key={i.id_item}
                      type="button"
                      className={
                        "spotlight-item" + (selected === index ? " active" : "")
                      }
                      role="tab"
                      aria-selected={selected === index}
                      tabIndex={selected === index ? 0 : -1}
                      onClick={() => setSelected(index)}
                      onKeyDown={(e) => {
                        if (["ArrowRight", "ArrowLeft"].includes(e.key)) {
                          e.preventDefault();
                          const next =
                            (index +
                              (e.key === "ArrowRight" ? 1 : -1) +
                              items.length) %
                            items.length;
                          setSelected(next);
                          e.currentTarget.parentElement.children[next].focus();
                        }
                      }}
                    >
                      <span className="spotlight-item-thumb">
                        <img
                          src={asset(i.imagen_item)}
                          alt=""
                          loading="lazy"
                          width="320"
                          height="200"
                          style={{
                            objectPosition: [
                              "50% 50%",
                              "20% 40%",
                              "80% 60%",
                              "35% 75%",
                              "65% 25%",
                            ][index],
                          }}
                        />
                      </span>
                      <span className="spotlight-item-info">
                        <span className="spotlight-item-kind">
                          {types[i.tipo_item]}
                        </span>
                        <span className="spotlight-item-name">
                          {i.nombre_item}
                        </span>
                        <span className="spotlight-item-price">
                          {money(i.precio_base_item)}
                          {units[i.unidad_venta_item]}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
                <div className="spotlight-stage" id="spotlightStage">
                  <div className="spotlight-stage-media">
                    <img
                      src={asset(item.imagen_item)}
                      alt={item.nombre_item}
                      loading="lazy"
                    />
                    <div className="spotlight-stage-price-tag">
                      <span className="spotlight-stage-desde">Desde</span>
                      <span className="spotlight-stage-precio">
                        {money(item.precio_base_item)}
                      </span>
                      <span className="spotlight-stage-unit">
                        {units[item.unidad_venta_item]}
                      </span>
                    </div>
                  </div>
                  <div className="spotlight-stage-content">
                    <div className="spotlight-tags">
                      <span className="plan-cat-tag plan-cat-tag--cat">
                        {types[item.tipo_item]}
                      </span>
                      {destination && (
                        <span className="plan-cat-tag plan-cat-tag--hot">
                          {destination.nombre_destino}
                        </span>
                      )}
                    </div>
                    <h3 className="spotlight-stage-title">
                      {item.nombre_item}
                    </h3>
                    <p className="spotlight-stage-desc">
                      {item.descripcion_item}
                    </p>
                    <div className="spotlight-stage-meta">
                      {[
                        item.ext_duracion_dias_plan &&
                          item.ext_duracion_dias_plan + " días",
                        item.ext_medio_transporte_plan,
                        item.ext_alimentacion_plan,
                      ]
                        .filter(Boolean)
                        .map((t) => (
                          <span key={t}>{t}</span>
                        ))}
                    </div>
                    <Link
                      className="spotlight-stage-cta"
                      to={
                        item.tipo_item === "PLAN"
                          ? "/plan/" + item.id_item
                          : "/catalogo?item=" + item.id_item
                      }
                    >
                      Ver {item.tipo_item === "ACTIVIDAD" ? "esta" : "este"}{" "}
                      {types[item.tipo_item].toLowerCase()}
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          )}
          {!loading && !error && !item && (
            <p>Muy pronto vas a encontrar aquí nuestros planes destacados.</p>
          )}
        </div>
        <div className="section-cta">
          <Link className="btn-primary" to="/catalogo">
            Ver todos los planes
          </Link>
        </div>
      </div>
    </section>
  );
}
