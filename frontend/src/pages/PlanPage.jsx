import { useState, useMemo, useEffect } from "react";
import {
  Link,
  useParams,
  useSearchParams,
  useNavigate,
} from "react-router-dom";
import { useApi } from "../hooks/useApi";
import { useCart } from "../context/CartContext";
import { Feedback } from "../components/common/Feedback";
import PlanGallery from "../components/plan/PlanGallery";
import PlanDetail from "../components/plan/PlanDetail";
import BookingCard from "../components/plan/BookingCard";
import Lightbox from "../components/plan/Lightbox";
import { planModel } from "../utils/planModel";
import { formatCOP, todayISO } from "../utils/format";
import { notifySuccess, showError } from "../services/alerts";
export default function PlanPage() {
  const { id } = useParams(),
    [params] = useSearchParams(),
    navigate = useNavigate(),
    { data, error, loading } = useApi("/catalog"),
    cart = useCart();
  const [people, setPeople] = useState(2),
    [date, setDate] = useState(""),
    [photo, setPhoto] = useState(null),
    [active, setActive] = useState("resumen");
  const model = useMemo(() => (data ? planModel(data) : null), [data]);
  const found = model?.getItem(id || params.get("id"));
  const plan = found?.tipo_item === "PLAN" ? found : null;
  const info = useMemo(
    () =>
      plan && {
        model,
        hotel: model.hotelDe(plan),
        transporte: model.transporteDe(plan),
        actividades: model.actividadesDe(plan),
        itinerario: model.itinerario(plan),
        incluye: model.incluye(plan),
        noIncluye: model.noIncluye(plan),
        photos: model.galeria(plan),
      },
    [model, plan],
  );
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && setPhoto(null);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  const cupos = plan ? model.cupos(plan) : 0;
  const changePeople = (n) =>
    setPeople(Math.max(1, Math.min(cupos || 1, n || 1)));
  function reserve(go) {
    if (!date || date <= todayISO()) {
      showError("Elige una fecha de salida para continuar.");
      return;
    }
    if (people > cupos) {
      showError("No hay cupos suficientes.");
      return;
    }
    if (cart.items.some((i) => i.id === plan.id_item))
      cart.update(plan.id_item, people);
    else cart.add(plan.id_item, people);
    cart.setDate(date);
    if (go) navigate("/reservar");
    else notifySuccess(`"${plan.nombre_item}" se agregó a tu selección.`);
  }
  return (
    <main className="vj-main vj-main--plan">
      <div className="container" id="planRoot">
        {loading ? (
          <div className="vj-loading" role="status">
            <i className="ti ti-loader-2 vj-spin" aria-hidden="true" /> Cargando
            plan…
          </div>
        ) : plan ? (
          <>
            <nav className="vj-crumbs" aria-label="Ruta de navegación">
              <Link to="/">Inicio</Link>
              <span aria-hidden="true">/</span>
              <Link to="/catalogo">Planes</Link>
              <span aria-hidden="true">/</span>
              <span>{plan.nombre_item}</span>
            </nav>
            <PlanGallery
              photos={info.photos}
              name={plan.nombre_item}
              onOpen={setPhoto}
            />
            <div className="vj-layout">
              <PlanDetail
                plan={plan}
                info={info}
                active={active}
                onActive={setActive}
              />
              <BookingCard
                plan={plan}
                cupos={cupos}
                people={people}
                date={date}
                onPeople={changePeople}
                onDate={setDate}
                onReserve={reserve}
              />
            </div>
            <div className="vj-mobilebar" aria-hidden="false">
              <div>
                <span>Desde</span>
                <strong>{formatCOP(plan.precio_base_item)}</strong>
                <small>por persona</small>
              </div>
              <a href="#vjBook" className="btn-primary">
                Reservar
              </a>
            </div>
            <Lightbox
              photos={info.photos}
              index={photo}
              name={plan.nombre_item}
              onChange={setPhoto}
              onClose={() => setPhoto(null)}
            />
          </>
        ) : (
          <div className="vj-empty">
            <i className="ti ti-map-off" />
            <h1>Este plan no está disponible</h1>
            <Feedback error={error} />
            <Link to="/catalogo" className="btn-primary">
              Ver planes
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
