import initial from '../src/data/simulation.json' with {type:'json'};
import { testDatabase } from "../../backend/test/helpers.js";
import test from "node:test";
import { readFileSync } from "node:fs";
import { createDemoAccounts, demoAccounts } from "../../backend/src/services/demoAccounts.js";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { JSDOM, VirtualConsole } from "jsdom";
import { build } from "esbuild";
import { openDatabase } from "../../backend/src/config/database.js";
import { createApp } from "../../backend/src/app.js";
import { hashPassword } from "../../backend/src/auth/auth.service.js";
test("React: rutas públicas, protección de acceso y carrito", async t => {
  const db = await testDatabase(t);
  await db.prepare("INSERT INTO users(name,email,password,role) VALUES (?,?,?,'admin')").run("Admin", "admin@example.com", await hashPassword("Test-Only-1234"));
  await createDemoAccounts(db);
  const server = createApp(db).listen(0);
  await new Promise(r => server.once("listening", r));
  t.after(() => {
    server.close();
  });
  const origin = "http://localhost:" + server.address().port;
  const result = await build({
    entryPoints: [fileURLToPath(new URL("../src/main.jsx", import.meta.url))],
    bundle: true,
    write: false,
    format: "iife",
    jsx: "automatic",
    loader: {
      ".css": "empty"
    },
    plugins: [{
      name: "css-url",
      setup(b) {
        b.onResolve({
          filter: /\.css\?url$/
        }, args => ({
          path: args.path,
          namespace: "empty-url"
        }));
        b.onLoad({
          filter: /.*/,
          namespace: "empty-url"
        }, () => ({
          contents: 'export default ""',
          loader: "js"
        }));
      }
    }],
    define: {
      "process.env.NODE_ENV": '"production"'
    }
  });
  let cookie = "";
  const errors = [];
  async function open(route, title, storage = {}) {
    const vc = new VirtualConsole();
    vc.on("jsdomError", e => {
      if (!e.message.includes("Not implemented")) errors.push(e.message);
    });
    const dom = new JSDOM('<div id="root"></div>', {
      url: origin + route,
      runScripts: "dangerously",
      pretendToBeVisual: true,
      virtualConsole: vc
    });
    const w = dom.window;
    const csrf = cookie.split("; ").find(c => c.startsWith("cpc_csrf="));
    if (csrf) w.document.cookie = csrf + "; Path=/";
    for (const [key, value] of Object.entries(storage)) w.localStorage.setItem(key, value);
    w.matchMedia = () => ({
      matches: false,
      addEventListener() {},
      removeEventListener() {}
    });
    w.AbortController = globalThis.AbortController;
    w.AbortSignal = globalThis.AbortSignal;
    w.fetch = async (url, options = {}) => {
      assert.ok(new URL(url, w.location.href).pathname.startsWith('/api/auth/'), 'El navegador solo debe llamar al backend para autenticación: '+url);
      const response = await fetch(new URL(url, w.location.href), {
        ...options,
        headers: {
          ...options.headers,
          cookie
        }
      });
      const set = response.headers.get("set-cookie");
      if (set) {
        cookie = response.headers.getSetCookie().map(c => c.split(";")[0]).join("; ");
        const csrf=cookie.split('; ').find(c=>c.startsWith('cpc_csrf='));if(csrf)w.document.cookie=csrf+'; Path=/';
      }
      return response;
    };
    w.scrollTo = () => {};
    w.HTMLElement.prototype.scrollIntoView = () => {};
    w.HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    w.HTMLDialogElement.prototype.close = function () {
      this.open = false;
    };
    w.eval(result.outputFiles[0].text);
    for (let i = 0; i < 100; i++) {
      if (w.document.body.textContent.includes(title)) break;
      await new Promise(r => setTimeout(r, 30));
    }
    return dom;
  }
  for (const [route, title] of [["/", "Momentos"], ["/catalogo", "Cartagena Histórica"], ["/plan/2", "Itinerario día a día"], ["/armar-plan", "Dónde dormir"], ["/reservar", "Tu selección está vacía"], ["/login", "Inicia sesión"], ["/admin", "Inicia sesión"]]) {
    await t.test(route, async () => {
      const dom = await open(route, title);
      try {
        assert.ok(dom.window.document.body.textContent.includes(title));
        const references = route === "/" ? [["index.html", ".site-footer"], ["index.html", ".header-logo"], ["index.html", "#informacion"]] : route === "/catalogo" ? [["catalogo.html", ".cat-banner"]] : route === "/armar-plan" ? [["armar-plan.html", ".cat-banner"]] : route === "/login" ? [["login.html", ".auth-side"]] : [];
        for (const [file, selector] of references) {
          const reference = new JSDOM(readFileSync(new URL("./fixtures/original/" + file, import.meta.url), "utf8"));
          function shape(node) {
            if (node.nodeType === 3) return node.textContent.trim().replace(/\s+/g, " ");
            if (node.nodeType !== 1) return null;
            const dynamic = ["infoCarouselDots"];
            return [node.tagName, (node.getAttribute("class") || "").replace(/side-copy-block active/, "side-copy-block"), dynamic.includes(node.id) ? [] : [...node.childNodes].map(shape).filter(Boolean)];
          }
          assert.deepEqual(shape(dom.window.document.querySelector(selector)), shape(reference.window.document.querySelector(selector)), file + " " + selector + " conserva estructura y texto originales");
          reference.window.close();
        }
        if (route === "/login") {
          const doc = dom.window.document;
          assert.equal(doc.querySelectorAll("#authShell .form-pane").length, 2);
          assert.ok(doc.querySelector("#formLogin .input-wrap .ti-mail"));
          assert.ok(doc.querySelector("#formRegister #rg_tipo_doc"));
          assert.deepEqual([...doc.querySelectorAll("link[data-cpc-page-style]")].map(l => new URL(l.href).pathname), ["/css/main.css", "/css/login.css", "/css/cpc-account.css", "/css/theme.css", "/css/react-login.css"]);
          doc.querySelector("#sideSwitchBtn").click();
          await new Promise(r => setTimeout(r, 30));
          assert.ok(doc.querySelector("#authShell").classList.contains("show-register"));
          doc.querySelector("#sideSwitchBtn").click();
          await new Promise(r => setTimeout(r, 30));
          assert.ok(!doc.querySelector("#authShell").classList.contains("show-register"));
        }
      } finally {
        dom.window.close();
      }
    });
  }
  for (const account of demoAccounts) {
    const login = await fetch(origin + "/api/auth/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-cpc-client": "web"
      },
      body: JSON.stringify({
        email: account.email,
        password: account.password
      })
    });
    cookie = login.headers.getSetCookie().map(c => c.split(";")[0]).join("; ");
    const target = account.role === "admin" ? "/admin" : account.role === "estudiante" ? "/mi-viaje" : "/mi-cuenta";
    const title = account.role === "admin" ? "Últimas ventas" : account.role === "estudiante" ? "Resumen del viaje" : "Información personal";
    for (const route of [target, target + ".html", ...["/admin", "/mi-cuenta", "/mi-viaje"].filter(p => p !== target)]) {
      await t.test(account.role + " accede desde " + route, async () => {
        const dom = await open(route, title);
        try {
          const doc = dom.window.document;
          assert.equal(dom.window.location.pathname, target);
          assert.ok(doc.body.textContent.includes(title));
          if (account.role === "admin") {
            assert.ok(doc.querySelector(".admin-sidebar .nav-item"));
            assert.ok(doc.querySelector(".stats-grid .stat-card"));
            if (route === target) {
              const nav = [...doc.querySelectorAll(".admin-sidebar .nav-item")].slice(1);
              for (const button of nav) {
                button.click();
                await new Promise(r => setTimeout(r, 25));
                assert.ok(doc.querySelector(".panel-card"), button.textContent);
                doc.querySelector("#btnNewRecord").click();
                await new Promise(r => setTimeout(r, 25));
                assert.ok(doc.querySelector("#recordForm .form-grid"), button.textContent);
                const select = doc.querySelector('[name="tipo_item"]');
                if (select) {
                  for (const type of ["HOTEL", "TRANSPORTE", "ACTIVIDAD", "EXTRA", "PLAN"]) {
                    select.value = type;
                    select.dispatchEvent(new dom.window.Event("change", {
                      bubbles: true
                    }));
                    await new Promise(r => setTimeout(r, 20));
                    assert.equal(select.value, type);
                  }
                }
                doc.querySelector("#btnCancelForm").click();
                await new Promise(r => setTimeout(r, 25));
              }
            }
          } else {
            assert.equal(doc.body.className, "admin-body mv-body");
            assert.ok(doc.querySelector(".mv-shell .pt-layout .pt-nav"));
            assert.ok(doc.querySelector(".header-inner > .header-cart"));
            assert.equal(doc.querySelector(".quote-fab"), null);
            if (route === target) {
              const tab = doc.querySelector(account.role === "estudiante" ? "#mvTabBoletasBtn" : "#mcTabSeguridadBtn");
              tab.click();
              await new Promise(r => setTimeout(r, 80));
              assert.ok(doc.querySelector(account.role === "estudiante" ? ".mv-add-boleta .pt-input" : ".pt-form .pt-pass"));
              doc.querySelector(".account-chip").click();
              await new Promise(r => setTimeout(r, 20));
              assert.ok(doc.querySelector('.account-menu.open a[href="' + target + '"]'));
            }
          }
        } finally {
          dom.window.close();
        }
      });
    }
  }
  await t.test("Agregar servicio actualiza el carrito React", async () => {
    const dom = await open("/catalogo", "Cartagena Histórica");
    try {
      const w = dom.window;
      const csrf = cookie.split("; ").find(c => c.startsWith("cpc_csrf="));
      if (csrf) w.document.cookie = csrf + "; Path=/";
      [...w.document.querySelectorAll("button")].find(b => b.textContent === "Hoteles").click();
      await new Promise(r => setTimeout(r, 40));
      [...w.document.querySelectorAll("button")].find(b => b.textContent === "Agregar").click();
      await new Promise(r => setTimeout(r, 50));
      assert.equal(w.document.querySelector(".header-inner > .header-cart .header-cart-count").textContent, "1");
      assert.ok(w.document.querySelector(".header-inner > .header-cart"));
      assert.ok(JSON.parse(w.localStorage.getItem("cpc-react-cart")).length > 0);
    } finally {
      dom.window.close();
    }
  });
  await t.test("Reserva original y confirmación Swal para vaciar", async () => {
    cookie = "";
    const catalog = {items:initial.catalogo_items,paymentMethods:initial.metodos_pagos};
    const items = [{
      id: catalog.items[0].id_item,
      quantity: 2
    }];
    const dom = await open("/reservar", "Vaciar selección", {
      "cpc-react-cart": JSON.stringify(items)
    });
    try {
      const doc = dom.window.document;
      assert.ok(doc.querySelector(".rs-grid > .rs-main"));
      assert.ok(doc.querySelector(".rs-grid > .rs-summary"));
      assert.equal(doc.querySelectorAll(".rs-mode").length, 3);
      assert.equal(doc.querySelectorAll(".rs-method").length, catalog.paymentMethods.length);
      assert.ok(doc.querySelector("#guest-document"));
      const empty = [...doc.querySelectorAll("button")].find(b => b.textContent === "Vaciar selección");
      empty.click();
      await new Promise(r => setTimeout(r, 70));
      assert.ok(doc.querySelector(".swal2-popup"));
      doc.querySelector(".swal2-cancel").click();
      await new Promise(r => setTimeout(r, 70));
      assert.equal(JSON.parse(dom.window.localStorage.getItem("cpc-react-cart")).length, 1);
      empty.click();
      await new Promise(r => setTimeout(r, 70));
      doc.querySelector(".swal2-confirm").click();
      await new Promise(r => setTimeout(r, 70));
      assert.ok(doc.body.textContent.includes("Tu selección está vacía"));
      assert.equal(JSON.parse(dom.window.localStorage.getItem("cpc-react-cart")).length, 0);
    } finally {
      dom.window.close();
    }
  });

  await t.test("Formulario React inicia sesión y redirige los tres roles",async()=>{
    for(const account of demoAccounts){
      cookie='';const dom=await open('/login','Inicia sesión');
      try{
        const w=dom.window,doc=w.document,form=doc.querySelector('#formLogin');
        form.querySelector('[name="email"]').value=account.email;
        form.querySelector('[name="password"]').value=account.password;
        form.dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
        const target=account.role==='admin'?'/admin':account.role==='estudiante'?'/mi-viaje':'/mi-cuenta';
        for(let n=0;n<150&&w.location.pathname!==target;n++)await new Promise(r=>setTimeout(r,30));
        assert.equal(w.location.pathname,target,doc.body.textContent);
      }finally{dom.window.close();}
    }
  });
  await t.test("Formulario React registra estudiante con colegio y curso reales",async()=>{
    cookie='';const dom=await open('/login','Inicia sesión');
    try{
      const w=dom.window,doc=w.document;
      doc.querySelector('#sideSwitchBtn').click();await new Promise(r=>setTimeout(r,50));
      const form=doc.querySelector('#formRegister');
      const fill=(name,value)=>{form.querySelector('[name="'+name+'"]').value=value;};
      fill('name','Alumno desde React');fill('email','react-student@example.com');fill('password','AlumnoReact123!');fill('confirm','AlumnoReact123!');fill('documentType','TI');fill('document','123456789');
      form.querySelector('[name="terms"]').checked=true;
      doc.querySelector('.school-toggle input').click();await new Promise(r=>setTimeout(r,40));
      const school=form.querySelector('[name="school"]');school.value=school.options[1].value;school.dispatchEvent(new w.Event('change',{bubbles:true}));await new Promise(r=>setTimeout(r,40));
      const course=form.querySelector('[name="course"]');course.value=course.options[1].value;course.dispatchEvent(new w.Event('change',{bubbles:true}));await new Promise(r=>setTimeout(r,40));
      fill('password','AlumnoReact123!');fill('confirm','AlumnoReact123!');
      form.dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
      for(let n=0;n<150&&w.location.pathname!=='/mi-viaje';n++)await new Promise(r=>setTimeout(r,30));
      assert.equal(w.location.pathname,'/mi-viaje',doc.body.textContent);
      const u=await db.prepare('SELECT * FROM users WHERE email=?').get('react-student@example.com');assert.ok(JSON.parse(u.profile).schoolId&&JSON.parse(u.profile).courseId);assert.equal(u.role,'estudiante');
      for(let n=0;n<100&&!doc.body.textContent.includes('Resumen del viaje');n++)await new Promise(r=>setTimeout(r,30));
      assert.ok(doc.body.textContent.includes('Resumen del viaje'));
      dom.window.close();
      // Expiración real en SQL: una petición desde React renueva automáticamente.
      await db.prepare('UPDATE auth_sessions SET access_expires_at=? WHERE user_id=?').run(Date.now()-1,u.id);
      const next=await open('/mi-viaje','Resumen del viaje');assert.equal(next.window.location.pathname,'/mi-viaje');assert.ok(next.window.document.body.textContent.includes('Resumen del viaje'));next.window.close();
      await db.prepare('UPDATE auth_sessions SET refresh_expires_at=? WHERE user_id=?').run(Date.now()-1,u.id);
      const expired=await open('/mi-viaje','Inicia sesión');assert.equal(expired.window.location.pathname,'/login');expired.window.close();
    }finally{dom.window.close();}
  });
  await t.test("Pantallas convertidas a React: edición, contraseña, boletas, abonos y reserva", async () => {
    const wait = (ms = 80) => new Promise(r => setTimeout(r, ms));
    const typeInto = (w, el, value) => {
      Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value").set.call(el, value);
      el.dispatchEvent(new w.Event("input", {bubbles: true}));
    };
    const byText = (doc, selector, text) => [...doc.querySelectorAll(selector)].find(e => e.textContent.trim().includes(text));
    async function signIn(role) {
      const account = demoAccounts.find(a => a.role === role);
      const login = await fetch(origin + "/api/auth/login", {
        method: "POST",
        headers: {"Content-Type": "application/json", "x-cpc-client": "web"},
        body: JSON.stringify({email: account.email, password: account.password})
      });
      cookie = login.headers.getSetCookie().map(c => c.split(";")[0]).join("; ");
    }
    // Estudiante: registrar una boleta
    await signIn("estudiante");
    let dom = await open("/mi-viaje#boletas", "Mis boletas");
    try {
      const doc = dom.window.document;
      typeInto(dom.window, doc.querySelector(".mv-add-boleta .pt-input"), "CPC-2026-000999");
      doc.querySelector(".mv-add-boleta .pt-btn").click();
      await wait(200);
      assert.ok([...doc.querySelectorAll(".mv-ticket-num")].some(n => n.textContent === "CPC-2026-000999"));
      assert.equal(doc.querySelector(".mv-add-boleta .pt-input").value, "");
    } finally { dom.window.close(); }
    // Cliente: medidor de contraseña y edición del teléfono
    await signIn("cliente");
    dom = await open("/mi-cuenta#seguridad", "Información personal");
    try {
      const doc = dom.window.document;
      typeInto(dom.window, doc.querySelector("#mcClaveNueva"), "Abcdef12");
      await wait(40);
      assert.equal(doc.querySelector(".pt-meter").getAttribute("data-level"), "4");
      assert.equal(doc.querySelector(".pt-meter-label").textContent, "Segura");
      assert.equal(doc.querySelectorAll(".pt-reqs li.ok").length, 4);
      doc.querySelector(".pt-pass-toggle").click();
      await wait(40);
      assert.equal(doc.querySelector("#mcClaveActual").type, "text");
    } finally { dom.window.close(); }
    dom = await open("/mi-cuenta", "Información personal");
    try {
      const doc = dom.window.document;
      const row = [...doc.querySelectorAll(".pt-row")].find(r => r.textContent.includes("Teléfono de contacto"));
      row.querySelector(".pt-btn--ghost").click();
      await wait(40);
      assert.equal(row.querySelector("form.pt-edit").hidden, false);
      typeInto(dom.window, row.querySelector("input[name=telefono]"), "3109998877");
      row.querySelector("form.pt-edit").dispatchEvent(new dom.window.Event("submit", {bubbles: true, cancelable: true}));
      await wait(300);
      assert.equal(row.querySelector(".pt-row-value").textContent, "3109998877");
      assert.equal(row.querySelector("form.pt-edit").hidden, true);
    } finally { dom.window.close(); }
    // Administrador: detalle de venta con abonos y edición en línea de servicios
    await signIn("admin");
    dom = await open("/admin", "Últimas ventas");
    try {
      const doc = dom.window.document;
      byText(doc, ".admin-sidebar .nav-item", "Ventas").click();
      await wait(60);
      doc.querySelector(".icon-btn--view").click();
      await wait(60);
      assert.ok(doc.querySelector(".modal-box--lg .vd-grid"));
      const abonos = () => doc.querySelectorAll(".modal-body table")[1].querySelectorAll("tbody tr").length;
      const before = abonos();
      byText(doc, ".modal-body button", "Registrar abono").click();
      await wait(40);
      typeInto(dom.window, doc.querySelector("#vdaValor"), "50000");
      byText(doc, ".vd-inline-form button", "Registrar").click();
      await wait(200);
      // La venta de ejemplo ya está pagada: el abono se rechaza, el aviso se muestra y el formulario sigue abierto.
      assert.match(doc.querySelector(".swal2-popup")?.textContent || "", /Monto de abono inválido/);
      assert.equal(abonos(), before);
      assert.ok(doc.querySelector(".vd-inline-form"));
      doc.querySelector(".swal2-confirm").click();
      await wait(60);
      byText(doc, ".vd-inline-form button", "Cancelar").click();
      await wait(40);
      doc.querySelector(".modal-body .icon-btn--edit").click();
      await wait(40);
      assert.ok(byText(doc, ".vd-inline-form button", "Guardar"));
      byText(doc, ".vd-inline-form button", "Cancelar").click();
      await wait(40);
      assert.equal(doc.querySelector(".vd-inline-form"), null);
    } finally { dom.window.close(); }
    // Plan: total en vivo, validación de fecha y agregar a la selección
    cookie = "";
    dom = await open("/plan/2", "Itinerario día a día");
    try {
      const doc = dom.window.document;
      const total = () => doc.querySelector(".vj-book-total .is-total dd").textContent;
      const first = total();
      doc.querySelector('[aria-label="Más personas"]').click();
      await wait(40);
      assert.equal(doc.querySelector("#bkPersonas").value, "3");
      assert.notEqual(total(), first);
      doc.querySelector(".vj-book-cta").click();
      await wait(80);
      assert.ok(doc.querySelector(".swal2-popup"), "pide elegir fecha");
      doc.querySelector(".swal2-confirm").click();
      await wait(80);
      typeInto(dom.window, doc.querySelector("#bkFecha"), "2027-06-01");
      doc.querySelector(".vj-book-link").click();
      await wait(80);
      assert.equal(JSON.parse(dom.window.localStorage.getItem("cpc-react-cart")).length, 1);
    } finally { dom.window.close(); }
  });
  assert.deepEqual(errors, []);
});
