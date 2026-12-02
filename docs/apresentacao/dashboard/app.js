(function () {
  "use strict";
  var D = window.DADOS, NS = "http://www.w3.org/2000/svg";
  var $ = function (id) { return document.getElementById(id); };
  if (!D) { document.querySelector("main").innerHTML = "<p class=\"erro\">Não foi possível carregar dados.js. Gere o arquivo com scripts/gerar_dashboard.py.</p>"; return; }
  var fmt = function (v, d) { return v.toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d }); };
  var METS = {
    M1: { nome: "Vazão", un: "ops/s", d: 0, txt: "Quanto mais, melhor." },
    M2: { nome: "Latência p50", un: "ms", d: 2, txt: "Quanto menos, melhor." },
    M3: { nome: "Latência p99", un: "ms", d: 2, txt: "Cauda da latência: muito ruidosa com n = 5." },
    M4: { nome: "Memória residente", un: "MiB", d: 1, txt: "Quanto menos, melhor." },
    M5: { nome: "CPU média", un: "% de 1 núcleo", d: 1, txt: "Só na carga fixa (10 mil ops/s): na carga saturada a CPU fica no teto nos dois." }
  };
  var nomeCond = function (t) { return t.comando + (t.taxa ? " · " + fmt(t.taxa, 0) + " ops/s" : " · pipeline " + t.pipeline); };

  function el(tag, attrs, txt) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (txt != null) e.textContent = txt;
    return e;
  }
  function svg(w, h) { return el("svg", { viewBox: "0 0 " + w + " " + h, role: "img" }); }
  function escala(d0, d1, r0, r1) { return function (v) { return r0 + (v - d0) * (r1 - r0) / (d1 - d0); }; }
  function mediana(a) { var s = a.slice().sort(function (x, y) { return x - y; }), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }
  function limpa(n) { while (n.firstChild) n.removeChild(n.firstChild); }

  $("resumo-n").textContent = D.execucoes_validas + " execuções válidas, n = " + D.n_por_tratamento + " por tratamento.";

  var atual = "M4";
  var abas = $("abas");
  Object.keys(METS).forEach(function (m) {
    var b = document.createElement("button");
    b.type = "button"; b.setAttribute("role", "tab"); b.textContent = METS[m].nome; b.dataset.m = m;
    b.addEventListener("click", function () { atual = m; render(); });
    abas.appendChild(b);
  });

  function pontos(m, ts) {
    var W = 560, linhaH = 52, H = 34 + ts.length * linhaH, ml = 130, mr = 56;
    var vals = [];
    var dados = ts.map(function (t) {
      var c = D.condicoes.filter(function (c) { return c.comando === t.comando && c.pipeline === t.pipeline && c.taxa === t.taxa; })[0];
      var p = c.pontos[m]; vals = vals.concat(p.Redis, p.Valkey); return { t: t, p: p };
    });
    var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals);
    var base0 = m === "M4" || m === "M1";
    var a = base0 ? 0 : lo - (hi - lo) * 0.1, b = hi + (hi - lo) * 0.08;
    var x = escala(a, b, ml, W - mr), s = svg(W, H);
    for (var i = 0; i <= 4; i++) {
      var v = a + (b - a) * i / 4;
      s.appendChild(el("line", { x1: x(v), x2: x(v), y1: 14, y2: H - 20, class: "grade" }));
      s.appendChild(el("text", { x: x(v), y: H - 6, "text-anchor": "middle" }, m === "M1" ? fmt(v / 1000, 0) + " mil" : fmt(v, METS[m].d)));
    }
    dados.forEach(function (d, k) {
      var y0 = 14 + k * linhaH;
      s.appendChild(el("text", { x: 0, y: y0 + 26, class: "forte" }, nomeCond(d.t)));
      ["Redis", "Valkey"].forEach(function (sw, j) {
        var y = y0 + 12 + j * 22, cor = sw === "Redis" ? "var(--redis)" : "var(--valkey)", med = mediana(d.p[sw]);
        s.appendChild(el("line", { x1: x(med), x2: x(med), y1: y - 8, y2: y + 8, stroke: cor, "stroke-width": 2 }));
        d.p[sw].forEach(function (v) {
          var c = el("circle", { cx: x(v), cy: y, r: 3.5, fill: cor, "fill-opacity": .5, stroke: cor });
          c.appendChild(el("title", {}, sw + ": " + fmt(v, METS[m].d) + " " + METS[m].un));
          s.appendChild(c);
        });
        if (k === 0) s.appendChild(el("text", { x: W - mr + 10, y: y + 4, style: "fill:" + cor, class: "forte" }, sw));
      });
    });
    s.setAttribute("aria-label", METS[m].nome + " por condição, uma execução por ponto");
    return s;
  }

  function forest(ts) {
    var W = 400, linhaH = 40, H = 36 + ts.length * linhaH, ml = 120, mr = 20;
    var lo = Math.min(0, Math.min.apply(null, ts.map(function (t) { return t.ic_inf; }))), hi = Math.max(0, Math.max.apply(null, ts.map(function (t) { return t.ic_sup; })));
    var pad = (hi - lo) * 0.08, x = escala(lo - pad, hi + pad, ml, W - mr), s = svg(W, H);
    var passo = (hi - lo) > 60 ? 25 : (hi - lo) > 20 ? 10 : 5;
    for (var v = Math.ceil((lo - pad) / passo) * passo; v <= hi + pad; v += passo) {
      s.appendChild(el("line", { x1: x(v), x2: x(v), y1: 10, y2: H - 22, class: v === 0 ? "zero" : "grade" }));
      s.appendChild(el("text", { x: x(v), y: H - 6, "text-anchor": "middle" }, (v > 0 ? "+" : "") + v + "%"));
    }
    var sw = ts.map(function () { return null; });
    ts.forEach(function (t, k) {
      var y = 26 + k * linhaH, cor = t.sig ? "var(--ok)" : "var(--mudo)";
      s.appendChild(el("text", { x: 0, y: y + 4, class: "forte" }, nomeCond(t)));
      s.appendChild(el("line", { x1: x(t.ic_inf), x2: x(t.ic_sup), y1: y, y2: y, stroke: cor, "stroke-width": 2, "stroke-linecap": "round" }));
      var c = el("circle", { cx: x(t.dif), cy: y, r: 4.5, fill: cor });
      c.appendChild(el("title", {}, "Diferença " + fmt(t.dif, 1) + "% [" + fmt(t.ic_inf, 1) + "; " + fmt(t.ic_sup, 1) + "]"));
      s.appendChild(c);
      s.appendChild(el("text", { x: x(t.dif), y: y - 11, "text-anchor": "middle" }, (t.dif > 0 ? "+" : "") + fmt(t.dif, 1) + "%"));
    });
    s.setAttribute("aria-label", "Diferença percentual das medianas com IC 95%");
    return s;
  }

  function tabela(ts, m) {
    var h = "<thead><tr><th>Condição</th><th>Redis</th><th>Valkey</th><th>Dif. (%) [IC 95%]</th><th>p Holm</th><th>Efeito</th><th>Significativo</th></tr></thead><tbody>";
    ts.forEach(function (t) {
      var p = t.p_holm < 0.0001 ? "< 0,0001" : fmt(t.p_holm, 3), d = METS[m].d;
      h += "<tr><td>" + nomeCond(t) + "</td><td>" + fmt(t.redis, d) + "</td><td>" + fmt(t.valkey, d) + "</td><td>" + (t.dif > 0 ? "+" : "") + fmt(t.dif, 1) + " [" + fmt(t.ic_inf, 1) + "; " + fmt(t.ic_sup, 1) + "]</td><td>" + p + "</td><td>" + t.magnitude + "</td><td><span class='pill " + (t.sig ? "sim'>sim" : "nao'>não") + "</span></td></tr>";
    });
    $("tab").innerHTML = h + "</tbody>";
  }

  function render() {
    Array.prototype.forEach.call(abas.children, function (b) { b.setAttribute("aria-selected", String(b.dataset.m === atual)); });
    var ts = D.testes.filter(function (t) { return t.metrica === atual; });
    if (!ts.length) { $("graf-pontos").innerHTML = "<p class=\"vazio\">Sem testes para esta métrica.</p>"; return; }
    $("leg-met").textContent = METS[atual].nome + " (" + METS[atual].un + "). " + METS[atual].txt;
    ["graf-pontos", "graf-forest"].forEach(function (i) { limpa($(i)); });
    $("graf-pontos").appendChild(pontos(atual, ts));
    $("graf-forest").appendChild(forest(ts));
    tabela(ts, atual);
  }

  function interacao() {
    var W = 480, H = 240, ml = 48, mr = 90, mt = 20, mb = 40, s = svg(W, H);
    var vs = []; D.interacao.forEach(function (i) { vs.push(i.dif1, i.dif16); });
    var lo = Math.min.apply(null, vs) - 4, hi = Math.max.apply(null, vs) + 4;
    var y = escala(lo, hi, H - mb, mt), x = escala(0, 1, ml, W - mr);
    for (var v = Math.ceil(lo / 5) * 5; v <= hi; v += 5) {
      s.appendChild(el("line", { x1: ml, x2: W - mr, y1: y(v), y2: y(v), class: v === 0 ? "zero" : "grade" }));
      s.appendChild(el("text", { x: ml - 8, y: y(v) + 4, "text-anchor": "end" }, v + "%"));
    }
    s.appendChild(el("text", { x: x(0), y: H - 12, "text-anchor": "middle", class: "forte" }, "pipeline 1"));
    s.appendChild(el("text", { x: x(1), y: H - 12, "text-anchor": "middle", class: "forte" }, "pipeline 16"));
    D.interacao.forEach(function (i, k) {
      var cor = k ? "var(--fg)" : "var(--mudo)";
      s.appendChild(el("line", { x1: x(0), x2: x(1), y1: y(i.dif1), y2: y(i.dif16), stroke: cor, "stroke-width": 2 }));
      [[0, i.dif1], [1, i.dif16]].forEach(function (p) { s.appendChild(el("circle", { cx: x(p[0]), cy: y(p[1]), r: 4.5, fill: cor })); });
      s.appendChild(el("text", { x: x(1) + 12, y: y(i.dif16) + 4, fill: cor, style: "fill:" + cor, class: "forte" }, i.comando));
    });
    s.setAttribute("aria-label", "Diferença na vazão por pipeline, GET e SET");
    $("graf-int").appendChild(s);
    var g = D.interacao[0], st = D.interacao[1];
    $("txt-int").innerHTML =
      "<p><b>SET:</b> o Valkey fica " + fmt(Math.abs(st.dif1), 1) + "% abaixo sem pipeline e " + fmt(Math.abs(st.dif16), 1) + "% abaixo com pipeline 16. As retas são paralelas: diferença das diferenças de " + fmt(st.ddd, 1) + " p.p. [" + fmt(st.ic_inf, 1) + "; " + fmt(st.ic_sup, 1) + "].</p>" +
      "<p>O teste (" + st.metodo + ") deu p Holm = " + fmt(st.p_holm, 3) + ", mas depende de duas execuções extremas do Redis (0045 e 0057). Sem elas, p Holm sobe para 0,060.</p>" +
      "<p><b>GET:</b> " + g.metodo + ", p Holm = " + fmt(g.p_holm, 2) + ". Inconclusivo. Os ICs largos não permitem afirmar que o efeito é o mesmo.</p>";
  }

  var LIM = [
    ["n = 5, e não 50", "alto", "Só efeitos enormes, como o da memória, podem ser afirmados. O poder é próximo de zero para 5%."],
    ["Ambiente", "médio", "Windows + WSL2, sem governador de CPU, sem mini-piloto, cliente e servidor na mesma máquina. Deriva reprovada por 5 execuções isoladas."],
    ["Construto", "médio", "Carga sintética de uma operação, base pequena (~25 MB), configuração padrão. A memória reflete o custo base do processo (~12 MiB)."],
    ["Validade externa", "alto", "Uma máquina, instância única e versões já superadas (Redis 8.12, Valkey 9.2)."]
  ];
  $("lim").innerHTML = LIM.map(function (l) {
    return "<article class='lim'><h3><span>" + l[0] + "</span><span class='risco " + (l[1] === "alto" ? "alto" : "medio") + "'>risco " + l[1] + "</span></h3><p>" + l[2] + "</p></article>";
  }).join("");

  function impacto() {
    var p = D.impacto.pulls, W = 560, H = 150, s = svg(W, H), x = escala(0, p.Redis, 90, W - 130);
    $("imp-data").textContent = D.impacto.data.split("-").reverse().join("/");
    [["Redis", "var(--redis)"], ["Valkey", "var(--valkey)"]].forEach(function (r, k) {
      var yy = 30 + k * 52;
      s.appendChild(el("text", { x: 0, y: yy + 5, class: "forte" }, r[0]));
      s.appendChild(el("rect", { x: 90, y: yy - 14, width: Math.max(2, x(p[r[0]]) - 90), height: 28, rx: 3, fill: r[1] }));
      s.appendChild(el("text", { x: x(p[r[0]]) + 8, y: yy + 5 }, fmt(p[r[0]] / 1e9, 2) + " bi"));
    });
    s.setAttribute("aria-label", "Pulls acumulados no Docker Hub");
    $("graf-imp").appendChild(s);
    $("txt-imp").innerHTML =
      "<p>O Redis é o 1º entre os bancos chave-valor no DB-Engines. O Valkey tem " + fmt(100 * p.Valkey / (p.Redis + p.Valkey), 1) + "% dos <i>pulls</i> acumulados, mas ficou com 21% dos novos entre 17/11 e 29/11/2026.</p>" +
      "<p>A troca é, na prática, trocar a imagem do contêiner, e os provedores de nuvem já oferecem o Valkey gerenciado. Muitas equipes têm essa decisão pela frente.</p>";
  }

  render(); interacao(); impacto();
})();
