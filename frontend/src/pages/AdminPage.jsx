import { useMemo, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useApi } from "../hooks/useApi";
import { api } from "../services/api";
import { confirmAction, showError, notifySuccess } from "../services/alerts";
import { ENTITIES, CATALOG_SUBTYPES } from "../data/adminSchema";
import { adminModel } from "../utils/adminModel";
import AdminSidebar from "../components/admin/AdminSidebar";
import AdminDashboard from "../components/admin/AdminDashboard";
import AdminModal from "../components/admin/AdminModal";
import DataTable from "../components/admin/DataTable";
import FilterBar from "../components/admin/FilterBar";
import Pagination from "../components/admin/Pagination";
import {
  filterSpecs,
  applyFilters,
  sortRows,
  activeCount,
} from "../utils/adminFilters";
import RecordForm from "../components/admin/RecordForm";
import UsuarioForm from "../components/admin/UsuarioForm";
import SaleDetail from "../components/admin/SaleDetail";
import { Feedback } from "../components/common/Feedback";
import { SkeletonTable } from "../components/common/Skeleton";
// El detalle de venta guarda los servicios por posición dentro de la venta.
export default function AdminPage() {
  const { user, logout } = useAuth(),
    navigate = useNavigate(),
    { data: db, error, loading, reload } = useApi("/admin/model");
  // Permisos del rol (vienen del backend al iniciar sesión): can("ventas", "editar")
  const can = (sectionKey, action) =>
    Boolean(user.permissions?.[sectionKey]?.includes(action));
  const [section, setSection] = useState("dashboard"),
    [search, setSearch] = useState(""),
    [menu, setMenu] = useState(false),
    [edit, setEdit] = useState(null), // { key, row } al crear o editar un registro
    [saleId, setSaleId] = useState(null), // venta abierta en el detalle
    [busy, setBusy] = useState(false),
    [type, setType] = useState("PLAN"),
    [filters, setFilters] = useState({}),
    [sort, setSort] = useState(null),
    [page, setPage] = useState(1),
    [pageSize, setPageSize] = useState(25);
  const model = useMemo(() => (db ? adminModel(db) : null), [db]);
  const cfg = ENTITIES[section];
  const specs = useMemo(() => filterSpecs(section, db), [section, db]);
  const filtered = useMemo(() => {
    if (!cfg || !model) return [];
    const text = search.trim().toLowerCase();
    const found = (db?.[section] || []).filter((r) =>
      model.searchText(section, r).includes(text),
    );
    return sortRows(applyFilters(found, filters, specs), sort, section, model);
  }, [cfg, db, model, section, search, filters, specs, sort]);
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize)),
    currentPage = Math.min(page, pages),
    rows = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    filtering = Boolean(search) || activeCount(filters) > 0;
  const changeFilters = (next) => {
    setFilters(next);
    setPage(1);
  };
  const clearFilters = () => {
    setFilters({});
    setSearch("");
    setPage(1);
  };
  // Clic en un encabezado: ascendente, descendente y sin orden.
  const toggleSort = (col) => {
    setSort((s) =>
      s?.col !== col
        ? { col, dir: "asc" }
        : s.dir === "asc"
          ? { col, dir: "desc" }
          : null,
    );
    setPage(1);
  };
  const closeModal = () => {
    setEdit(null);
    setSaleId(null);
  };
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") {
        setEdit(null);
        setSaleId(null);
        setMenu(false);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  function goTo(key) {
    setSection(key);
    setSearch("");
    setFilters({});
    setSort(null);
    setPage(1);
    setMenu(false);
  }
  function openEdit(key, row) {
    setType(row?.tipo_item || "PLAN");
    setEdit({ key, row });
    setSaleId(null);
  }
  // Ejecuta una operación contra la API y refresca; devuelve true si salió bien.
  async function attempt(operation, message) {
    try {
      await operation();
      reload();
      if (message) notifySuccess(message);
      return true;
    } catch (e) {
      showError(e.message);
      return false;
    }
  }
  async function remove(key, id) {
    if (!can(key, "eliminar"))
      return showError("No tienes permiso para eliminar registros.");
    const ok = await confirmAction(
      "¿Eliminar este registro?",
      "Esta acción modificará los datos guardados.",
      "Eliminar",
    );
    if (ok)
      await attempt(
        () => api(`/admin/model/${key}/${id}`, { method: "DELETE" }),
        "Registro eliminado",
      );
  }
  async function save(e) {
    e.preventDefault();
    if (!can(edit.key, edit.row ? "editar" : "crear")) {
      showError("No tienes permiso para esta acción.");
      return;
    }
    if (e.currentTarget.querySelector('[data-uploading="true"]')) {
      showError("Espera a que termine de subirse la imagen para guardar.");
      return;
    }
    const all = Object.fromEntries(new FormData(e.currentTarget));
    const fields = [
      ...ENTITIES[edit.key].fields,
      ...(edit.key === "catalogo_items" ? CATALOG_SUBTYPES[type] || [] : []),
    ];
    const body = { ...edit.row };
    for (const f of fields) {
      if (!(f.key in all)) continue; // campo que no se muestra en este formulario
      const v = all[f.key];
      if (f.type === "password" && !v) continue;
      if (f.required && !f.requiredOnCreateOnly && !String(v ?? "").trim()) {
        showError("Completa: " + f.label);
        return;
      }
      body[f.key] = ["number", "fk", "fk-item"].includes(f.type)
        ? v === ""
          ? null
          : Number(v)
        : v;
    }
    setBusy(true);
    const id = edit.row?.[ENTITIES[edit.key].pk];
    const ok = await attempt(
      () =>
        api("/admin/model/" + edit.key + (id ? "/" + id : ""), {
          method: id ? "PUT" : "POST",
          body,
        }),
      "Registro guardado",
    );
    setBusy(false);
    if (ok) setEdit(null);
  }
  // Operaciones del detalle de venta (servicios y abonos).
  const saleActions = {
    saveItem: (detailId, body) =>
      attempt(
        () =>
          detailId
            ? api(`/admin/bookings/${saleId}/items/${detailId}`, {
                method: "PUT",
                body,
              })
            : api(`/admin/bookings/${saleId}/items`, { method: "POST", body }),
        "Servicios actualizados",
      ),
    deleteItem: async (detailId) => {
      const ok = await confirmAction(
        "¿Quitar servicio?",
        "Se recalcularán el total y los cupos. Si es el último servicio, la venta se cancelará.",
        "Quitar",
      );
      if (ok)
        await attempt(() =>
          api(`/admin/bookings/${saleId}/items/${detailId}`, {
            method: "DELETE",
          }),
        );
    },
    savePayment: (values) =>
      attempt(
        () =>
          api("/admin/model/abonos", {
            method: "POST",
            body: { id_venta_abono: saleId, ...values },
          }),
        "Abono registrado",
      ),
    deletePayment: (id) => remove("abonos", id),
  };
  // Cancelar una venta (regla 10): solo si no tiene abonos; los cupos vuelven
  async function cancelSale(id) {
    const ok = await confirmAction(
      "¿Cancelar esta venta?",
      "Se liberarán los cupos y la venta no se podrá reactivar. Solo se puede cancelar si no tiene abonos.",
      "Cancelar venta",
    );
    if (ok)
      await attempt(
        () => api(`/admin/bookings/${id}/cancel`, { method: "POST" }),
        "Venta cancelada",
      );
  }
  const editing = edit && ENTITIES[edit.key];
  return (
    <>
      <div className="admin-shell" id="adminShell">
        <button
          className="sidebar-toggle"
          aria-label="Abrir menú"
          onClick={() => setMenu(true)}
        >
          <i className="ti ti-menu-2" />
        </button>
        <div
          className={"sidebar-scrim" + (menu ? " show" : "")}
          onClick={() => setMenu(false)}
        />
        <AdminSidebar
          db={db}
          user={user}
          section={section}
          open={menu}
          onSection={goTo}
          onLogout={async () => {
            await logout();
            navigate("/");
          }}
          can={can}
        />
        <div className="admin-main">
          <header className="admin-topbar">
            <div className="admin-topbar-title">
              <h1>{cfg?.label || "Panel general"}</h1>
              <p>
                {cfg
                  ? `${db?.[section]?.length || 0} registro(s) en total`
                  : "Resumen de la operación de CPC Turismo"}
              </p>
            </div>
            <div className="admin-topbar-actions">
              {cfg && (
                <>
                  <div className="admin-search">
                    <i className="ti ti-search" />
                    <input
                      type="text"
                      placeholder={
                        "Buscar en " + cfg.label.toLowerCase() + "..."
                      }
                      value={search}
                      onChange={(e) => {
                        setSearch(e.target.value);
                        setPage(1);
                      }}
                    />
                  </div>
                  {can(section, "crear") && (
                    <button
                      className="btn-new"
                      id="btnNewRecord"
                      onClick={() => openEdit(section, null)}
                    >
                      Nuevo
                    </button>
                  )}
                </>
              )}
            </div>
          </header>
          <main className="admin-content" role="main">
            {loading ? (
              <SkeletonTable />
            ) : error ? (
              <Feedback error={error} />
            ) : section === "dashboard" ? (
              <AdminDashboard DB={db} model={model} />
            ) : (
              <div className="panel-card">
                <div className="panel-header">
                  <h2>{cfg.label}</h2>
                  <span className="panel-header-meta">
                    {filtering
                      ? `${filtered.length} de ${db[section].length} resultado(s)`
                      : ""}
                  </span>
                </div>
                <FilterBar
                  specs={specs}
                  filters={filters}
                  onChange={changeFilters}
                  onClear={clearFilters}
                  total={db[section].length}
                  shown={filtered.length}
                />
                <div className="table-wrap">
                  {rows.length ? (
                    <DataTable
                      section={section}
                      rows={rows}
                      model={model}
                      onView={(id) => {
                        setSaleId(id);
                        setEdit(null);
                      }}
                      onEdit={(row) => openEdit(section, row)}
                      onRemove={(id) => remove(section, id)}
                      onCancel={cancelSale}
                      can={(action) => can(section, action)}
                      sort={sort}
                      onSort={toggleSort}
                    />
                  ) : (
                    <div className="empty-state">
                      <i className="ti ti-inbox" />
                      <p>
                        {filtering
                          ? "No se encontraron resultados con esos filtros."
                          : `Todavía no hay ${cfg.label.toLowerCase()} registrados.`}
                      </p>
                      {filtering && (
                        <button
                          type="button"
                          className="adm-clear"
                          onClick={clearFilters}
                        >
                          Limpiar filtros
                        </button>
                      )}
                    </div>
                  )}
                </div>
                <Pagination
                  page={currentPage}
                  pageSize={pageSize}
                  total={filtered.length}
                  onPage={setPage}
                  onPageSize={(n) => {
                    setPageSize(n);
                    setPage(1);
                  }}
                />
              </div>
            )}
          </main>
        </div>
      </div>

      {edit && (
        <AdminModal
          onClose={closeModal}
          title={
            edit.row
              ? `Editar ${editing.labelSingular.toLowerCase()} #${edit.row[editing.pk]}`
              : `Nuevo ${editing.labelSingular.toLowerCase()}`
          }
        >
          <form id="recordForm" noValidate onSubmit={save}>
            <div className="modal-body">
              <div
                className="form-grid"
                onChange={(e) =>
                  e.target.name === "tipo_item" && setType(e.target.value)
                }
              >
                {edit.key === "usuarios" ? (
                  <UsuarioForm
                    key={"usuarios" + (edit.row?.[editing.pk] ?? "new")}
                    row={edit.row}
                    model={model}
                  />
                ) : (
                  <RecordForm
                    key={edit.key + (edit.row?.[editing.pk] ?? "new")}
                    entityKey={edit.key}
                    row={edit.row}
                    type={type}
                    model={model}
                  />
                )}
              </div>
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="btn-cancel"
                id="btnCancelForm"
                onClick={() => setEdit(null)}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="btn-primary"
                style={{ padding: ".6rem 1.3rem" }}
                disabled={busy}
              >
                Guardar
              </button>
            </div>
          </form>
        </AdminModal>
      )}
      {saleId && (
        <AdminModal
          large
          title={`Detalle de venta #${saleId}`}
          onClose={closeModal}
        >
          <div className="modal-body">
            <SaleDetail
              DB={db}
              model={model}
              saleId={saleId}
              actions={saleActions}
              canDelete={can("abonos", "eliminar")}
              canRemoveItems={can("ventas", "editar")}
              canEditPrice={user.role === "admin"}
            />
          </div>
          <div className="modal-footer">
            <button className="btn-cancel" onClick={() => setSaleId(null)}>
              Cerrar
            </button>
          </div>
        </AdminModal>
      )}
    </>
  );
}
