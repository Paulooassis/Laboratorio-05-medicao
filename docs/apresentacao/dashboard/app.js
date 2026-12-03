(function () {
  "use strict";
  var D = window.DADOS, NS = "http://www.w3.org/2000/svg";
  var $ = function (id) { return document.getElementById(id); };
  function falha(msg) {
    var m = document.getElementById("principal");
    m.innerHTML = "<p class=\"erro\" role=\"alert\">" + msg + " Gere o arquivo com <code>python scripts/gerar_dashboard.py</code> e recarregue a página.</p>";
  }
  if (!D || !D.testes || !D.testes.length) { falha("Não foi possível carregar os dados (dados.js ausente ou vazio)."); return; }

  var fmt = function (v, d) { return v.toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d }); };
  var r0 = function (v) { return fmt(Math.round(Math.abs(v)), 0); };
  var sinal = function (v, d) { return (v > 0 ? "+" : v < 0 ? "−" : "") + fmt(Math.abs(v), d); };
  var media = function (a) { return a.reduce(function (s, x) { return s + x; }, 0) / a.length; };
  function curto(n) { return n >= 1e9 ? fmt(n / 1e9, 1) + " bi" : n >= 1e6 ? fmt(n / 1e6, 0) + " mi" : n >= 1e3 ? fmt(n / 1e3, 0) + " mil" : fmt(n, 0); }
  function humano(n) { return n >= 1e9 ? fmt(n / 1e9, 1) + " bilhões" : fmt(n / 1e6, 0) + " milhões"; }
  function dataBr(iso) { var p = iso.slice(0, 10).split("-"); return p[2] + "/" + p[1] + "/" + p[0]; }
  function el(tag, attrs, txt) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (txt != null) e.textContent = txt; return e; }
  function svg(w, h) { return el("svg", { viewBox: "0 0 " + w + " " + h, role: "img" }); }
  function escala(d0, d1, a, b) { return function (v) { return a + (v - d0) * (b - a) / (d1 - d0); }; }
  function mediana(a) { var s = a.slice().sort(function (x, y) { return x - y; }), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }
  function limpa(n) { while (n.firstChild) n.removeChild(n.firstChild); }
  function T(cmd) { return D.testes.filter(function (t) { return t.metrica === "M1" && t.comando === cmd && !t.taxa; }); }
  var cond = function (t) { return (t.comando === "GET" ? "Leitura" : "Escrita") + (t.taxa ? " · carga leve" : t.pipeline === 1 ? " · um por vez" : " · em lote"); };

  /* Números-chave, todos calculados dos dados */
  var memTs = D.testes.filter(function (t) { return t.metrica === "M4"; });
  var memDif = media(memTs.map(function (t) { return t.dif; }));
  var getTs = T("GET"), setTs = T("SET");
  var setDif = media(setTs.map(function (t) { return t.dif; }));
  var getMax = Math.max.apply(null, getTs.map(function (t) { return Math.abs(t.dif); }));
  var pulls = D.impacto.pulls, shareValkey = 100 * pulls.Valkey / (pulls.Redis + pulls.Valkey);
  var memRedis = media(memTs.map(function (t) { return t.redis; })), memValkey = media(memTs.map(function (t) { return t.valkey; }));
  var nenhumConfirmado = setTs.every(function (t) { return !t.sig; });

  /* Cabeçalho */
  $("atualizado").textContent = "Dados coletados em " + dataBr(D.coletado_em) + " · atualizado em " + dataBr(D.gerado_em) + " às " + D.gerado_em.slice(11, 16) + ".";

  /* Gráfico 1: adoção */
  $("p1").innerHTML = "O Redis é o servidor de cache mais usado do mundo e continua muito maior. O Valkey nasceu dele em 2024, fala o mesmo protocolo e pode ser instalado no lugar do Redis trocando a imagem do contêiner. Por isso, muitas equipes têm essa decisão pela frente.";
  $("x1").innerHTML = "O Valkey tem " + fmt(shareValkey, 1) + "% dos downloads acumulados, mas ficou com cerca de 21% dos novos entre 17/11 e 29/11/2026. Fonte: Docker Hub, em " + dataBr(D.impacto.data) + ".";

  /* Gráfico 2: memória */
  $("p2").innerHTML = "Em média, o Redis usou " + fmt(memRedis, 0) + " MiB e o Valkey " + fmt(memValkey, 0) + " MiB. A diferença apareceu nas quatro situações testadas e é a única que os testes estatísticos confirmam.";
  $("x2").innerHTML = "Cuidado ao extrapolar: nossa base de dados é pequena (cerca de 25 MB), e boa parte dessa economia é o custo fixo de cada servidor (~12 MiB). Em bases grandes, a diferença relativa tende a ser menor.";

  /* Gráfico 3: velocidade (vazão) com margem de erro */
  var todos = getTs.concat(setTs);

  /* Métricas e gráficos */
  var METS = {
    M1: { nome: "Velocidade", un: "operações por segundo", d: 0, txt: "Quanto mais, melhor." },
    M2: { nome: "Resposta típica", un: "ms (p50)", d: 2, txt: "Tempo que metade das operações leva. Quanto menos, melhor." },
    M3: { nome: "Resposta no pior caso", un: "ms (p99)", d: 2, txt: "Tempo que 99% das operações levam: muito instável com poucas repetições." },
    M4: { nome: "Memória", un: "MiB", d: 1, txt: "Quanto menos, melhor." },
    M5: { nome: "CPU", un: "% de um núcleo", d: 1, txt: "Só com carga leve: com carga máxima os dois ficam no teto." }
  };
  function quantil(a, q) { var s = a.slice().sort(function (x, y) { return x - y; }), p = (s.length - 1) * q, f = Math.floor(p); return s[f] + (s[Math.min(f + 1, s.length - 1)] - s[f]) * (p - f); }
  function dp(a) { var mu = media(a); return Math.sqrt(a.reduce(function (s, v) { return s + (v - mu) * (v - mu); }, 0) / (a.length - 1)); }
  function desenhaFaixa(s, tipo, v, x, y, cor, ref, un) {
    var med = mediana(v), mn = Math.min.apply(null, v), mx = Math.max.apply(null, v);
    if (tipo === "box") {
      var q1 = quantil(v, .25), q3 = quantil(v, .75), iqr = q3 - q1;
      var dentro = v.filter(function (u) { return u >= q1 - 1.5 * iqr && u <= q3 + 1.5 * iqr; });
      var wl = Math.min.apply(null, dentro), wh = Math.max.apply(null, dentro);
      s.appendChild(el("line", { x1: x(wl), x2: x(wh), y1: y, y2: y, stroke: cor, "stroke-width": 1.5 }));
      s.appendChild(el("rect", { x: x(q1), y: y - 8, width: Math.max(2, x(q3) - x(q1)), height: 16, fill: cor, "fill-opacity": .25, stroke: cor, "stroke-width": 1.5 }));
      s.appendChild(el("line", { x1: x(med), x2: x(med), y1: y - 8, y2: y + 8, stroke: cor, "stroke-width": 3 }));
    } else if (tipo === "violino") {
      var h = 0.9 * Math.min(dp(v), (quantil(v, .75) - quantil(v, .25)) / 1.34 || Infinity) * Math.pow(v.length, -0.2);
      if (!isFinite(h) || h <= 0) h = (mx - mn) / 10 || Math.abs(med) * 0.005 || 1;
      var a = mn, b = mx, pts = [], dmax = 0, k;
      for (k = 0; k <= 60; k++) {
        var u = a + (b - a) * k / 60, d = v.reduce(function (acc, w) { return acc + Math.exp(-0.5 * Math.pow((u - w) / h, 2)); }, 0);
        pts.push([u, d]); if (d > dmax) dmax = d;
      }
      var cima = pts.map(function (p) { return x(p[0]).toFixed(1) + "," + (y - 11 * p[1] / dmax).toFixed(1); });
      var baixo = pts.slice().reverse().map(function (p) { return x(p[0]).toFixed(1) + "," + (y + 11 * p[1] / dmax).toFixed(1); });
      s.appendChild(el("polygon", { points: cima.concat(baixo).join(" "), fill: cor, "fill-opacity": .25, stroke: cor, "stroke-width": 1.5 }));
      s.appendChild(el("line", { x1: x(med), x2: x(med), y1: y - 9, y2: y + 9, stroke: cor, "stroke-width": 3 }));
    } else {
      s.appendChild(el("line", { x1: x(med), x2: x(med), y1: y - 9, y2: y + 9, stroke: cor, "stroke-width": 3 }));
    }
    v.forEach(function (w) {
      var c = el("circle", { cx: x(w), cy: y, r: tipo === "pontos" ? 4 : 2.5, fill: cor, "fill-opacity": tipo === "pontos" ? .5 : .9, stroke: cor });
      c.appendChild(el("title", {}, fmt(w * ref / 100, 2) + " " + un)); s.appendChild(c);
    });
  }
  function ticks(a, b) {
    var r = b - a, p = Math.pow(10, Math.floor(Math.log10(r / 4))), k = [1, 2, 5, 10].filter(function (q) { return r / (q * p) <= 6; })[0], st = k * p, out = [];
    for (var v = Math.ceil(a / st) * st; v <= b + 1e-9; v += st) out.push(v);
    return { v: out, st: st };
  }
  /* Uma faixa por software em cada cenário. norm = true: 100% é a mediana do Redis do cenário. extras: texto sob o nome do cenário. */
  function distrib(m, ts, tp, norm, extras) {
    var W = 640, lane = tp === "pontos" ? 22 : 30, lh = 2 * lane + 22, H = 34 + ts.length * lh, ml = 170, mr = 120, vals = [];
    var dados = ts.map(function (t) {
      var c = D.condicoes.filter(function (c) { return c.comando === t.comando && c.pipeline === t.pipeline && c.taxa === t.taxa; })[0];
      var ref = norm ? mediana(c.pontos[m].Redis) : 100, n = function (a) { return a.map(function (u) { return u / ref * 100; }); };
      var p = norm ? { Redis: n(c.pontos[m].Redis), Valkey: n(c.pontos[m].Valkey) } : c.pontos[m];
      vals = vals.concat(p.Redis, p.Valkey); return { t: t, p: p, ref: ref };
    });
    var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals), folga = (hi - lo) * 0.1 || 1;
    var a = lo - folga, b = hi + folga, x = escala(a, b, ml, W - mr), s = svg(W, H), tk = ticks(a, b);
    tk.v.forEach(function (v) {
      s.appendChild(el("line", { x1: x(v), x2: x(v), y1: 10, y2: H - 22, class: norm && Math.abs(v - 100) < 1e-6 ? "zero" : "grade" }));
      s.appendChild(el("text", { x: x(v), y: H - 4, "text-anchor": "middle" }, fmt(v, tk.st < 1 ? 1 : 0) + (norm ? "%" : "")));
    });
    dados.forEach(function (d, k) {
      var y0 = 16 + k * lh;
      s.appendChild(el("text", { x: 0, y: y0 + lane - 2, class: "forte" }, cond(d.t)));
      if (extras && extras[k]) s.appendChild(el("text", { x: 0, y: y0 + lane + 16, style: "fill:" + extras[k][1] }, extras[k][0]));
      ["Redis", "Valkey"].forEach(function (sw, j) {
        var y = y0 + lane / 2 + j * lane, cor = sw === "Redis" ? "var(--redis)" : "var(--valkey)";
        desenhaFaixa(s, tp, d.p[sw], x, y, cor, d.ref, METS[m].un);
        if (!norm) s.appendChild(el("text", { x: x(Math.max.apply(null, d.p[sw])) + 12, y: y + 5, style: "fill:" + cor }, fmt(mediana(d.p[sw]), 1)));
        if (k === 0) s.appendChild(el("text", { x: W - mr + 8, y: y + 5, style: "fill:" + cor, class: "forte" }, sw));
      });
    });
    s.setAttribute("aria-label", METS[m].nome + " por cenário (" + tp + ")");
    return s;
  }
  /* Situação: barras do Valkey como % do Redis em cada indicador de uso */
  (function () {
    var W = 760, lh = 58, H = 40 + D.adocao.length * lh, ml = 310, mr = 130, s = svg(W, H), x = escala(0, 100, ml, W - mr);
    [0, 25, 50, 75, 100].forEach(function (v) {
      s.appendChild(el("line", { x1: x(v), x2: x(v), y1: 8, y2: H - 26, class: v === 100 ? "zero" : "grade" }));
      s.appendChild(el("text", { x: x(v), y: H - 6, "text-anchor": "middle" }, v === 100 ? "100" : String(v)));
    });
    s.appendChild(el("text", { x: x(100) + 8, y: 20, style: "fill:var(--redis)", class: "forte" }, "= o Redis"));
    D.adocao.forEach(function (r, k) {
      var y = 38 + k * lh, p = 100 * r.Valkey / r.Redis;
      s.appendChild(el("text", { x: 0, y: y + 5, class: "forte" }, r.nome));
      s.appendChild(el("rect", { x: ml, y: y - 13, width: Math.max(3, x(p) - ml), height: 26, rx: 2, fill: "var(--valkey)" }));
      s.appendChild(el("text", { x: x(p) + 8, y: y + 5, class: "forte" }, fmt(p, p < 10 ? 1 : 0) + " a cada 100"));
      s.appendChild(el("text", { x: x(p) + 8, y: y + 21 }, "Valkey " + curto(r.Valkey) + " · Redis " + curto(r.Redis)));
    });
    s.setAttribute("aria-label", "O Valkey como porcentagem do Redis em cinco indicadores de uso");
    $("g-adocao").appendChild(s);
  })();
  /* Memória: barras da mediana em MiB nos quatro cenários */
  (function () {
    var W = 640, lh = 74, H = 28 + memTs.length * lh, ml = 170, s = svg(W, H), mx = Math.max.apply(null, memTs.map(function (t) { return t.redis; })) * 1.12, x = escala(0, mx, ml, W - 100);
    memTs.forEach(function (t, k) {
      var y0 = 8 + k * lh;
      s.appendChild(el("text", { x: 0, y: y0 + 34, class: "forte" }, cond(t)));
      [["Redis", t.redis, "var(--redis)"], ["Valkey", t.valkey, "var(--valkey)"]].forEach(function (b, j) {
        var y = y0 + j * 28;
        s.appendChild(el("rect", { x: ml, y: y + 2, width: x(b[1]) - ml, height: 22, rx: 2, fill: b[2] }));
        s.appendChild(el("text", { x: x(b[1]) + 6, y: y + 18, class: j ? "forte" : "" }, b[0] + " " + fmt(b[1], 0) + (j ? "  (" + sinal(t.dif, 0) + "%)" : "")));
      });
    });
    s.setAttribute("aria-label", "Memória do Redis e do Valkey em quatro cenários; o Valkey usa cerca de 20% menos");
    $("g-mem").appendChild(s);
  })();
  /* Tabela de dados de referência de uma seção */
  function refMetrica(id, m, ts) {
    var d = METS[m].d, h = "<table><caption>Dados de referência · " + METS[m].nome + " (" + METS[m].un + ") · mediana de " + D.n_por_tratamento + " medições por cenário · Fonte: results/completa/testes.csv</caption><thead><tr><th>Cenário</th><th>Redis</th><th>Valkey</th><th>Diferença [margem 95%]</th><th>p corrigido</th><th>Confirmado?</th></tr></thead><tbody>";
    ts.forEach(function (t) {
      var p = t.p_holm < 0.0001 ? "< 0,0001" : fmt(t.p_holm, 2);
      h += "<tr><td>" + cond(t) + "</td><td>" + fmt(t.redis, d) + "</td><td>" + fmt(t.valkey, d) + "</td><td>" + sinal(t.dif, 1) + "% [" + sinal(t.ic_inf, 1) + "; " + sinal(t.ic_sup, 1) + "]</td><td>" + p + "</td><td><span class='pill " + (t.sig ? "sim'>✓ sim" : "nao'>não") + "</span></td></tr>";
    });
    $(id).innerHTML = h + "</tbody></table>";
  }
  (function () {
    var h = "<table><caption>Dados de referência · valores em " + dataBr(D.impacto.data) + " · coletados por script, com fonte e URL em data/impacto/</caption><thead><tr><th>Indicador</th><th>Redis</th><th>Valkey</th><th>Valkey a cada 100</th><th>Fonte</th></tr></thead><tbody>";
    D.adocao.forEach(function (r) { h += "<tr><td>" + r.nome + "</td><td>" + fmt(r.Redis, 0) + "</td><td>" + fmt(r.Valkey, 0) + "</td><td>" + fmt(100 * r.Valkey / r.Redis, 1) + "</td><td>" + r.fonte + "</td></tr>"; });
    $("r-adocao").innerHTML = h + "</tbody></table>";
  })();
  refMetrica("r-mem", "M4", memTs);

  /* Recortes: cada gráfico mostra uma métrica em cenários que nenhum outro gráfico repete */
  function testesDe(m, cs) { return cs.map(function (c) { return D.testes.filter(function (t) { return t.metrica === m && t.comando === c[0] && t.pipeline === c[1] && t.taxa === c[2]; })[0]; }); }
  function selo(ts) { return ts.map(function (t) { return t.sig ? ["✓ confirmado", "var(--ok)"] : ["não confirmado", "var(--mudo)"]; }); }
  function secao(idGraf, idRef, m, cs, tp) { var ts = testesDe(m, cs); $(idGraf).appendChild(distrib(m, ts, tp, true, selo(ts))); refMetrica(idRef, m, ts); return ts; }
  var pct = function (t) { return sinal(t.dif, 0) + "%"; };
  var todosFalsos = function (ts) { return ts.every(function (t) { return !t.sig; }); };

  var lei = secao("g-lei", "r-lei", "M1", [["GET", 1, 0], ["GET", 16, 0]], "box");
  $("t4").textContent = "Na leitura, a velocidade do Valkey é indistinguível da do Redis";
  $("p4").innerHTML = "A diferença foi de " + pct(lei[0]) + " com um comando por vez e de " + pct(lei[1]) + " em lote, dentro da margem de erro. Cada caixa guarda os 50% do meio das " + D.n_por_tratamento + " medições; as caixas do Redis e do Valkey ficam praticamente sobrepostas.";

  var esc = secao("g-esc", "r-esc", "M1", [["SET", 1, 0], ["SET", 16, 0]], "violino");
  $("t5").textContent = "Na escrita, o Valkey pareceu cerca de " + r0(setDif) + "% mais lento, mas ainda não dá para afirmar";
  $("p5").innerHTML = "O Valkey ficou " + pct(esc[0]) + " com um comando por vez e " + pct(esc[1]) + " em lote, " + (todosFalsos(esc) ? "mas o teste estatístico não confirma nenhuma das duas diferenças" : "e parte delas se confirma") + ". As formas mostram onde as medições se concentram (mais largo = mais medições); com só " + D.n_por_tratamento + " pontos, a forma é aproximada.";

  var p50 = secao("g-p50", "r-p50", "M2", [["GET", 16, 0], ["SET", 16, 0]], "pontos");
  $("t6").textContent = "Com envio em lote, a escrita levou " + r0(p50[1].dif) + "% mais tempo para responder, e a leitura ficou igual";
  $("p6").innerHTML = "A resposta típica é o tempo que metade das operações leva. Em lote, a leitura variou " + pct(p50[0]) + " e a escrita " + pct(p50[1]) + ". " + (todosFalsos(p50) ? "Nenhuma das duas diferenças é confirmada pelo teste estatístico." : "") + " Cada ponto é uma medição real.";

  var p99 = secao("g-p99", "r-p99", "M3", [["GET", 1, 0], ["SET", 1, 0]], "box");
  $("t7").textContent = "No pior caso com um comando por vez, as medições variam tanto que as diferenças (" + pct(p99[0]) + " e " + pct(p99[1]) + ") não são confiáveis";
  $("p7").innerHTML = "O pior caso é o tempo que as 1% de operações mais lentas levam. Com um comando por vez, ele oscila 25% a 30% de uma medição para outra, e as caixas do Redis e do Valkey se sobrepõem. " + (todosFalsos(p99) ? "Nenhuma diferença é confirmada." : "");

  var cpu = secao("g-cpu", "r-cpu", "M5", [["GET", 1, 10000], ["SET", 1, 10000]], "violino");
  $("t8").textContent = "Com carga leve, o uso de CPU não mostra diferença confirmada (" + pct(cpu[0]) + " na leitura, " + pct(cpu[1]) + " na escrita)";
  $("p8").innerHTML = "Com carga máxima, a CPU de um núcleo fica no teto nos dois servidores e não diferencia nada. Por isso medimos também com carga leve, de 10 mil operações por segundo. " + (todosFalsos(cpu) ? "Nenhuma diferença é confirmada." : "");

  $("n-exec").textContent = D.execucoes_validas; $("n-rep").textContent = D.n_por_tratamento;

  /* Conclusão */
  $("t10").textContent = "Conclusão: o Valkey economiza memória e empata na leitura; na escrita, ainda falta confirmar";
  var chip = function (cls, txt) { return "<span class=\"chip " + cls + "\">" + txt + "</span>"; };
  $("concl").innerHTML = "<thead><tr><th>Achado</th><th>Dado</th><th>Situação</th></tr></thead><tbody>" +
    "<tr><th scope=\"row\">Memória</th><td>" + r0(memDif) + "% menos (Valkey " + fmt(memValkey, 1) + " MiB × Redis " + fmt(memRedis, 1) + " MiB)</td><td>" + chip("bom", "✓ Confirmado") + "</td></tr>" +
    "<tr><th scope=\"row\">Leitura</th><td>Velocidade " + pct(lei[0]) + " e " + pct(lei[1]) + "</td><td>" + chip("neutro", "= Empate") + "</td></tr>" +
    "<tr><th scope=\"row\">Escrita</th><td>Velocidade " + pct(esc[0]) + " e " + pct(esc[1]) + "</td><td>" + chip("ruim", "! Indício, não confirmado") + "</td></tr></tbody>";
  $("fazer").innerHTML =
    "<li><b>Leitura</b><span>Pode migrar: não houve perda de desempenho e a memória cai cerca de " + r0(memDif) + "%.</span></li>" +
    "<li><b>Escrita</b><span>Meça a sua própria carga antes de migrar. Se a queda de ~" + r0(setDif) + "% for real, serão ~17% a mais de capacidade.</span></li>";
  $("ressalva").innerHTML = "<b>Ressalva:</b> com " + D.n_por_tratamento + " repetições por cenário, só a memória é uma conclusão firme. Para fechar a escrita, o próximo passo é repetir em Linux com 50 repetições.";
  /* Painéis: roteiro e glossário */
  var N = function (t) { return "<span class=\"num\">" + t + "</span>"; };
  var ROT = [
    ["O que é o Valkey", "0:45", "O Valkey é um fork do Redis: em " + N("março de 2024") + ", depois que o Redis mudou de licença, a Linux Foundation criou o Valkey a partir do Redis 7.2.4. Os dois falam o mesmo protocolo e usam os mesmos clientes, então trocar um pelo outro é só trocar a imagem do contêiner. O que muda é a origem, o mantenedor e a licença: o Valkey é BSD-3-Clause, e o Redis passou a usar RSALv2, SSPLv1 e AGPLv3 a partir da versão 8.0. A pergunta do estudo é: além disso, o desempenho muda?"],
    ["Quanto é usado", "0:45", "O Redis ainda é muito maior: " + N(humano(pulls.Redis)) + " de downloads da imagem oficial, contra " + N(humano(pulls.Valkey)) + " do Valkey, ou " + N(fmt(100 * pulls.Valkey / pulls.Redis, 1) + " a cada 100") + ". Nos clientes Python e Node.js a proporção é parecida. Mas o Valkey já tem uso real: " + N(fmt(100 * D.adocao[4].Valkey / D.adocao[4].Redis, 0) + " a cada 100") + " estrelas no GitHub e cerca de " + N("21%") + " dos downloads novos nos últimos 12 dias. Muita gente tem essa decisão pela frente."],
    ["Os testes", "1:00", "Foram " + N(D.execucoes_validas + " execuções") + " controladas: 6 cenários, cada um com " + N(D.n_por_tratamento + " repetições") + " para o Redis e " + D.n_por_tratamento + " para o Valkey. São leitura e escrita, enviando um comando por vez ou 16 em lote, mais duas condições de carga leve só para medir CPU. Medimos velocidade, tempo de resposta típico e no pior caso, memória e CPU. Tudo nas imagens oficiais, com configuração padrão, na mesma máquina e com a mesma carga, em ordem sorteada."],
    ["Memória", "1:00", "Esta é a diferença que se confirma: o Valkey usou " + N(fmt(memValkey, 0) + " MiB") + " e o Redis " + N(fmt(memRedis, 0) + " MiB") + ", cerca de " + N(r0(memDif) + "% menos") + ", nos quatro cenários. O teste estatístico confirma com folga. Um cuidado: nossa base é pequena, e boa parte da economia é o custo fixo do processo, uns 12 MiB; com bases grandes, a diferença relativa tende a ser menor."],
    ["Leitura", "1:00", "Na leitura, a velocidade é indistinguível: " + N(pct(lei[0])) + " com um comando por vez e " + N(pct(lei[1])) + " em lote. As caixas do Redis e do Valkey praticamente se sobrepõem, e o teste não confirma diferença. Na prática, para cache de leitura, não vimos custo de desempenho."],
    ["Escrita", "1:00", "Na escrita, o Valkey ficou cerca de " + N(r0(setDif) + "% abaixo") + " do Redis nos dois formatos (" + N(pct(esc[0])) + " e " + N(pct(esc[1])) + "). Parece um problema, mas o teste não confirma e as formas dos violinos ainda se sobrepõem. Com " + D.n_por_tratamento + " repetições, o poder estatístico é baixo: é um alerta para investigar, não uma prova."],
    ["Resposta típica", "0:45", "Em lote, a leitura respondeu praticamente igual (" + N(pct(p50[0])) + ") e a escrita levou " + N(r0(p50[1].dif) + "% mais tempo") + ", de " + fmt(p50[1].redis, 2) + " para " + fmt(p50[1].valkey, 2) + " ms. É o mesmo padrão da velocidade: um sinal na escrita que o teste não confirma."],
    ["Pior caso", "0:45", "No pior caso, com um comando por vez, as medições oscilam " + N("25% a 30%") + " de uma execução para outra. Por isso as diferenças de " + N(pct(p99[0])) + " e " + N(pct(p99[1])) + " não são confiáveis. É o tipo de métrica que exige muito mais repetições."],
    ["CPU", "0:45", "Com carga máxima, a CPU de um núcleo fica no teto nos dois servidores, então medimos com carga leve, de 10 mil operações por segundo. A diferença foi " + N(pct(cpu[0])) + " na leitura e " + N(pct(cpu[1])) + " na escrita, sem confirmação."],
    ["Conclusão", "1:30", "Em resumo: o Valkey usa cerca de " + N(r0(memDif) + "% menos memória") + ", e isso está confirmado. Na leitura, os dois empatam. Na escrita, há um indício de perda de " + N(r0(setDif) + "%") + " que não conseguimos confirmar. Para cache de leitura, dá para migrar; para escrita, meça a sua própria carga antes, porque se a perda for real seriam uns " + N("17%") + " a mais de capacidade. Com " + D.n_por_tratamento + " repetições, só a memória é conclusão firme; o próximo passo é repetir em Linux com 50 repetições."]
  ];
  var ROTEIRO = "<p class=\"leg-met\">Tempo total: cerca de 9 min 15 s, mais a folga para perguntas.</p>" +
    ROT.map(function (r, k) { return "<h3>" + (k + 1) + " · " + r[0] + " · " + r[1] + "</h3><p>" + r[2] + "</p>"; }).join("") +
    "<h3>Perguntas prováveis</h3><dl>" +
    "<dt>Então o Valkey é mais lento na escrita?</dt><dd>Não dá para afirmar. O sinal é de ~" + r0(setDif) + "%, mas o teste estatístico não o confirma com " + D.n_por_tratamento + " repetições.</dd>" +
    "<dt>Por que só " + D.n_por_tratamento + " repetições?</dt><dd>Limite de tempo de máquina. O plano era 50 e os scripts já estão prontos para isso.</dd>" +
    "<dt>Isso vale para produção?</dt><dd>Só como direção: uma máquina, carga artificial e versões já superadas. Meça a sua carga antes de decidir.</dd></dl>";
  var GLOSS = [
    ["Cache", "Memória rápida que guarda respostas prontas para o sistema não refazer o mesmo trabalho."],
    ["Redis", "Servidor de cache e de dados em memória, o mais usado do mundo."],
    ["Valkey", "Derivado do Redis criado em 2024, mantido pela Linux Foundation; usa o mesmo protocolo."],
    ["Leitura / escrita", "Buscar um dado guardado (GET) / gravar ou atualizar um dado (SET)."],
    ["Um por vez / em lote", "Enviar um comando e esperar a resposta, ou enviar 16 de uma vez (pipeline)."],
    ["Velocidade (vazão)", "Quantas operações o servidor completa por segundo."],
    ["Resposta típica (p50)", "Tempo que metade das operações leva ou menos."],
    ["Resposta no pior caso (p99)", "Tempo que 99% das operações levam ou menos; mostra as lentidões raras."],
    ["Memória (MiB)", "Quanto de memória o servidor ocupa. 1 MiB é pouco mais de 1 milhão de bytes."],
    ["Boxplot", "Caixa com os 50% do meio das medições, a mediana no traço e linhas até os extremos típicos."],
    ["Violino", "Forma que mostra onde as medições se concentram; mais largo significa mais medições."],
    ["Mediana", "O valor do meio de uma lista ordenada; menos sensível a medições fora do normal que a média."],
    ["Margem de erro (IC 95%)", "Faixa em que a diferença real provavelmente está. Se inclui o zero, pode não haver diferença."],
    ["Confirmado (p corrigido)", "Quando a diferença é grande demais para ser sorte, mesmo depois do ajuste por testar várias coisas (correção de Holm)."],
    ["Carga leve", "Teste com um ritmo fixo e baixo de operações, usado para comparar o uso de CPU."]
  ];
  var painel = $("painel"), voltaFoco = null;
  function abrir(titulo, html) { voltaFoco = document.activeElement; $("painel-t").textContent = titulo; $("painel-c").innerHTML = html; painel.hidden = false; $("b-fechar").focus(); }
  function fechar() { if (!painel.hidden) { painel.hidden = true; if (voltaFoco) voltaFoco.focus(); } }
  function roteiro() { abrir("Roteiro de apresentação", ROTEIRO); }
  function glossario() { abrir("Glossário", "<dl>" + GLOSS.map(function (g) { return "<dt>" + g[0] + "</dt><dd>" + g[1] + "</dd>"; }).join("") + "</dl>"); }
  /* Tema claro/escuro */
  var temaBtn = $("b-tema"), mq = window.matchMedia("(prefers-color-scheme: dark)");
  function temaAtual() { return document.documentElement.getAttribute("data-theme") || (mq.matches ? "dark" : "light"); }
  function rotuloTema() { var escuro = temaAtual() === "dark"; temaBtn.textContent = escuro ? "Modo claro" : "Modo escuro"; temaBtn.setAttribute("aria-pressed", escuro); }
  try { var salvo = localStorage.getItem("tema"); if (salvo === "dark" || salvo === "light") document.documentElement.setAttribute("data-theme", salvo); } catch (e) {}
  temaBtn.addEventListener("click", function () {
    var novo = temaAtual() === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", novo);
    try { localStorage.setItem("tema", novo); } catch (e) {}
    rotuloTema();
  });
  rotuloTema();
  $("b-gloss").addEventListener("click", glossario); $("b-fechar").addEventListener("click", fechar);

  /* Modo apresentação */
  var passos = Array.prototype.slice.call(document.querySelectorAll(".passo")), idx = 0, ativo = false, raiz = document.documentElement;
  function mostrar() {
    passos.forEach(function (p, i) { p.classList.toggle("ativo", i === idx); });
    $("contador").textContent = (idx + 1) + " de " + passos.length + " · " + passos[idx].dataset.titulo;
    $("b-ant").disabled = idx === 0; $("b-prox").disabled = idx === passos.length - 1;
  }
  function apresentacao(on) {
    ativo = on; raiz.classList.toggle("apresentacao", on); $("nav-apres").hidden = !on;
    $("b-apres").textContent = on ? "Sair da apresentação" : "Modo apresentação";
    if (on) { idx = 0; mostrar(); window.scrollTo(0, 0); }
  }
  function ir(d) { if (!ativo) return; idx = Math.max(0, Math.min(passos.length - 1, idx + d)); mostrar(); window.scrollTo(0, 0); }
  $("b-apres").addEventListener("click", function () { apresentacao(!ativo); });
  $("b-sair").addEventListener("click", function () { apresentacao(false); });
  $("b-ant").addEventListener("click", function () { ir(-1); }); $("b-prox").addEventListener("click", function () { ir(1); });
  document.addEventListener("keydown", function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var tag = (e.target.tagName || "").toLowerCase(), campo = tag === "input" || tag === "textarea";
    if (e.key === "Escape") { if (!painel.hidden) fechar(); else if (ativo) apresentacao(false); return; }
    if (campo || !painel.hidden) return;
    if (e.key === "ArrowRight" || e.key === "PageDown" || (e.key === " " && ativo && tag !== "button")) { ir(1); e.preventDefault(); }
    else if (e.key === "ArrowLeft" || e.key === "PageUp") { ir(-1); }
    else if (e.key === "p" || e.key === "P") apresentacao(!ativo);
    else if (e.key === "r" || e.key === "R") roteiro();
    else if (e.key === "g" || e.key === "G") glossario();
  });
  if (location.hash === "#apresentacao") apresentacao(true);
  else if (location.hash === "#roteiro") roteiro();
  else if (location.hash === "#glossario") glossario();
  else if (/^#passo[0-9]$/.test(location.hash)) { apresentacao(true); idx = +location.hash.slice(6); mostrar(); }
})();
