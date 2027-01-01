// "Kaldığım yer" / "Me quedé aquí": una marca por sección (Corán, hadices, guía, oración).
// Se guarda en el navegador (localStorage). Al volver a entrar en la sección sin un enlace
// concreto (#…), la página se abre en el punto marcado; el inicio muestra todas las marcas.
(function () {
  var T = Comun.t, esc = Comun.esc, CLAVE = "muescas";
  var SECCIONES = {
    coran: ["coran.html", "El Corán", "Kur'an", "📖"],
    hadices: ["hadices.html", "Hadices", "Hadisler", "📜"],
    guia: ["guia.html", "Guía del nuevo musulmán", "Yeni Müslüman rehberi", "🧭"],
    oracion: ["oracion.html", "La oración paso a paso", "Adım adım namaz", "🕌"]
  };
  var ICONO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-4.5L6 21z"/></svg>';
  var describe = {}; // sección -> función(ref) que devuelve { es, tr, … } para guardar con la marca

  function todas() {
    try {
      var o = JSON.parse(Comun.leer(CLAVE) || "{}");
      return o && typeof o === "object" ? o : {};
    } catch (e) { return {}; }
  }
  function lee(sec) { var m = todas()[sec]; return m && m.ref ? m : null; }
  function pon(sec, m) {
    var o = todas();
    if (m) o[sec] = m; else delete o[sec];
    var bien = Comun.guardar(CLAVE, JSON.stringify(o));
    refresca();
    return bien;
  }

  function boton(sec, ref, conTexto) {
    var m = lee(sec), on = !!m && m.ref === String(ref);
    return '<button type="button" class="muesca' + (conTexto ? "" : " icono-solo") + (on ? " activa" : "") + '" data-muesca="' + sec +
      '" data-ref="' + esc(ref) + '" aria-pressed="' + on + '" title="Marcar dónde me quedé · Kaldığım yeri işaretle">' + ICONO +
      '<span class="off">' + T("Marcar", "İşaretle", true) + '</span><span class="on">' + T("Me quedé aquí", "Kaldığım yer", true) + "</span></button>";
  }
  function refresca() {
    var o = todas();
    document.querySelectorAll("button[data-muesca]").forEach(function (b) {
      var m = o[b.getAttribute("data-muesca")], on = !!m && m.ref === b.getAttribute("data-ref");
      b.classList.toggle("activa", on);
      b.setAttribute("aria-pressed", on);
    });
    pintaInicio();
  }

  // ----- Aviso breve en la parte inferior, con un botón opcional -----
  var aviso = null, reloj = 0;
  function avisa(html, rotulo, accion) {
    if (!aviso) {
      aviso = document.createElement("div");
      aviso.className = "aviso-breve";
      aviso.setAttribute("role", "status");
      document.body.appendChild(aviso);
    }
    aviso.innerHTML = "<div>" + html + "</div>" + (accion ? '<button type="button">' + rotulo + "</button>" : "");
    if (accion) aviso.querySelector("button").addEventListener("click", function () { aviso.classList.remove("visible"); accion(); });
    aviso.classList.add("visible");
    clearTimeout(reloj);
    reloj = setTimeout(function () { aviso.classList.remove("visible"); }, 6000);
  }
  function avisaVuelta(alPrincipio) {
    avisa(T("Seguimos donde lo dejaste", "Kaldığın yerden devam"), T("Ir al principio", "Başa dön"),
      alPrincipio || function () { window.scrollTo(0, 0); });
  }

  document.addEventListener("click", function (ev) {
    var b = ev.target.closest("button[data-muesca]");
    if (!b) return;
    var sec = b.getAttribute("data-muesca"), ref = b.getAttribute("data-ref"), antes = lee(sec), nueva = null;
    if (!antes || antes.ref !== ref) {
      nueva = describe[sec] ? describe[sec](ref) : {};
      nueva.ref = ref;
      nueva.f = Date.now();
    }
    if (!pon(sec, nueva)) {
      avisa(T("Este navegador no permite guardar la marca (¿modo privado?).", "Bu tarayıcı işareti kaydetmeye izin vermiyor (gizli sekme olabilir)."));
      return;
    }
    avisa(nueva ? T("Marcado. La próxima vez se abrirá aquí.", "İşaretlendi. Tekrar girdiğinde burası açılacak.") : T("Marca quitada", "İşaret kaldırıldı"),
      T("Deshacer", "Geri al"), function () { pon(sec, antes); });
  });
  // Si se marca en otra pestaña, esta se pone al día.
  window.addEventListener("storage", refresca);

  // ----- Inicio: "Continúa donde lo dejaste" -----
  function fecha(f, l) { return new Date(f).toLocaleDateString(l, { day: "numeric", month: "long" }); }
  function pintaInicio() {
    var caja = document.getElementById("continuar");
    if (!caja) return;
    var o = todas();
    var hay = Object.keys(SECCIONES).filter(function (s) { return o[s] && o[s].ref; })
      .sort(function (a, b) { return (o[b].f || 0) - (o[a].f || 0); });
    // Con marcas, lo primero de la página; sin ellas, solo una pista debajo de la bienvenida.
    var heroe = document.querySelector(".heroe");
    heroe.parentNode.insertBefore(caja, hay.length ? heroe : heroe.nextSibling);
    if (!hay.length) {
      caja.innerHTML = '<p class="consejo">' + T(
        "<strong>Marca por dónde vas.</strong> Al leer, toca " + ICONO + " y la próxima vez seguirás desde ese punto. La marca se guarda solo en este dispositivo.",
        "<strong>Kaldığın yeri işaretle.</strong> Okurken " + ICONO + " simgesine dokun; tekrar girdiğinde oradan devam edersin. İşaret yalnızca bu cihazda saklanır.") + "</p>";
      return;
    }
    caja.innerHTML = '<h2 style="margin-top:0">' + T("Continúa donde lo dejaste", "Kaldığın yerden devam et") + '</h2><div class="rejilla">' +
      hay.map(function (s) {
        var d = SECCIONES[s], m = o[s];
        return '<div class="tarjeta continuar"><a href="' + d[0] + '"><span class="icono">' + d[3] + "</span><span><strong>" + T(d[1], d[2]) +
          '</strong><span class="donde">' + T(esc(m.es || m.ref), esc(m.tr || "")) + "</span>" +
          (m.f ? '<span class="mudo">' + T(fecha(m.f, "es"), fecha(m.f, "tr"), true) + "</span>" : "") + "</span></a>" +
          '<button type="button" class="quitar" data-quitar="' + s + '" title="Quitar la marca · İşareti kaldır" aria-label="Quitar la marca · İşareti kaldır">✕</button></div>';
      }).join("") + "</div>";
  }

  // ----- Páginas de texto (guía y oración): un botón por apartado y por paso -----
  function preparaTexto(sec) {
    var vistos = {}, porRef = {};
    function texto(el, clase) {
      var s = el.querySelector("." + clase) || (clase === "e" ? el : null);
      // En los pasos basta con el título en negrita, si lo hay.
      if (s && el.tagName === "LI") s = s.querySelector("strong") || s;
      return s ? s.textContent.replace(/\s+/g, " ").trim().slice(0, 120) : "";
    }
    document.querySelectorAll("article h2, article h3, article .pasos > li").forEach(function (el) {
      var es = texto(el, "e"), tr = texto(el, "t");
      var ref = el.id || Comun.norm(es).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "punto";
      vistos[ref] = (vistos[ref] || 0) + 1;
      if (vistos[ref] > 1) ref += "-" + vistos[ref];
      porRef[ref] = { el: el, es: es, tr: tr };
      el.insertAdjacentHTML(el.tagName === "LI" ? "beforeend" : "afterbegin", boton(sec, ref));
    });
    describe[sec] = function (ref) { return { es: porRef[ref].es, tr: porRef[ref].tr }; };

    var m = lee(sec), nav = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
    // Al recargar o volver atrás, el navegador ya recupera la posición.
    if (location.hash || !m || !porRef[m.ref] || (nav && nav.type !== "navigate")) return;
    Comun.irA(porRef[m.ref].el);
    avisaVuelta();
  }

  window.Muescas = {
    lee: lee, boton: boton, avisaVuelta: avisaVuelta,
    describe: function (sec, f) { describe[sec] = f; }
  };

  document.addEventListener("DOMContentLoaded", function () {
    var pag = (location.pathname.split("/").pop() || "index.html").toLowerCase().replace(/\.html$/, "");
    if (pag === "guia" || pag === "oracion") preparaTexto(pag);
    var caja = document.getElementById("continuar");
    if (caja) {
      pintaInicio();
      caja.addEventListener("click", function (ev) {
        var b = ev.target.closest("button[data-quitar]");
        if (!b) return;
        var s = b.getAttribute("data-quitar"), antes = lee(s);
        pon(s, null);
        avisa(T("Marca quitada", "İşaret kaldırıldı"), T("Deshacer", "Geri al"), function () { pon(s, antes); });
      });
    }
  });
})();
