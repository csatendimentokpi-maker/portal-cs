(function () {
  var P = window.PREFIXO || "";
  var input = document.getElementById("busca");
  var box = document.getElementById("resultados");
  var sidebar = document.getElementById("sidebar");
  var hamb = document.getElementById("hamburguer");
  var indice = null;
  var sel = -1;

  function norm(s) {
    return (s || "").toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }

  function carrega() {
    if (indice) return Promise.resolve(indice);
    return fetch(P + "assets/busca.json")
      .then(function (r) { return r.json(); })
      .then(function (d) { indice = d; return d; })
      .catch(function () { indice = []; return indice; });
  }

  function trecho(txt, termo) {
    var t = norm(txt), i = t.indexOf(termo);
    if (i < 0) return txt.slice(0, 130) + "…";
    var ini = Math.max(0, i - 45);
    return (ini ? "…" : "") + txt.slice(ini, ini + 150).trim() + "…";
  }

  function busca(termo) {
    var t = norm(termo).trim();
    if (t.length < 2) { box.hidden = true; box.innerHTML = ""; return; }
    var palavras = t.split(/\s+/);
    var res = [];
    indice.forEach(function (p) {
      var alvo = norm(p.t + " " + p.c + " " + p.x);
      var pontos = 0, ok = true;
      palavras.forEach(function (w) {
        if (alvo.indexOf(w) < 0) { ok = false; return; }
        pontos += 1;
        if (norm(p.t).indexOf(w) >= 0) pontos += 6;
        if (norm(p.c).indexOf(w) >= 0) pontos += 2;
      });
      if (ok) res.push({ p: p, pontos: pontos });
    });
    res.sort(function (a, b) { return b.pontos - a.pontos; });
    res = res.slice(0, 12);
    if (!res.length) {
      box.innerHTML = '<div class="vazio">Nada encontrado para “' + termo + '”.</div>';
      box.hidden = false;
      return;
    }
    box.innerHTML = res.map(function (r, i) {
      return '<a href="' + P + r.p.u + '" data-i="' + i + '">' +
        '<span class="r-t">' + r.p.t + '</span>' +
        (r.p.c ? '<span class="r-c">' + r.p.c + '</span>' : '') +
        '<span class="r-s">' + trecho(r.p.x, palavras[0]) + '</span></a>';
    }).join("");
    box.hidden = false;
    sel = -1;
  }

  input.addEventListener("input", function () { carrega().then(function () { busca(input.value); }); });
  input.addEventListener("focus", function () { carrega(); });
  input.addEventListener("keydown", function (e) {
    var links = box.querySelectorAll("a");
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
      if (alvo) { e.preventDefault(); window.location.href = alvo.getAttribute("href"); }
    } else if (e.key === "Escape") {
      box.hidden = true; input.blur();
    }
  });

  document.addEventListener("click", function (e) {
    if (!box.contains(e.target) && e.target !== input) box.hidden = true;
  });

  if (hamb) {
    hamb.addEventListener("click", function (e) {
      e.stopPropagation();
      sidebar.classList.toggle("aberta");
    });
    document.addEventListener("click", function (e) {
      if (sidebar.classList.contains("aberta") && !sidebar.contains(e.target)) {
        sidebar.classList.remove("aberta");
      }
    });
  }

  // atalho "/" para buscar
  document.addEventListener("keydown", function (e) {
    if (e.key === "/" && document.activeElement !== input) {
      e.preventDefault(); input.focus();
    }
  });
})();
