import { homeFor } from "../utils/roles";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";
import RouteStyles from "../components/layout/RouteStyles";
import { Suspense, lazy } from "react";
import { useAuth } from "../context/AuthContext";
import { Feedback } from "../components/common/Feedback";
import { SkeletonPage } from "../components/common/Skeleton";
import PublicLayout from "../components/layout/PublicLayout";
const Home = lazy(() => import("../pages/HomePage")),
  Catalog = lazy(() => import("../pages/CatalogPage")),
  Plan = lazy(() => import("../pages/PlanPage")),
  Builder = lazy(() => import("../pages/BuilderPage")),
  Booking = lazy(() => import("../pages/BookingPage")),
  Login = lazy(() => import("../pages/LoginPage")),
  Recover = lazy(() => import("../pages/RecoverPage")),
  Legal = lazy(() => import("../pages/LegalPage")),
  Account = lazy(() => import("../pages/AccountPage")),
  Trip = lazy(() => import("../pages/TripPage")),
  Admin = lazy(() => import("../pages/AdminPage"));
function Protected({ role, children }) {
  const { user, loading, error } = useAuth(),
    location = useLocation();
  if (loading) return <SkeletonPage />;
  if (error)
    return <Feedback error={"No se pudo verificar la sesión: " + error} />;
  if (!user)
    return (
      <Navigate
        to={
          "/login?next=" +
          encodeURIComponent(
            location.pathname + location.search + location.hash,
          )
        }
        replace
      />
    );
  // `role` puede ser un rol o una lista de roles permitidos
  if (role && ![].concat(role).includes(user.role))
    return <Navigate to={homeFor(user)} replace />;
  return children;
}
function Legacy({ to }) {
  const location = useLocation();
  return <Navigate to={to + location.search + location.hash} replace />;
}
export default function AppRouter() {
  return (
    <BrowserRouter>
      <RouteStyles>
      <Suspense fallback={<SkeletonPage />}>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route index element={<Home />} />
            <Route path="catalogo" element={<Catalog />} />
            <Route path="plan/:id" element={<Plan />} />
            <Route path="plan" element={<Plan />} />
            <Route path="armar-plan" element={<Builder />} />
            <Route path="reservar" element={<Booking />} />
            <Route
              path="terminos-y-condiciones"
              element={<Legal doc="terminos" />}
            />
            <Route
              path="politica-de-privacidad"
              element={<Legal doc="privacidad" />}
            />
            <Route
              path="mi-cuenta"
              element={
                <Protected role="cliente">
                  <Account />
                </Protected>
              }
            />
            <Route
              path="mi-viaje"
              element={
                <Protected role="estudiante">
                  <Trip />
                </Protected>
              }
            />
            <Route
              path="*"
              element={
                <main className="vj-main container">
                  <h1>Página no encontrada</h1>
                  <a href="/">Volver al inicio</a>
                </main>
              }
            />
          </Route>
          <Route path="login" element={<Login />} />
          <Route
            path="recuperar-contrasena"
            element={<Recover mode="request" />}
          />
          <Route
            path="restablecer-contrasena"
            element={<Recover mode="reset" />}
          />
          <Route
            path="admin"
            element={
              <Protected role={["admin", "empleado"]}>
                <Admin />
              </Protected>
            }
          />
          {Object.entries({
            "index.html": "/",
            "catalogo.html": "/catalogo",
            "plan.html": "/plan",
            "armar-plan.html": "/armar-plan",
            "reservar.html": "/reservar",
            "login.html": "/login",
            "mi-cuenta.html": "/mi-cuenta",
            "mi-viaje.html": "/mi-viaje",
            "admin.html": "/admin",
          }).map(([old, to]) => (
            <Route key={old} path={old} element={<Legacy to={to} />} />
          ))}
        </Routes>
      </Suspense>
      </RouteStyles>
    </BrowserRouter>
  );
}
