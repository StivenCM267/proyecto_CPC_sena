import { Outlet, useLocation } from "react-router-dom";
import { Suspense, useEffect } from "react";
import { SkeletonPage } from "../common/Skeleton";
import Header from "./Header";
import Footer from "./Footer";
import Leo from "../home/Leo";
export default function PublicLayout() {
  const location = useLocation();
  useEffect(() => {
    if (location.hash) {
      const id = setTimeout(
        () =>
          document
            .getElementById(location.hash.slice(1))
            ?.scrollIntoView({ behavior: "smooth" }),
        100,
      );
      return () => clearTimeout(id);
    }
    window.scrollTo(0, 0);
  }, [location]);
  const content = (
    <>
      <Header />
      <Suspense fallback={<SkeletonPage />}>
        <Outlet />
      </Suspense>
      <Footer />
      {location.pathname === "/" && <Leo />}
    </>
  );
  return ["/mi-cuenta", "/mi-viaje"].includes(location.pathname) ? (
    <div className="mv-shell">{content}</div>
  ) : (
    content
  );
}
