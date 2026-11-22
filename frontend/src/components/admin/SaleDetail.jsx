import { useState } from "react";
import {
  formatCOP,
  formatDate,
  formatDateTime,
  todayISO,
} from "../../utils/format";
const smallBtn = { padding: ".4rem .8rem", fontSize: ".74rem" };
const Muted = ({ children = "—" }) => (
  <span className="cell-muted">{children}</span>
);
const Kv = ({ label, children, total }) => (
  <div className={"vd-kv" + (total ? " vd-kv--total" : "")}>
    <span>{label}</span>
    <b>{children}</b>
  </div>
);
const Group = ({ label, ...props }) => (
  <div className={"form-group" + (props.full ? " full" : "")}>
    <label className="form-label" htmlFor={props.id}>
      {label}
    </label>
    {props.children}
  </div>
);
// Formulario en línea para agregar o editar un servicio de la venta.
function ItemForm({ items, initial, onCancel, onSave, canEditPrice = true }) {
  const first = items[0];
  const [v, setV] = useState({
    item: initial?.id_item_detalle ?? first?.id_item ?? "",
    cant: initial?.cantidad_detalle ?? 1,
    precio: initial
      ? initial.precio_unitario_detalle
      : (first?.precio_base_item ?? 0),
    desc: initial?.descuento_detalle || 0,
    obs: initial?.observaciones_detalle || "",
  });
  const set = (key) => (e) => setV({ ...v, [key]: e.target.value });
  const pickItem = (e) => {
    const item = items.find((i) => String(i.id_item) === e.target.value);
    // Al elegir otro servicio al agregar, se propone su precio base.
    setV({
      ...v,
      item: e.target.value,
      ...(!initial && item && { precio: item.precio_base_item }),
    });
  };
  return (
    <div className="vd-inline-form">
      <Group label="Servicio" full id="vdItem">
        <select
          id="vdItem"
          className="form-input form-select"
          value={v.item}
          onChange={pickItem}
        >
          {items.map((i) => (
            <option key={i.id_item} value={i.id_item}>
              {i.nombre_item} ({i.tipo_item})
              {!initial && ` — ${formatCOP(i.precio_base_item)}`}
            </option>
          ))}
        </select>
      </Group>
      <Group label="Cantidad" id="vdCant">
        <input
          id="vdCant"
          className="form-input"
          type="number"
          min="1"
          value={v.cant}
          onChange={set("cant")}
        />
      </Group>
      <Group label="Precio unitario (COP)" id="vdPrecio">
        <input
          id="vdPrecio"
          className="form-input"
          type="number"
          step="0.01"
          value={v.precio}
          readOnly={!canEditPrice}
          title={canEditPrice ? undefined : "Solo un administrador puede cambiar el precio"}
          onChange={set("precio")}
        />
      </Group>
      <Group label="Descuento (COP)" id="vdDesc">
        <input
          id="vdDesc"
          className="form-input"
          type="number"
          step="0.01"
          value={v.desc}
          readOnly={!canEditPrice}
          title={canEditPrice ? undefined : "Solo un administrador puede poner descuentos"}
          onChange={set("desc")}
        />
      </Group>
      <Group label="Observaciones" id="vdObs">
        <input
          id="vdObs"
          className="form-input"
          type="text"
          placeholder={initial ? undefined : "Opcional"}
          value={v.obs}
          onChange={set("obs")}
        />
      </Group>
      <div className="vd-inline-actions">
        <button type="button" className="btn-cancel" onClick={onCancel}>
          Cancelar
        </button>
        <button
          type="button"
          className="btn-primary"
          style={{ padding: ".5rem 1rem" }}
          onClick={() =>
            onSave({
              id: Number(v.item),
              quantity: Number(v.cant),
              price: Number(v.precio),
              discount: Number(v.desc),
              note: v.obs,
            })
          }
        >
          {initial ? "Guardar" : "Agregar"}
        </button>
      </div>
    </div>
  );
}
// Formulario en línea para registrar un abono.
function PaymentForm({ onCancel, onSave }) {
  const [v, setV] = useState({
    fecha: todayISO(),
    valor: "",
  });
  const set = (key) => (e) => setV({ ...v, [key]: e.target.value });
  return (
    <div className="vd-inline-form">
      <Group label="Fecha" id="vdaFecha">
        <input
          id="vdaFecha"
          className="form-input"
          type="date"
          value={v.fecha}
          onChange={set("fecha")}
        />
      </Group>
      <Group label="Valor (COP)" id="vdaValor">
        <input
          id="vdaValor"
          className="form-input"
          type="number"
          step="0.01"
          min="0"
          placeholder="0"
          value={v.valor}
          onChange={set("valor")}
        />
      </Group>
      <div className="vd-inline-actions">
        <button type="button" className="btn-cancel" onClick={onCancel}>
          Cancelar
        </button>
        <button
          type="button"
          className="btn-primary"
          style={{ padding: ".5rem 1rem" }}
          onClick={() =>
            onSave({
              valor_abono: Number(v.valor),
              fecha_abono: v.fecha,
            })
          }
        >
          Registrar
        </button>
      </div>
    </div>
  );
}
const EmptyRow = ({ cols, children }) => (
  <tr>
    <td
      colSpan={cols}
      className="cell-muted"
      style={{ textAlign: "center", padding: "1.2rem" }}
    >
      {children}
    </td>
  </tr>
);
// Detalle de una venta: datos, cotización, progreso de pago, servicios y abonos.
// `actions` trae las operaciones (cada una devuelve true si se guardó).
export default function SaleDetail({
  DB,
  model,
  saleId,
  actions,
  canDelete = true, // false: oculta los botones de eliminar abonos (los abonos no se borran)
  canRemoveItems = true, // false: oculta el botón de quitar servicios
  canEditPrice = true, // false: precio y descuento de solo lectura (empleado)
}) {
  const [form, setForm] = useState(null); // null | {kind:"add"|"payment"} | {kind:"edit", id}
  const s = model.saleDetail(saleId);
  const { venta, cot } = s;
  const close = () => setForm(null);
  const run =
    (fn) =>
    async (...args) => {
      if (await fn(...args)) close();
    };
  return (
    <>
      <div className="vd-grid">
        <div className="vd-block">
          <div className="vd-block-title">Datos de la venta</div>
          <Kv label="N.º de venta">#{venta.id_venta}</Kv>
          <Kv label="Fecha">{formatDateTime(venta.fecha_venta)}</Kv>
          <Kv label="Comprador">
            {s.comprador ? s.comprador.nombres_usuario : "—"}
          </Kv>
          <Kv label="Método de pago">
            {s.metodoPago ? s.metodoPago.nombre_metodo : "—"}
          </Kv>
          <Kv label="Estado">
            <span
              className={
                "badge badge--" +
                (s.estadoVenta?.descripcion_estado || "").toLowerCase()
              }
            >
              {s.estadoVenta ? s.estadoVenta.descripcion_estado : "—"}
            </span>
          </Kv>
          {s.colegio && <Kv label="Colegio">{s.colegio.nombre_colegio}</Kv>}
        </div>
        <div className="vd-block">
          <div className="vd-block-title">Cotización asociada</div>
          {cot ? (
            <>
              <Kv label="N.º de cotización">#{cot.id_cotizacion}</Kv>
              <Kv label="Destino">
                {s.destino ? s.destino.nombre_destino : "—"}
              </Kv>
              <Kv label="Estado cotización">
                <span className={"badge badge--" + cot.estado_cotizacion}>
                  {cot.estado_cotizacion}
                </span>
              </Kv>
              <Kv label="Subtotal">{formatCOP(cot.subtotal_cotizacion)}</Kv>
              <Kv label="Descuento">{formatCOP(cot.descuento_cotizacion)}</Kv>
              <Kv label={`Impuesto (${cot.porcentaje_impuesto_cotizacion}%)`}>
                {formatCOP(cot.impuesto_cotizacion)}
              </Kv>
              <Kv label="Total" total>
                {formatCOP(cot.total_cotizacion)}
              </Kv>
            </>
          ) : (
            <p className="cell-muted">
              Esta venta no tiene una cotización asociada.
            </p>
          )}
        </div>
      </div>

      <div className="vd-payment">
        <div className="mv-progress-labels" style={{ marginBottom: "6px" }}>
          <span>
            Abonado:{" "}
            <strong style={{ color: "var(--blue-dark)" }}>
              {formatCOP(s.totalAbonado)}
            </strong>
          </span>
          <span>
            Total:{" "}
            <strong style={{ color: "var(--blue-dark)" }}>
              {formatCOP(s.total)}
            </strong>
          </span>
        </div>
        <div className="mv-progress-bar">
          <div
            className="mv-progress-fill"
            style={{ width: s.pct + "%" }}
          ></div>
        </div>
        <div className="mv-progress-labels" style={{ marginTop: "6px" }}>
          <span>{s.pct}% pagado</span>
          <span>
            Saldo pendiente:{" "}
            <strong
              style={{
                color: s.saldo > 0 ? "var(--red)" : "var(--green,#2e7d32)",
              }}
            >
              {formatCOP(s.saldo)}
            </strong>
          </span>
        </div>
      </div>

      <div className="vd-section-head">
        <h4>Servicios incluidos en la venta</h4>
        <button
          type="button"
          className="btn-new"
          style={smallBtn}
          disabled={!cot}
          title={cot ? undefined : "Esta venta no tiene cotización asociada"}
          onClick={() => setForm({ kind: "add" })}
        >
          Agregar servicio
        </button>
      </div>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Servicio</th>
              <th>Cant.</th>
              <th>Precio unit.</th>
              <th>Descuento</th>
              <th>Subtotal</th>
              <th>Fechas</th>
              <th style={{ textAlign: "right" }}>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {s.detalles.length ? (
              s.detalles.map((d) =>
                form?.kind === "edit" && form.id === d.id_detalle_venta ? (
                  <tr key={d.id_detalle_venta}>
                    <td colSpan={7}>
                      <ItemForm
                        items={DB.catalogo_items}
                        initial={d}
                        canEditPrice={canEditPrice}
                        onCancel={close}
                        onSave={run((values) =>
                          actions.saveItem(d.id_detalle_venta, values),
                        )}
                      />
                    </td>
                  </tr>
                ) : (
                  <tr key={d.id_detalle_venta}>
                    <td>
                      <span className="cell-strong">
                        {d.item ? d.item.nombre_item : "#" + d.id_item_detalle}
                      </span>
                      {d.item && (
                        <span
                          className={"badge badge--tipo-" + d.item.tipo_item}
                          style={{ marginLeft: "6px" }}
                        >
                          {d.item.tipo_item}
                        </span>
                      )}
                      {d.observaciones_detalle && (
                        <div className="cell-muted">
                          {d.observaciones_detalle}
                        </div>
                      )}
                    </td>
                    <td>{d.cantidad_detalle}</td>
                    <td>{formatCOP(d.precio_unitario_detalle)}</td>
                    <td>{formatCOP(d.descuento_detalle || 0)}</td>
                    <td className="cell-strong">{formatCOP(d.subtotal)}</td>
                    <td>
                      {d.reserva ? (
                        formatDate(d.reserva.fecha_inicio_reserva) +
                        " – " +
                        formatDate(d.reserva.fecha_fin_reserva)
                      ) : (
                        <Muted />
                      )}
                    </td>
                    <td>
                      <div className="row-actions">
                        <button
                          className="icon-btn icon-btn--edit"
                          title="Editar"
                          onClick={() =>
                            setForm({ kind: "edit", id: d.id_detalle_venta })
                          }
                        >
                          <i className="ti ti-pencil"></i>
                        </button>
                        {canRemoveItems && (
                          <button
                            className="icon-btn icon-btn--del"
                            title="Eliminar"
                            onClick={() => actions.deleteItem(d.id_detalle_venta)}
                          >
                            <i className="ti ti-trash"></i>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ),
              )
            ) : (
              <EmptyRow cols={7}>Sin servicios agregados todavía.</EmptyRow>
            )}
          </tbody>
        </table>
      </div>
      {form?.kind === "add" && (
        <ItemForm
          items={DB.catalogo_items.filter((i) => i.estado_item === "activo")}
          canEditPrice={canEditPrice}
          onCancel={close}
          onSave={run((values) => actions.saveItem(null, values))}
        />
      )}

      <div className="vd-section-head" style={{ marginTop: "1.6rem" }}>
        <h4>Abonos registrados</h4>
        <button
          type="button"
          className="btn-new"
          style={smallBtn}
          onClick={() => setForm({ kind: "payment" })}
        >
          Registrar abono
        </button>
      </div>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Valor</th>
              <th>Usuario</th>
              <th style={{ textAlign: "right" }}>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {s.abonos.length ? (
              s.abonos.map((a) => (
                <tr key={a.id_abono}>
                  <td>{formatDate(a.fecha_abono)}</td>
                  <td className="cell-strong">{formatCOP(a.valor_abono)}</td>
                  <td>
                    {model.getRecord("usuarios", a.id_usuario_abono)
                      ?.nombres_usuario || "—"}
                  </td>
                  <td>
                    <div className="row-actions">
                      {canDelete && (
                        <button
                          className="icon-btn icon-btn--del"
                          title="Eliminar"
                          onClick={() => actions.deletePayment(a.id_abono)}
                        >
                          <i className="ti ti-trash"></i>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <EmptyRow cols={4}>Sin abonos registrados todavía.</EmptyRow>
            )}
          </tbody>
        </table>
      </div>
      {form?.kind === "payment" && (
        <PaymentForm
          onCancel={close}
          onSave={run((values) => actions.savePayment(values))}
        />
      )}
    </>
  );
}
