import { Link } from "react-router-dom";
export default function Banner({ title, description }) {
  return (
    <section className="cat-banner">
      <div className="container">
        <div className="cat-breadcrumb">
          <Link to="/">Inicio</Link>
          <span>/</span>
          <span>{title}</span>
        </div>
        <h1 className="cat-banner-title">{title}</h1>
        <p className="cat-banner-sub">{description}</p>
      </div>
    </section>
  );
}
