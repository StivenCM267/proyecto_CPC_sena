import { Link } from "react-router-dom";
import { useCart } from "../../context/CartContext";
export default function CartButton() {
  const { items } = useCart();
  const count = items.length;
  return (
    <Link
      to="/reservar"
      className="header-cart"
      aria-label={count ? `Mi reserva (${count} servicios)` : "Mi reserva"}
      title="Mi reserva"
    >
      <i className="ti ti-shopping-bag" aria-hidden="true" />
      <span className="header-cart-count" hidden={!count}>
        {count}
      </span>
    </Link>
  );
}
