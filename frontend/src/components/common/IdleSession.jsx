import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../services/api";
import Modal from "./Modal";
const KEY = "cpc-react-activity";
const LIMIT = 24 * 60 * 60 * 1000;
export default function IdleSession() {
  const { user, setUser } = useAuth();
  const [remaining, setRemaining] = useState(null);
  useEffect(() => {
    if (!user) {
      setRemaining(null);
      return;
    }
    let ending = false,
      lastWrite = 0;
    const touch = () => {
      const now = Date.now();
      if (now - lastWrite > 1000) {
        localStorage.setItem(KEY, String(now));
        lastWrite = now;
      }
    };
    touch();
    const events = ["pointerdown", "keydown", "scroll", "touchstart"];
    events.forEach((e) => window.addEventListener(e, touch, { passive: true }));
    const timer = setInterval(async () => {
      const left =
        LIMIT - (Date.now() - Number(localStorage.getItem(KEY) || Date.now()));
      setRemaining(left <= 15000 ? Math.max(0, Math.ceil(left / 1000)) : null);
      if (left <= 0 && !ending) {
        ending = true;
        try {
          await api("/auth/logout", { method: "POST" });
        } catch {
          /* La sesión local se cierra aunque no haya conexión. */
        } finally {
          setUser(null);
          localStorage.setItem("cpc-session-change", String(Date.now()));
        }
      }
    }, 1000);
    return () => {
      clearInterval(timer);
      events.forEach((e) => window.removeEventListener(e, touch));
    };
  }, [user?.id, setUser]);
  function keep() {
    localStorage.setItem(KEY, String(Date.now()));
    setRemaining(null);
  }
  return user && remaining !== null ? (
    <Modal title="Tu sesión está por cerrarse" onClose={keep}>
      <p>Se cerrará por inactividad en {remaining} segundos.</p>
      <button className="btn-primary" onClick={keep}>
        Seguir conectado
      </button>
    </Modal>
  ) : null;
}
