import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useApi } from "../hooks/useApi";
import { api } from "../services/api";
import {
  showError,
  notifySuccess,
  confirmPassword,
  confirmAction,
} from "../services/alerts";
import { Feedback } from "../components/common/Feedback";
import { SkeletonPage } from "../components/common/Skeleton";
import PortalLayout from "../components/portal/PortalLayout";
import ProfilePanel from "../components/portal/ProfilePanel";
import SecurityPanel from "../components/portal/SecurityPanel";
import HistoryPanel from "../components/portal/HistoryPanel";
import {
  SchoolStats,
  ProfileCard,
  TripSummary,
  TripServices,
  TripTickets,
} from "../components/portal/TripPanels";
import { accountModel, tripModel } from "../utils/portalModel";
// Una sola pantalla para los dos portales: cliente (Mi cuenta) y estudiante (Mi viaje).
export default function PortalPage({ student = false }) {
  const { data: db, loading, error, reload } = useApi("/portal/model"),
    { user, setUser } = useAuth(),
    location = useLocation(),
    navigate = useNavigate(),
    [code, setCode] = useState("");
  const profile = db?.usuarios.find((u) => u.id_usuario === user.id);
  if (loading) return <SkeletonPage />;
  if (error) return <Feedback error={error} />;
  if (!profile) return <Feedback error="No se encontró tu perfil." />;

  const account = accountModel(db, profile),
    trip = tripModel(db, profile);
  const tabs = student
    ? [
        { key: "Resumen", label: "Resumen del viaje", icon: "ti-map-2" },
        {
          key: "Servicios",
          label: "Servicios incluidos",
          icon: "ti-list-details",
          count: trip.detalles.length,
        },
        {
          key: "Boletas",
          label: "Mis boletas",
          icon: "ti-ticket",
          count: trip.boletas.length,
        },
      ]
    : [
        { key: "Perfil", label: "Información personal", icon: "ti-user" },
        { key: "Seguridad", label: "Seguridad", icon: "ti-shield-lock" },
        {
          key: "Historial",
          label: "Historial y reservas",
          icon: "ti-history",
          count: account.cotizaciones.length,
        },
      ];
  const tab =
    tabs.find((t) => t.key.toLowerCase() === location.hash.slice(1))?.key ||
    tabs[0].key;
  const changeTab = (key) =>
    navigate(
      { pathname: location.pathname, hash: key.toLowerCase() },
      { replace: true },
    );

  // Devuelve true si se guardó, para que el formulario se cierre.
  async function saveField(field, value) {
    try {
      const body = field === "correo" ? { email: value } : { phone: value };
      if (body.email && body.email !== user.email) {
        body.currentPassword = await confirmPassword();
        if (!body.currentPassword) return false;
      }
      setUser(await api("/auth/me", { method: "PATCH", body }));
      reload();
      notifySuccess("Datos actualizados correctamente.");
      return true;
    } catch (e) {
      showError(e.message);
      return false;
    }
  }
  async function changePassword(currentPassword, password, confirm) {
    if (password !== confirm) {
      showError("Las contraseñas no coinciden.");
      return false;
    }
    try {
      await api("/auth/password", {
        method: "PATCH",
        body: { currentPassword, password },
      });
      notifySuccess("Contraseña actualizada correctamente.");
      return true;
    } catch (e) {
      showError(e.message);
      return false;
    }
  }
  // Cancelar una reserva sin abonos: los cupos vuelven y la reserva no se reactiva
  async function cancelReservation(id) {
    const ok = await confirmAction(
      "¿Cancelar esta reserva?",
      "Se liberarán los cupos y no podrás reactivarla. Solo se puede cancelar si no tiene abonos.",
      "Cancelar reserva",
    );
    if (!ok) return;
    try {
      await api(`/bookings/${id}/cancel`, { method: "POST" });
      reload();
      notifySuccess("Reserva cancelada.");
    } catch (e) {
      showError(e.message);
    }
  }
  async function addTicket() {
    try {
      await api("/tickets", { method: "POST", body: { code } });
      setCode("");
      reload();
      notifySuccess("Boleta registrada.");
    } catch (e) {
      showError(e.message);
    }
  }

  return student ? (
    <PortalLayout
      variant="estudiante"
      user={user}
      stats={<SchoolStats trip={trip} />}
      tabs={tabs}
      tab={tab}
      onTab={changeTab}
      railExtra={<ProfileCard user={profile} trip={trip} />}
      panels={{
        Resumen: <TripSummary trip={trip} />,
        Servicios: <TripServices db={db} trip={trip} />,
        Boletas: (
          <TripTickets
            user={profile}
            trip={trip}
            code={code}
            onCode={setCode}
            onAdd={addTicket}
          />
        ),
      }}
    />
  ) : (
    <PortalLayout
      variant="cliente"
      user={user}
      stats={
        <>
          <div className="pt-stat">
            <div className="pt-stat-num">{account.cotizaciones.length}</div>
            <div className="pt-stat-label">Cotizaciones</div>
          </div>
          <div className="pt-stat">
            <div className="pt-stat-num">{account.ventas.length}</div>
            <div className="pt-stat-label">Reservas</div>
          </div>
        </>
      }
      tabs={tabs}
      tab={tab}
      onTab={changeTab}
      panels={{
        Perfil: <ProfilePanel db={db} profile={profile} onSave={saveField} />,
        Seguridad: <SecurityPanel onChangePassword={changePassword} />,
        Historial: (
          <HistoryPanel
            db={db}
            cotizaciones={account.cotizaciones}
            onCancel={cancelReservation}
          />
        ),
      }}
    />
  );
}
