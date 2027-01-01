// Elementos comunes a todas las páginas: barra de navegación, idioma (ES / TR / ambos), tema y pie.
//
// IDIOMAS. Todo texto bilingüe se pinta dos veces: dentro de un elemento con clase "e" (español)
// y otro con clase "t" (turco). El atributo data-idioma de <html> decide con CSS cuál se ve:
//   es → solo español · tr → solo turco · ambos → los dos, el turco debajo y en otro color.
// Las páginas de texto (inicio, guía, oración) llevan el turco en i18n/<pagina>.tr.js, como una
// lista numerada en el mismo orden en que aparecen los bloques de texto en el HTML.
(function () {
  var PAGINAS = [
    ["index.html", "Inicio", "Ana sayfa"],
    ["guia.html", "Guía del nuevo musulmán", "Yeni Müslüman rehberi"],
    ["oracion.html", "La oración paso a paso", "Adım adım namaz"],
    ["coran.html", "El Corán", "Kur'an"],
    ["hadices.html", "Hadices", "Hadisler"],
    ["glosario.html", "Glosario", "Sözlük"]
  ];
  var IDIOMAS = [["es", "ES", "Español"], ["tr", "TR", "Türkçe"], ["ambos", "ES+TR", "Español + Türkçe"]];

  // Prefijo propio: en GitHub Pages todos los sitios de la cuenta comparten el mismo localStorage.
  var PREFIJO = "islam-guia:";
  function leer(k) {
    try {
      var v = localStorage.getItem(PREFIJO + k);
      // Copia local (file://): respeta las preferencias guardadas antes de existir el prefijo.
      return v === null && location.protocol === "file:" ? localStorage.getItem(k) : v;
    } catch (e) { return null; }
  }
  function guardar(k, v) { try { localStorage.setItem(PREFIJO + k, v); return true; } catch (e) { return false; } }

  var raiz = document.documentElement;
  var tema = leer("tema");
  if (!tema) tema = window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "oscuro" : "claro";
  raiz.setAttribute("data-tema", tema);

  var idioma = leer("idioma");
  if (idioma !== "es" && idioma !== "tr" && idioma !== "ambos") idioma = "ambos";
  raiz.setAttribute("data-idioma", idioma);

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  // Quita acentos y pasa a minúsculas, para buscar sin importar tildes (también ı/İ del turco).
  function norm(s) {
    return String(s || "").replace(/İ/g, "i").replace(/I/g, "i").replace(/ı/g, "i").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  }
  // Carga un archivo de datos (.js) bajo demanda. Funciona abriendo los HTML directamente (file://).
  var cargados = {};
  function cargar(src) {
    if (!cargados[src]) {
      cargados[src] = new Promise(function (ok, mal) {
        var s = document.createElement("script");
        s.src = src;
        s.onload = ok;
        s.onerror = function () { delete cargados[src]; mal(new Error("No se pudo cargar " + src)); };
        document.head.appendChild(s);
      });
    }
    return cargados[src];
  }
  // Lleva la vista a un elemento. Repite al terminar de cargar la tipografía (cambia los altos),
  // salvo que la persona ya haya empezado a moverse por la página.
  function irA(el) {
    var movido = false, tipos = ["wheel", "touchstart", "keydown", "mousedown"];
    function nota() { movido = true; }
    function ve() { if (!movido && el.isConnected) el.scrollIntoView({ block: "start", behavior: "instant" }); }
    tipos.forEach(function (x) { window.addEventListener(x, nota, { passive: true }); });
    ve();
    requestAnimationFrame(function () {
      (document.fonts ? document.fonts.ready : Promise.resolve()).then(function () {
        ve();
        tipos.forEach(function (x) { window.removeEventListener(x, nota); });
      });
    });
  }
  // HTML bilingüe: es y tr ya deben venir escapados. enLinea = se muestran seguidos ("es / tr").
  function t(es, tr, enLinea) {
    if (tr == null || tr === "" || tr === es) return es;
    return '<span class="e">' + es + '</span><span class="t' + (enLinea ? " i" : "") + '">' + tr + "</span>";
  }
  function ponIdioma(nuevo) {
    idioma = nuevo;
    raiz.setAttribute("data-idioma", idioma);
    guardar("idioma", idioma);
    document.querySelectorAll(".idiomas button").forEach(function (b) {
      b.classList.toggle("activo", b.getAttribute("data-idioma") === idioma);
    });
    textosDeAtributos();
    document.dispatchEvent(new CustomEvent("idioma", { detail: idioma }));
  }
  // Textos que viven en atributos (placeholder, title): data-ph-es / data-ph-tr.
  function textosDeAtributos() {
    document.querySelectorAll("[data-ph-es]").forEach(function (el) {
      var es = el.getAttribute("data-ph-es"), tr = el.getAttribute("data-ph-tr") || es;
      el.setAttribute("placeholder", idioma === "es" ? es : idioma === "tr" ? tr : es + "  /  " + tr);
    });
  }

  // ----- Traducción de las páginas de texto -----
  var SEL = "h1,h2,h3,h4,p,li,td,th,summary,a.item,a.btn";
  function bloques() {
    var main = document.querySelector("main");
    if (!main) return [];
    return Array.prototype.filter.call(main.querySelectorAll(SEL), function (el) {
      if (el.closest("[data-no-tr]")) return false;
      if (el.classList.contains("ar") || el.classList.contains("ar-linea") || el.classList.contains("translit")) return false;
      return !el.querySelector(SEL); // solo bloques "hoja", sin otros bloques dentro
    });
  }
  function traducePagina() {
    var TR = window.TR_PAGINA;
    if (!TR) return;
    var lista = bloques(), faltan = 0;
    lista.forEach(function (el, i) {
      var tr = TR[i];
      if (tr === undefined) { faltan++; return; }
      if (tr === null) return; // igual en los dos idiomas (árabe, transliteración, números)
      var e = document.createElement("span"), tt = document.createElement("span");
      e.className = "e"; tt.className = "t";
      while (el.firstChild) e.appendChild(el.firstChild);
      tt.innerHTML = tr;
      el.appendChild(e); el.appendChild(tt);
    });
    var sobran = Object.keys(TR).length - (lista.length - faltan);
    if (faltan || sobran) {
      raiz.setAttribute("data-tr-error", "bloques=" + lista.length + " faltan=" + faltan + " sobran=" + sobran);
      if (window.console) console.warn("Traducción desalineada:", raiz.getAttribute("data-tr-error"));
    }
  }

  window.Comun = {
    esc: esc, norm: norm, cargar: cargar, irA: irA, t: t, leer: leer, guardar: guardar,
    idioma: function () { return idioma; },
    ve: function (l) { return idioma === "ambos" || idioma === l; }
  };

  document.addEventListener("DOMContentLoaded", function () {
    // Modo de mantenimiento: pagina.html?extraer=1 lista los bloques numerados para traducirlos.
    if (/[?&]extraer=1/.test(location.search)) {
      var pre = document.createElement("pre");
      pre.id = "extraido";
      pre.textContent = bloques().map(function (el, i) { return "@@" + i + "@@ <" + el.tagName.toLowerCase() + "> " + el.innerHTML.replace(/\s+/g, " ").trim(); }).join("\n");
      document.body.appendChild(pre);
      return;
    }
    traducePagina();

    var actual = (location.pathname.split("/").pop() || "index.html").toLowerCase();
    var enlaces = PAGINAS.map(function (p) {
      return '<a href="' + p[0] + '"' + (p[0] === actual ? ' class="activo"' : "") + ">" + t(p[1], p[2]) + "</a>";
    }).join("");
    var botones = IDIOMAS.map(function (l) {
      return '<button data-idioma="' + l[0] + '" title="' + l[2] + '"' + (l[0] === idioma ? ' class="activo"' : "") + ">" + l[1] + "</button>";
    }).join("");
    var barra = document.createElement("header");
    barra.className = "barra";
    barra.innerHTML = '<div class="barra-in"><a class="marca" href="index.html"><span class="luna">☪</span><span>' + t("Conoce el Islam", "İslam'ı Tanı") + "</span></a><nav>" +
      enlaces + '</nav><div class="idiomas" role="group" aria-label="Idioma / Dil">' + botones +
      '</div><button class="btn-tema" title="Tema claro / oscuro · Açık / koyu tema" aria-label="Cambiar tema">◐</button></div>';
    document.body.insertBefore(barra, document.body.firstChild);
    // En el móvil el menú se desliza en horizontal: deja a la vista la página actual.
    var nav = barra.querySelector("nav"), aqui = nav.querySelector(".activo");
    if (aqui) nav.scrollLeft = aqui.offsetLeft - (nav.clientWidth - aqui.offsetWidth) / 2;
    function mideBarra() { raiz.style.setProperty("--alto-barra", barra.offsetHeight + "px"); }
    mideBarra();
    if ("ResizeObserver" in window) new ResizeObserver(mideBarra).observe(barra);

    // En el móvil el índice lateral queda plegado detrás de un botón.
    var lateral = document.querySelector(".lateral");
    if (lateral) {
      var bl = document.createElement("button");
      bl.type = "button";
      bl.className = "btn btn-lateral";
      bl.setAttribute("aria-expanded", "false");
      bl.innerHTML = "<span>☰</span> <span>" + lateral.querySelector("h4").innerHTML + "</span>";
      lateral.parentNode.insertBefore(bl, lateral);
      var abreLateral = function (si) {
        lateral.classList.toggle("abierta", si);
        bl.setAttribute("aria-expanded", si);
      };
      bl.addEventListener("click", function () { abreLateral(!lateral.classList.contains("abierta")); });
      // Se pliega antes de que el navegador salte al destino, para que el salto sea exacto.
      lateral.addEventListener("click", function (ev) { if (ev.target.closest("a")) abreLateral(false); });
    }
    barra.querySelector(".btn-tema").addEventListener("click", function () {
      tema = tema === "oscuro" ? "claro" : "oscuro";
      raiz.setAttribute("data-tema", tema);
      guardar("tema", tema);
    });
    barra.querySelector(".idiomas").addEventListener("click", function (ev) {
      var b = ev.target.closest("button[data-idioma]");
      if (b) ponIdioma(b.getAttribute("data-idioma"));
    });

    var pie = document.createElement("footer");
    pie.className = "pie-pag";
    pie.innerHTML = t(
      'Material de estudio. Corán: texto árabe, traducción de Muhammad Isa García y tafsir <em>Al-Mukhtasar</em> (QuranEnc.com). ' +
      'Hadices: Enciclopedia de Hadices Traducidos (HadeethEnc.com). Consulta <a href="index.html#fuentes">fuentes y créditos</a>.',
      'Çalışma materyali. Kur\'an: Arapça metin, Muhammad Isa García (İspanyolca) ve Rowwad Tercüme Merkezi (Türkçe) mealleri, <em>el-Muhtasar</em> tefsiri (QuranEnc.com). ' +
      'Hadisler: Tercüme Edilmiş Hadisler Ansiklopedisi (HadeethEnc.com). Bkz. <a href="index.html#fuentes">kaynaklar</a>.');
    document.body.appendChild(pie);
    textosDeAtributos();

    // Resalta en el índice lateral la sección visible (páginas de guía).
    var items = document.querySelectorAll(".lateral a.item[href^='#']");
    if (items.length && "IntersectionObserver" in window) {
      var mapa = {};
      items.forEach(function (a) { mapa[a.getAttribute("href").slice(1)] = a; });
      var obs = new IntersectionObserver(function (ents) {
        ents.forEach(function (e) {
          if (e.isIntersecting && mapa[e.target.id]) {
            items.forEach(function (a) { a.classList.remove("activo"); });
            mapa[e.target.id].classList.add("activo");
          }
        });
      }, { rootMargin: "-80px 0px -70% 0px" });
      Object.keys(mapa).forEach(function (id) { var el = document.getElementById(id); if (el) obs.observe(el); });
    }
  });
})();
