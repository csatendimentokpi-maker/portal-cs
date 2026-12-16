(function () {
  var P = window.PREFIXO || "";
  var arquivo = document.body.getAttribute("data-arquivo") || "";
  var sidebar = document.getElementById("sidebar");
  var toggle = document.getElementById("toggle-sidebar");

  /* ---------- helpers ---------- */
  function toast(msg) {
    var t = document.createElement("div");
    t.className = "toast";
    t.textContent = msg;
    document.body.appendChild(t);
    requestAnimationFrame(function () { t.classList.add("visivel"); });
    setTimeout(function () {
      t.classList.remove("visivel");
      setTimeout(function () { t.remove(); }, 250);
    }, 1900);
  }

  function norm(s) {
    return (s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }

  /* ---------- sidebar mobile ---------- */
  if (toggle) {
    toggle.addEventListener("click", function (e) {
      e.stopPropagation();
      sidebar.classList.toggle("aberta");
    });
    document.addEventListener("click", function (e) {
      if (sidebar.classList.contains("aberta") && !sidebar.contains(e.target)) {
        sidebar.classList.remove("aberta");
      }
    });
  }

  /* ---------- submenu ---------- */
  document.querySelectorAll(".nav-chevron").forEach(function (btn) {
    btn.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      var alvo = document.getElementById(btn.getAttribute("data-alvo"));
      if (!alvo) return;
      var aberto = alvo.classList.toggle("aberto");
      btn.classList.toggle("girado", aberto);
    });
  });

  /* ---------- favoritos ---------- */
  var CHAVE = "portalcs:favoritos";
  function favoritos() {
    try { return JSON.parse(localStorage.getItem(CHAVE) || "[]"); } catch (e) { return []; }
  }
  var fav = document.getElementById("btn-favorito");
  if (fav) {
    var lista = favoritos();
    if (lista.indexOf(arquivo) >= 0) fav.classList.add("favorito");
    fav.addEventListener("click", function () {
      var l = favoritos();
      var i = l.indexOf(arquivo);
      if (i >= 0) { l.splice(i, 1); fav.classList.remove("favorito"); toast("Removido dos favoritos"); }
      else { l.push(arquivo); fav.classList.add("favorito"); toast("Salvo nos favoritos"); }
      try { localStorage.setItem(CHAVE, JSON.stringify(l)); } catch (e) {}
    });
  }

  /* ---------- copiar link ---------- */
  var copiar = document.getElementById("copiar");
  if (copiar) {
    copiar.addEventListener("click", function () {
      var url = location.href;
      if (navigator.clipboard) {
        navigator.clipboard.writeText(url).then(function () { toast("Link copiado"); },
          function () { toast(url); });
      } else { toast(url); }
    });
  }

  /* ---------- exportar indice ---------- */
  var exportar = document.getElementById("exportar");
  if (exportar) {
    exportar.addEventListener("click", function () {
      var linhas = ["# " + (document.querySelector("h1") || {}).textContent, ""];
      document.querySelectorAll(".cards .card").forEach(function (c) {
        var t = c.querySelector("strong");
        linhas.push("- " + (t ? t.textContent : c.textContent.trim()) + " → " +
          c.getAttribute("href"));
      });
      document.querySelectorAll(".artigo h2, .artigo h3").forEach(function (h) {
        linhas.push((h.tagName === "H2" ? "## " : "### ") + h.textContent.trim());
      });
      if (linhas.length <= 2) linhas.push("(seção sem subconteúdos)");
      var blob = new Blob([linhas.join("\n")], { type: "text/markdown;charset=utf-8" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = (arquivo || "indice").replace(/\//g, "-") + ".md";
      a.click();
      URL.revokeObjectURL(a.href);
      toast("Índice exportado");
    });
  }

  /* ---------- filtro de cards ---------- */
  var filtro = document.querySelector("[data-filtro-cards]");
  if (filtro) {
    var vazio = document.querySelector(".cards-vazio");
    filtro.addEventListener("input", function () {
      var q = norm(filtro.value.trim());
      var vis = 0;
      document.querySelectorAll(".cards .card").forEach(function (c) {
        var bate = !q || norm(c.getAttribute("data-nome") + " " + c.textContent).indexOf(q) >= 0;
        c.style.display = bate ? "" : "none";
        if (bate) vis++;
      });
      if (vazio) vazio.hidden = vis !== 0;
    });
  }

  /* ---------- indice lateral ---------- */
  var tocLinks = Array.prototype.slice.call(document.querySelectorAll(".toc a"));
  if (tocLinks.length) {
    var alvos = tocLinks.map(function (a) { return document.getElementById(a.getAttribute("href").slice(1)); });
    var obs = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (en) {
        if (!en.isIntersecting) return;
        tocLinks.forEach(function (a) { a.classList.remove("ativo"); });
        var i = alvos.indexOf(en.target);
        if (i >= 0) tocLinks[i].classList.add("ativo");
      });
    }, { rootMargin: "-80px 0px -70% 0px" });
    alvos.forEach(function (t) { if (t) obs.observe(t); });
  }

  /* ---------- paleta de busca ---------- */
  var paleta = document.getElementById("paleta");
  var input = document.getElementById("paleta-input");
  var caixa = document.getElementById("paleta-resultados");
  var indice = null, sel = -1;

  function carrega() {
    if (indice) return Promise.resolve(indice);
    return fetch(P + "assets/busca.json?v=" + (window.VERSAO || ""))
      .then(function (r) { return r.json(); })
      .then(function (d) { indice = d; return d; })
      .catch(function () { indice = []; return indice; });
  }

  function trecho(txt, termo) {
    var t = norm(txt), i = t.indexOf(termo);
    if (i < 0) return txt.slice(0, 120) + "…";
    var ini = Math.max(0, i - 40);
    return (ini ? "…" : "") + txt.slice(ini, ini + 130).trim() + "…";
  }

  function render(termo) {
    var t = norm(termo).trim();
    if (!t) {
      caixa.innerHTML = '<div class="vazio">Digite para buscar em 66 páginas do portal.</div>';
      return;
    }
    var palavras = t.split(/\s+/), res = [];
    indice.forEach(function (p) {
      var alvo = norm(p.t + " " + p.c + " " + p.x), pontos = 0, ok = true;
      palavras.forEach(function (w) {
        if (alvo.indexOf(w) < 0) { ok = false; return; }
        pontos += 1;
        if (norm(p.t).indexOf(w) >= 0) pontos += 7;
        if (norm(p.c).indexOf(w) >= 0) pontos += 2;
      });
      if (ok) res.push({ p: p, pontos: pontos });
    });
    res.sort(function (a, b) { return b.pontos - a.pontos; });
    res = res.slice(0, 10);
    if (!res.length) {
      caixa.innerHTML = '<div class="vazio">Nada encontrado para “' + termo + '”.</div>';
      return;
    }
    caixa.innerHTML = res.map(function (r) {
      return '<a href="' + P + r.p.u + '"><span class="r-t">' + r.p.t + '</span>' +
        (r.p.c ? '<span class="r-c">' + r.p.c + '</span>' : '') +
        '<span class="r-s">' + trecho(r.p.x, palavras[0]) + '</span></a>';
    }).join("");
    sel = -1;
  }

  function abre() {
    paleta.hidden = false;
    input.value = "";
    document.body.style.overflow = "hidden";
    carrega().then(function () { render(""); });
    setTimeout(function () { input.focus(); }, 30);
  }
  function fecha() {
    paleta.hidden = true;
    document.body.style.overflow = "";
  }

  var disparo = document.getElementById("abrir-busca");
  if (disparo) disparo.addEventListener("click", abre);
  if (paleta) {
    paleta.addEventListener("click", function (e) {
      if (e.target.hasAttribute("data-fechar")) fecha();
    });
    input.addEventListener("input", function () { carrega().then(function () { render(input.value); }); });
    input.addEventListener("keydown", function (e) {
      var links = caixa.querySelectorAll("a");
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        if (!links.length) return;
        sel += e.key === "ArrowDown" ? 1 : -1;
        if (sel < 0) sel = links.length - 1;
        if (sel >= links.length) sel = 0;
        links.forEach(function (a, i) { a.classList.toggle("sel", i === sel); });
        links[sel].scrollIntoView({ block: "nearest" });
      } else if (e.key === "Enter") {
        var alvo = sel >= 0 ? links[sel] : links[0];
        if (alvo) { e.preventDefault(); location.href = alvo.getAttribute("href"); }
      }
    });
    document.addEventListener("keydown", function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        paleta.hidden ? abre() : fecha();
      } else if (e.key === "Escape" && !paleta.hidden) {
        fecha();
      } else if (e.key === "/" && paleta.hidden &&
                 !/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)) {
        e.preventDefault(); abre();
      }
    });
  }
})();
