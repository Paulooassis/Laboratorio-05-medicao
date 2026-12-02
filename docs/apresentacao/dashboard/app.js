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

  /* Indicadores */
  function kpi(cls, rot, val, chip, exp) {
    return "<article class=\"kpi " + cls + "\"><span class=\"rot\">" + rot + "</span><span class=\"val\">" + val + "</span><span class=\"chip " + cls + "\">" + chip + "</span><span class=\"exp\">" + exp + "</span></article>";
  }
  $("kpis").innerHTML =
    kpi("bom", "Memória usada", "▼ " + r0(memDif) + "% menos", "✓ Bom", "Menos memória permite servidores menores e mais baratos.") +
    kpi("neutro", "Velocidade de leitura", "= igual", "– Neutro", "A diferença (até " + r0(getMax) + "%) cabe na margem de erro: na prática, empate.") +
    kpi("ruim", "Velocidade de escrita", "▼ " + r0(setDif) + "% menos", "! Atenção", "Pode ser mais lento ao gravar, mas ainda não dá para afirmar.") +
    kpi("neutro", "Base do estudo", D.execucoes_validas + " testes", "– Limite", D.n_por_tratamento + " por cenário (o plano era 50): poucas repetições para cravar diferenças pequenas.");

  /* Gráfico 1: adoção */
  $("p1").innerHTML = "O Redis é o servidor de cache mais usado do mundo. O Valkey nasceu dele em 2024, fala o mesmo protocolo e pode ser instalado no lugar do Redis trocando a imagem do contêiner. Por isso, muitas equipes têm essa decisão pela frente.";
  (function () {
    var W = 640, H = 120, s = svg(W, H), x = escala(0, pulls.Redis, 90, W - 150);
    [["Redis", "var(--redis)"], ["Valkey", "var(--valkey)"]].forEach(function (r, k) {
      var y = 30 + k * 48, v = pulls[r[0]];
      s.appendChild(el("text", { x: 0, y: y + 5, class: "forte" }, r[0]));
      s.appendChild(el("rect", { x: 90, y: y - 14, width: Math.max(3, x(v) - 90), height: 28, rx: 3, fill: r[1] }));
      s.appendChild(el("text", { x: x(v) + 8, y: y + 5, class: "forte" }, humano(v)));
    });
    s.setAttribute("aria-label", "Downloads da imagem oficial: Redis " + humano(pulls.Redis) + ", Valkey " + humano(pulls.Valkey));
    $("g-adocao").appendChild(s);
  })();
  $("x1").innerHTML = "O Valkey tem " + fmt(shareValkey, 1) + "% dos downloads acumulados, mas ficou com cerca de 21% dos novos entre 17/11 e 29/11/2026. Fonte: Docker Hub, em " + dataBr(D.impacto.data) + ".";

  /* Gráfico 2: memória */
  $("p2").innerHTML = "Em média, o Redis usou " + fmt(memRedis, 0) + " MiB e o Valkey " + fmt(memValkey, 0) + " MiB. A diferença apareceu nas quatro situações testadas e é a única que os testes estatísticos confirmam.";
  (function () {
    var W = 640, lh = 74, H = 28 + memTs.length * lh, ml = 170, s = svg(W, H);
    var mx = Math.max.apply(null, memTs.map(function (t) { return t.redis; })) * 1.12, x = escala(0, mx, ml, W - 90);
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
  $("x2").innerHTML = "Cuidado ao extrapolar: nossa base de dados é pequena (cerca de 25 MB), e boa parte dessa economia é o custo fixo de cada servidor (~12 MiB). Em bases grandes, a diferença relativa tende a ser menor.";

  /* Gráfico 3: velocidade (vazão) com margem de erro */
  var todos = getTs.concat(setTs);
  $("p3").innerHTML = "Na <b>leitura</b>, o Valkey ficou igual ao Redis. Na <b>escrita</b>, ficou cerca de " + r0(setDif) + "% abaixo nos dois formatos, mas " + (nenhumConfirmado ? "o teste estatístico não confirma a diferença em nenhum dos dois" : "a margem de erro é grande") + ". Com " + D.n_por_tratamento + " repetições, o resultado é um alerta e não uma prova.";
  (function () {
    var W = 640, lh = 56, H = 56 + todos.length * lh, ml = 170, mr = 130, s = svg(W, H);
    var lo = Math.min(0, Math.min.apply(null, todos.map(function (t) { return t.ic_inf; }))) - 6, hi = Math.max(0, Math.max.apply(null, todos.map(function (t) { return t.ic_sup; }))) + 6;
    var x = escala(lo, hi, ml, W - mr);
    for (var v = Math.ceil(lo / 10) * 10; v <= hi; v += 10) s.appendChild(el("line", { x1: x(v), x2: x(v), y1: 6, y2: H - 40, class: v === 0 ? "zero" : "grade" }));
    for (var u = Math.ceil(lo / 20) * 20; u <= hi; u += 20) s.appendChild(el("text", { x: x(u), y: H - 22, "text-anchor": "middle" }, (u > 0 ? "+" : u < 0 ? "−" : "") + Math.abs(u) + "%"));
    s.appendChild(el("text", { x: x(0) - 8, y: H - 4, "text-anchor": "end" }, "← Valkey mais lento"));
    s.appendChild(el("text", { x: x(0) + 8, y: H - 4 }, "Valkey mais rápido →"));
    todos.forEach(function (t, k) {
      var y = 34 + k * lh, queda = t.dif <= -10, cor = queda ? "var(--ruim)" : "var(--mudo)";
      s.appendChild(el("text", { x: 0, y: y + 5, class: "forte" }, cond(t)));
      s.appendChild(el("line", { x1: x(t.ic_inf), x2: x(t.ic_sup), y1: y, y2: y, stroke: cor, "stroke-width": 3, "stroke-linecap": "round" }));
      s.appendChild(el("circle", { cx: x(t.dif), cy: y, r: 7, fill: cor }));
      s.appendChild(el("text", { x: x(t.dif), y: y - 14, "text-anchor": "middle", class: "forte" }, sinal(t.dif, 0) + "%"));
      s.appendChild(el("text", { x: W - mr + 14, y: y + 5, style: "fill:" + (t.sig ? "var(--ok)" : "var(--mudo)") }, t.sig ? "✓ confirmado" : "não confirmado"));
    });
    s.setAttribute("aria-label", "Diferença de velocidade do Valkey em relação ao Redis, com margem de erro, em leitura e escrita");
    $("g-vel").appendChild(s);
  })();
  $("x3").innerHTML = "Como ler: o ponto é a diferença estimada; a barra é a margem de erro de 95%. Quando a barra cruza a linha do zero, os dados não excluem que os dois sejam iguais. O selo \"confirmado\" vem do teste estatístico com correção para vários testes, que é mais rígido que a barra sozinha.";

  /* Ações e limites */
  $("fazer").innerHTML =
    "<li><b>Cache de leitura</b><span>Migrar não mostrou perda de desempenho e economiza cerca de " + r0(memDif) + "% de memória.</span></li>" +
    "<li><b>Carga com muita escrita</b><span>Meça a sua própria carga antes de migrar. Se a queda de ~" + r0(setDif) + "% for real, serão ~17% a mais de capacidade para o mesmo pico.</span></li>" +
    "<li><b>Próximo passo</b><span>Repetir o estudo em Linux, com 50 repetições por cenário e as versões novas (Redis 8.12, Valkey 9.2). Os scripts já fazem isso.</span></li>";
  $("limites").innerHTML =
    "<li><b>Poucas repetições:</b> " + D.n_por_tratamento + " por cenário em vez de 50. Só diferenças grandes, como a de memória, podem ser afirmadas.</li>" +
    "<li><b>Ambiente:</b> notebook com Windows, o servidor e o gerador de carga na mesma máquina.</li>" +
    "<li><b>Carga artificial:</b> uma operação por vez, base pequena e configuração padrão.</li>" +
    "<li><b>Versões:</b> já superadas por Redis 8.12 e Valkey 9.2; uma só máquina e uma só instância.</li>";

  /* Detalhes técnicos (métricas, tabela, interação) */
  var METS = {
    M1: { nome: "Velocidade", un: "operações por segundo", d: 0, txt: "Quanto mais, melhor." },
    M2: { nome: "Resposta típica", un: "ms (p50)", d: 2, txt: "Tempo que metade das operações leva. Quanto menos, melhor." },
    M3: { nome: "Resposta no pior caso", un: "ms (p99)", d: 2, txt: "Tempo que 99% das operações levam: muito instável com poucas repetições." },
    M4: { nome: "Memória", un: "MiB", d: 1, txt: "Quanto menos, melhor." },
    M5: { nome: "CPU", un: "% de um núcleo", d: 1, txt: "Só com carga leve: com carga máxima os dois ficam no teto." }
  };
  var atual = "M4", abas = $("abas");
  Object.keys(METS).forEach(function (m) {
    var b = document.createElement("button");
    b.type = "button"; b.setAttribute("role", "tab"); b.textContent = METS[m].nome; b.dataset.m = m;
    b.addEventListener("click", function () { atual = m; render(); });
    abas.appendChild(b);
  });

  function pontos(m, ts) {
    var W = 640, lh = 56, H = 34 + ts.length * lh, ml = 170, mr = 70, vals = [];
    var dados = ts.map(function (t) {
      var c = D.condicoes.filter(function (c) { return c.comando === t.comando && c.pipeline === t.pipeline && c.taxa === t.taxa; })[0];
      vals = vals.concat(c.pontos[m].Redis, c.pontos[m].Valkey); return { t: t, p: c.pontos[m] };
    });
    var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals), base0 = m === "M4" || m === "M1";
    var a = base0 ? 0 : lo - (hi - lo) * 0.1, b = hi + (hi - lo) * 0.08, x = escala(a, b, ml, W - mr), s = svg(W, H);
    for (var i = 0; i <= 4; i++) {
      var v = a + (b - a) * i / 4;
      s.appendChild(el("line", { x1: x(v), x2: x(v), y1: 10, y2: H - 22, class: "grade" }));
      s.appendChild(el("text", { x: x(v), y: H - 4, "text-anchor": "middle" }, m === "M1" ? fmt(v / 1000, 0) + " mil" : fmt(v, METS[m].d)));
    }
    dados.forEach(function (d, k) {
      var y0 = 16 + k * lh;
      s.appendChild(el("text", { x: 0, y: y0 + 24, class: "forte" }, cond(d.t)));
      ["Redis", "Valkey"].forEach(function (sw, j) {
        var y = y0 + 8 + j * 22, cor = sw === "Redis" ? "var(--redis)" : "var(--valkey)", med = mediana(d.p[sw]);
        s.appendChild(el("line", { x1: x(med), x2: x(med), y1: y - 9, y2: y + 9, stroke: cor, "stroke-width": 3 }));
        d.p[sw].forEach(function (v) {
          var c = el("circle", { cx: x(v), cy: y, r: 4, fill: cor, "fill-opacity": .5, stroke: cor });
          c.appendChild(el("title", {}, sw + ": " + fmt(v, METS[m].d) + " " + METS[m].un)); s.appendChild(c);
        });
        if (k === 0) s.appendChild(el("text", { x: W - mr + 8, y: y + 5, style: "fill:" + cor, class: "forte" }, sw));
      });
    });
    s.setAttribute("aria-label", METS[m].nome + " por cenário, uma medição por ponto");
    return s;
  }
  function forest(ts) {
    var W = 460, lh = 46, H = 40 + ts.length * lh, ml = 150, mr = 20, s = svg(W, H);
    var lo = Math.min(0, Math.min.apply(null, ts.map(function (t) { return t.ic_inf; }))), hi = Math.max(0, Math.max.apply(null, ts.map(function (t) { return t.ic_sup; })));
    var pad = (hi - lo) * 0.08, x = escala(lo - pad, hi + pad, ml, W - mr), passo = (hi - lo) > 60 ? 25 : (hi - lo) > 20 ? 10 : 5;
    for (var v = Math.ceil((lo - pad) / passo) * passo; v <= hi + pad; v += passo) {
      s.appendChild(el("line", { x1: x(v), x2: x(v), y1: 10, y2: H - 22, class: v === 0 ? "zero" : "grade" }));
      s.appendChild(el("text", { x: x(v), y: H - 4, "text-anchor": "middle" }, (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v) + "%"));
    }
    ts.forEach(function (t, k) {
      var y = 28 + k * lh, cor = t.sig ? "var(--ok)" : "var(--mudo)";
      s.appendChild(el("text", { x: 0, y: y + 5, class: "forte" }, cond(t)));
      s.appendChild(el("line", { x1: x(t.ic_inf), x2: x(t.ic_sup), y1: y, y2: y, stroke: cor, "stroke-width": 3, "stroke-linecap": "round" }));
      var c = el("circle", { cx: x(t.dif), cy: y, r: 5, fill: cor });
      c.appendChild(el("title", {}, "Diferença " + fmt(t.dif, 1) + "% [" + fmt(t.ic_inf, 1) + "; " + fmt(t.ic_sup, 1) + "]")); s.appendChild(c);
      s.appendChild(el("text", { x: x(t.dif), y: y - 12, "text-anchor": "middle" }, sinal(t.dif, 1) + "%"));
    });
    s.setAttribute("aria-label", "Diferença percentual das medianas com margem de erro de 95%");
    return s;
  }
  function tabela(ts, m) {
    var h = "<thead><tr><th>Cenário</th><th>Redis</th><th>Valkey</th><th>Diferença (%) [margem 95%]</th><th>p corrigido</th><th>Tamanho do efeito</th><th>Confirmado?</th></tr></thead><tbody>";
    ts.forEach(function (t) {
      var p = t.p_holm < 0.0001 ? "< 0,0001" : fmt(t.p_holm, 3), d = METS[m].d;
      h += "<tr><td>" + cond(t) + "</td><td>" + fmt(t.redis, d) + "</td><td>" + fmt(t.valkey, d) + "</td><td>" + sinal(t.dif, 1) + " [" + sinal(t.ic_inf, 1) + "; " + sinal(t.ic_sup, 1) + "]</td><td>" + p + "</td><td>" + t.magnitude + "</td><td><span class='pill " + (t.sig ? "sim'>✓ sim" : "nao'>não") + "</span></td></tr>";
    });
    $("tab").innerHTML = h + "</tbody>";
  }
  function render() {
    Array.prototype.forEach.call(abas.children, function (b) { b.setAttribute("aria-selected", String(b.dataset.m === atual)); });
    var ts = D.testes.filter(function (t) { return t.metrica === atual; });
    limpa($("graf-pontos")); limpa($("graf-forest"));
    if (!ts.length) { $("graf-pontos").innerHTML = "<p class=\"vazio\">Sem testes para esta métrica.</p>"; $("tab").innerHTML = ""; return; }
    $("leg-met").textContent = METS[atual].nome + " (" + METS[atual].un + "). " + METS[atual].txt;
    $("graf-pontos").appendChild(pontos(atual, ts)); $("graf-forest").appendChild(forest(ts)); tabela(ts, atual);
  }
  function interacao() {
    var I = D.interacao, W = 460, H = 260, ml = 52, mr = 90, mt = 20, mb = 44, s = svg(W, H), vs = [];
    I.forEach(function (i) { vs.push(i.dif1, i.dif16); });
    var lo = Math.min.apply(null, vs) - 4, hi = Math.max.apply(null, vs) + 4, y = escala(lo, hi, H - mb, mt), x = escala(0, 1, ml, W - mr);
    for (var v = Math.ceil(lo / 5) * 5; v <= hi; v += 5) {
      s.appendChild(el("line", { x1: ml, x2: W - mr, y1: y(v), y2: y(v), class: v === 0 ? "zero" : "grade" }));
      s.appendChild(el("text", { x: ml - 8, y: y(v) + 5, "text-anchor": "end" }, (v < 0 ? "−" : "") + Math.abs(v) + "%"));
    }
    s.appendChild(el("text", { x: x(0), y: H - 14, "text-anchor": "middle", class: "forte" }, "um por vez"));
    s.appendChild(el("text", { x: x(1), y: H - 14, "text-anchor": "middle", class: "forte" }, "em lote (16)"));
    I.forEach(function (i, k) {
      var cor = k ? "var(--fg)" : "var(--mudo)";
      s.appendChild(el("line", { x1: x(0), x2: x(1), y1: y(i.dif1), y2: y(i.dif16), stroke: cor, "stroke-width": 2 }));
      [[0, i.dif1], [1, i.dif16]].forEach(function (p) { s.appendChild(el("circle", { cx: x(p[0]), cy: y(p[1]), r: 5, fill: cor })); });
      s.appendChild(el("text", { x: x(1) + 12, y: y(i.dif16) + 5, style: "fill:" + cor, class: "forte" }, i.comando === "GET" ? "Leitura" : "Escrita"));
    });
    s.setAttribute("aria-label", "Diferença na velocidade por forma de envio, leitura e escrita");
    $("graf-int").appendChild(s);
    var g = I[0], st = I[1];
    $("txt-int").innerHTML =
      "<p><b>Escrita:</b> o Valkey fica " + fmt(Math.abs(st.dif1), 1) + "% abaixo enviando um comando por vez e " + fmt(Math.abs(st.dif16), 1) + "% abaixo em lote. As retas são paralelas: o formato de envio não muda o efeito.</p>" +
      "<p>O teste estatístico (" + st.metodo + ") sinalizou interação (p corrigido = " + fmt(st.p_holm, 3) + "), mas isso depende de duas medições extremas do Redis. Sem elas, p = 0,060.</p>" +
      "<p><b>Leitura:</b> p corrigido = " + fmt(g.p_holm, 2) + ". Inconclusivo.</p>";
  }
  render(); interacao();

  /* Painéis: roteiro e glossário */
  var N = function (t) { return "<span class=\"num\">" + t + "</span>"; };
  var ROTEIRO =
    "<h3>Abertura</h3><p class=\"abertura\">Se a sua equipe usa Redis como cache, vale trocar pelo Valkey? Medimos para responder.</p>" +
    "<h3>Pontos, na ordem da tela</h3><ol>" +
    "<li><b>Situação.</b> O Redis tem " + N(humano(pulls.Redis)) + " de downloads; o Valkey, " + N(humano(pulls.Valkey)) + ", mas já é a alternativa que os provedores de nuvem oferecem.</li>" +
    "<li><b>O que está bom.</b> O Valkey usa " + N(r0(memDif) + "% menos memória") + ", nos 4 cenários.</li>" +
    "<li><b>Leitura.</b> Empate: a diferença máxima foi " + N(r0(getMax) + "%") + ", dentro da margem de erro.</li>" +
    "<li><b>O que preocupa.</b> Na escrita, o Valkey ficou " + N(r0(setDif) + "% abaixo") + ", mas com só " + N(D.n_por_tratamento + " repetições") + " não dá para afirmar.</li>" +
    "<li><b>O que fazer.</b> Para leitura, migrar compensa. Para escrita, meça a sua carga antes; a perda, se existir, exigiria ~" + N("17%") + " mais capacidade.</li></ol>" +
    "<h3>Perguntas prováveis</h3><dl>" +
    "<dt>Então o Valkey é mais lento na escrita?</dt><dd>Não dá para afirmar. O sinal é de ~" + r0(setDif) + "%, mas o teste estatístico não a confirma (em um dos formatos a margem até exclui o zero, porém não resiste à correção). Precisa de mais repetições.</dd>" +
    "<dt>Por que só " + D.n_por_tratamento + " repetições?</dt><dd>Limite de tempo de máquina. O plano era 50 e os scripts já estão prontos para isso.</dd>" +
    "<dt>Isso vale para produção?</dt><dd>Só como direção: uma máquina, carga artificial e versões já superadas. Meça a sua carga antes de decidir.</dd></dl>" +
    "<h3>Fechamento</h3><p class=\"abertura\">Para leitura, a troca economiza memória sem perda visível; para escrita, teste com a sua carga antes de migrar.</p>";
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
  $("b-roteiro").addEventListener("click", roteiro); $("b-gloss").addEventListener("click", glossario); $("b-fechar").addEventListener("click", fechar);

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
  else if (/^#passo[0-4]$/.test(location.hash)) { apresentacao(true); idx = +location.hash.slice(6); mostrar(); }
})();
