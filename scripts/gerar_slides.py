"""Gera os slides da apresentacao de 10 minutos (docs/10-roteiro-apresentacao.md).

Uso: python scripts/gerar_slides.py [--saida docs/apresentacao/slides.pptx]

Os numeros dos graficos vem de results/completa/testes.csv, para os slides nao
divergirem dos resultados. Requer python-pptx (requirements-dev.txt).
"""
from __future__ import annotations

import argparse
from pathlib import Path

import pandas as pd
from pptx import Presentation
from pptx.chart.data import CategoryChartData
from pptx.dml.color import RGBColor
from pptx.enum.chart import XL_CHART_TYPE, XL_LEGEND_POSITION, XL_LABEL_POSITION
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.util import Inches, Pt

RAIZ = Path(__file__).resolve().parent.parent
FONTE = "Calibri"
NAVY, BRANCO, CINZA, CLARO = RGBColor(0x14, 0x21, 0x3D), RGBColor(0xFF, 0xFF, 0xFF), RGBColor(0x5A, 0x64, 0x73), RGBColor(0xEE, 0xF1, 0xF6)
REDIS, VALKEY = RGBColor(0xC0, 0x39, 0x2B), RGBColor(0x24, 0x71, 0xA3)
VERDE, AMBAR = RGBColor(0x1E, 0x8E, 0x5A), RGBColor(0xB9, 0x77, 0x0E)

prs = Presentation()
prs.slide_width, prs.slide_height = Inches(13.333), Inches(7.5)
VAZIO = prs.slide_layouts[6]


def fundo(slide, cor):
    f = slide.background.fill
    f.solid()
    f.fore_color.rgb = cor


def texto(slide, x, y, w, h, runs, tam=18, cor=NAVY, negrito=False, alinh=PP_ALIGN.LEFT, ancora=MSO_ANCHOR.TOP, nome=None):
    """runs: str ou lista de paragrafos (str ou (str, dict))."""
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    if nome:
        tb.name = nome
    tf = tb.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = ancora
    tf.margin_left = tf.margin_right = Inches(0.05)
    paras = [runs] if isinstance(runs, str) else runs
    for i, p in enumerate(paras):
        txt, o = (p, {}) if isinstance(p, str) else p
        par = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        par.alignment = o.get("alinh", alinh)
        par.space_after = Pt(o.get("depois", 8))
        r = par.add_run()
        r.text = txt
        r.font.name = FONTE
        r.font.size = Pt(o.get("tam", tam))
        r.font.bold = o.get("negrito", negrito)
        r.font.color.rgb = o.get("cor", cor)
    return tb


def cartao(slide, x, y, w, h, cor=CLARO, nome=None):
    s = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    s.adjustments[0] = 0.06
    s.fill.solid()
    s.fill.fore_color.rgb = cor
    s.line.fill.background()
    s.shadow.inherit = False
    if nome:
        s.name = nome
    return s


def titulo(slide, txt, cor=NAVY):
    texto(slide, 0.6, 0.4, 12.1, 1.0, txt, tam=36, cor=cor, negrito=True, ancora=MSO_ANCHOR.MIDDLE, nome="Titulo")


def numero(slide, n):
    texto(slide, 12.2, 6.95, 0.8, 0.4, str(n), tam=12, cor=CINZA, alinh=PP_ALIGN.RIGHT, nome="Numero do slide")


def estatistica(slide, x, y, w, valor, rotulo, cor=NAVY, h=2.0):
    cartao(slide, x, y, w, h)
    texto(slide, x, y + 0.2, w, 1.0, valor, tam=48, cor=cor, negrito=True, alinh=PP_ALIGN.CENTER, ancora=MSO_ANCHOR.MIDDLE)
    texto(slide, x + 0.15, y + 1.2, w - 0.3, h - 1.25, rotulo, tam=16, cor=CINZA, alinh=PP_ALIGN.CENTER)


def grafico_barras(slide, x, y, w, h, cats, series, cores, fmt, tam=14, titulo_eixo=None, legenda=True):
    cd = CategoryChartData()
    cd.categories = cats
    for nome, vals in series:
        cd.add_series(nome, vals)
    gf = slide.shapes.add_chart(XL_CHART_TYPE.COLUMN_CLUSTERED, Inches(x), Inches(y), Inches(w), Inches(h), cd)
    ch = gf.chart
    ch.font.size, ch.font.name = Pt(tam), FONTE
    ch.has_title = False
    ch.has_legend = legenda
    if legenda:
        ch.legend.position, ch.legend.include_in_layout = XL_LEGEND_POSITION.BOTTOM, False
        ch.legend.font.size = Pt(tam)
    pl = ch.plots[0]
    pl.gap_width, pl.has_data_labels = 60, True
    pl.data_labels.number_format, pl.data_labels.number_format_is_linked = fmt, False
    pl.data_labels.font.size, pl.data_labels.font.bold = Pt(tam), True
    pl.data_labels.position = XL_LABEL_POSITION.OUTSIDE_END
    for s, c in zip(pl.series, cores):
        s.format.fill.solid()
        s.format.fill.fore_color.rgb = c
        s.invert_if_negative = False
    ch.value_axis.has_major_gridlines = False
    ch.value_axis.visible = False
    ch.category_axis.tick_labels.font.size = Pt(tam)
    if titulo_eixo:
        ch.value_axis.has_title = False
    return ch


def notas(slide, txt):
    slide.notes_slide.notes_text_frame.text = txt


def ler_testes() -> pd.DataFrame:
    t = pd.read_csv(RAIZ / "results" / "completa" / "testes.csv")
    t["cond"] = t.comando + " · p" + t.pipeline.astype(str)
    return t


def construir(saida: Path) -> None:
    t = ler_testes()
    m4 = t[t.metrica == "M4"]
    m1 = t[t.metrica == "M1"]
    ordem = ["GET · p1", "GET · p16", "SET · p1", "SET · p16"]
    m4 = m4.set_index("cond").loc[ordem]
    m1 = m1.set_index("cond").loc[ordem]

    # 1. Titulo
    s = prs.slides.add_slide(VAZIO); fundo(s, NAVY)
    texto(s, 0.8, 1.3, 11.7, 1.8, "Redis × Valkey em operação", tam=54, cor=BRANCO, negrito=True, nome="Titulo")
    texto(s, 0.8, 3.0, 11.7, 1.6, "Trocar o servidor de cache muda o desempenho?", tam=32, cor=RGBColor(0xCA, 0xDC, 0xFC))
    texto(s, 0.8, 5.4, 11.7, 1.2, ["Paulo Assis · Rafael Franco · Vitor Rebula Nogueira",
                                    ("Laboratório de Experimentação de Software · PUC Minas · Prof. Danilo Maia", {"tam": 16, "cor": RGBColor(0xCA, 0xDC, 0xFC)})], tam=20, cor=BRANCO)
    notas(s, "Paulo (0:30). Se uma equipe que roda Redis como cache trocar a imagem do conteiner pelo Valkey, o desempenho muda? Medimos com as duas imagens oficiais, na mesma maquina e com a mesma carga.")

    # 2. Contexto
    s = prs.slides.add_slide(VAZIO); titulo(s, "Quem opera Redis tem uma decisão")
    estatistica(s, 0.6, 1.8, 3.9, "11,8 bi", "pulls da imagem oficial do Redis; 1º entre os bancos chave-valor (DB-Engines)", REDIS, h=2.5)
    estatistica(s, 4.7, 1.8, 3.9, "3,6%", "dos pulls acumulados são do Valkey (fork do Redis 7.2.4, Linux Foundation)", VALKEY, h=2.5)
    estatistica(s, 8.8, 1.8, 3.9, "21%", "dos pulls novos entre 17/11 e 29/11/2026 já são do Valkey", VALKEY, h=2.5)
    texto(s, 0.6, 4.6, 12.1, 2.2, [
        "Mesmo protocolo e mesmos clientes: trocar um pelo outro é trocar a imagem.",
        "Nuvens já oferecem Valkey gerenciado, e o Redis mudou de licença em 2024.",
        ("PP: trocar o Redis pelo Valkey muda a vazão, a latência e o consumo de recursos?", {"negrito": True, "cor": NAVY})], tam=20, cor=CINZA)
    numero(s, 2)
    notas(s, "Paulo (1:00). Fonte: docs/08, secao 8.1. Redis 1o no DB-Engines, 11,8 bilhoes de pulls. Valkey 3,6% dos pulls acumulados, 21% dos novos em 12 dias.")

    # 3. Metodo
    s = prs.slides.add_slide(VAZIO); titulo(s, "Como medimos")
    texto(s, 0.6, 1.7, 7.4, 5.0, [
        ("Redis 8.10.3 × Valkey 9.1.3", {"negrito": True, "cor": NAVY}),
        "Imagens oficiais, configuração padrão, mesma máquina",
        ("Fatorial: software × GET/SET × pipeline 1/16", {"negrito": True, "cor": NAVY}),
        "Mais uma condição de carga fixa, para a CPU",
        ("Cada execução: contêiner novo, 100 mil chaves, 30 s de carga", {"negrito": True, "cor": NAVY}),
        "Ordem sorteada em blocos (memtier_benchmark)",
        ("Métricas: vazão, latência p50/p99, memória, CPU", {"negrito": True, "cor": NAVY}),
        "t de Welch, Holm, IC 95% e tamanho do efeito"], tam=20, cor=CINZA)
    estatistica(s, 8.6, 1.8, 4.1, "12", "tratamentos (8 saturados + 4 de carga fixa)", NAVY, h=1.9)
    estatistica(s, 8.6, 4.0, 4.1, "n = 5", "execuções por tratamento: 60 válidas", AMBAR, h=1.9)
    numero(s, 3)
    notas(s, "Paulo (1:30). Fonte: docs/09, secoes 2.2 a 2.4. Passagem: Agora o Rafael mostra o que saiu.")

    # 4. Memoria
    s = prs.slides.add_slide(VAZIO); titulo(s, "Memória: o Valkey usa ~20% menos")
    grafico_barras(s, 0.5, 1.6, 8.2, 5.2, ordem,
                   [("Redis", [round(v, 1) for v in m4.mediana_redis]), ("Valkey", [round(v, 1) for v in m4.mediana_valkey])],
                   [REDIS, VALKEY], '0.0" MiB"')
    estatistica(s, 9.1, 1.8, 3.7, "−20%", "memória residente, nas 4 condições (IC ±0,5 p.p.)", VERDE, h=2.0)
    texto(s, 9.1, 4.0, 3.7, 2.8, ["p Holm < 0,0001: a única diferença confirmada.",
                                   ("Base pequena (~25 MB): é sobretudo o custo base do processo, ~12 MiB por instância.", {"tam": 16})], tam=18, cor=CINZA)
    numero(s, 4)
    notas(s, "Rafael (1:00). 48 MiB contra 60 MiB, grupos sem sobreposicao, p Holm < 0,0001. Diferenca principalmente de custo base do processo, nao eficiencia por chave.")

    # 5. Leitura e escrita
    s = prs.slides.add_slide(VAZIO); titulo(s, "Leitura igual; escrita −14%, a confirmar")
    ch = grafico_barras(s, 0.5, 1.6, 7.9, 5.2, ordem,
                        [("Dif. de vazão, Valkey vs Redis (%)", [round(v, 1) for v in m1.dif_mediana_pct])],
                        [VALKEY], '+0.0"%";−0.0"%"', legenda=False)
    ch.plots[0].vary_by_categories = False
    for i, v in enumerate(m1.dif_mediana_pct):
        pt = ch.plots[0].series[0].points[i]
        pt.format.fill.solid()
        pt.format.fill.fore_color.rgb = REDIS if v < -5 else VALKEY
    from pptx.enum.chart import XL_TICK_LABEL_POSITION
    ch.category_axis.tick_label_position = XL_TICK_LABEL_POSITION.LOW
    cartao(s, 8.8, 1.8, 4.0, 2.2)
    texto(s, 8.9, 1.9, 3.8, 2.0, [("GET", {"negrito": True, "tam": 22, "cor": NAVY}),
                                   "+1,3% e −3,0%: ICs incluem o zero. Latência p50 igual."], tam=18, cor=CINZA)
    cartao(s, 8.8, 4.3, 4.0, 2.5)
    texto(s, 8.9, 4.4, 3.8, 2.4, [("SET", {"negrito": True, "tam": 22, "cor": REDIS}),
                                   "−14% de vazão, p50 +11% a +14%. p Holm = 0,90 e 0,22: sinal a confirmar."], tam=18, cor=CINZA)
    numero(s, 5)
    notas(s, "Rafael (1:30). Nenhum teste de vazao ou latencia passou no Holm. Com n = 5 o poder e quase nulo: sinal a confirmar, nao fato.")

    # 6. Pipeline e diagnosticos
    s = prs.slides.add_slide(VAZIO); titulo(s, "O pipeline não muda o efeito")
    cats = ["GET", "SET"]
    p1 = [m1.loc["GET · p1", "dif_mediana_pct"], m1.loc["SET · p1", "dif_mediana_pct"]]
    p16 = [m1.loc["GET · p16", "dif_mediana_pct"], m1.loc["SET · p16", "dif_mediana_pct"]]
    ch = grafico_barras(s, 0.5, 1.6, 6.6, 5.2, cats,
                        [("Pipeline 1", [round(v, 1) for v in p1]), ("Pipeline 16", [round(v, 1) for v in p16])],
                        [NAVY, RGBColor(0x7F, 0x8C, 0xA3)], '+0.0"%";−0.0"%"')
    ch.category_axis.tick_label_position = XL_TICK_LABEL_POSITION.LOW
    texto(s, 7.5, 1.7, 5.3, 5.2, [
        ("SET: −14,3% e −14,4%", {"negrito": True, "cor": NAVY, "tam": 22}),
        "O teste de interação deu p = 0,012, mas depende de 2 execuções extremas do Redis e some nas medianas.",
        ("Diagnóstico de deriva: REPROVADO", {"negrito": True, "cor": AMBAR, "tam": 22}),
        "5 execuções isoladas, sem tendência ao longo da coleta. Sem elas, a vazão muda ≤ 1,4 p.p."], tam=18, cor=CINZA)
    numero(s, 6)
    notas(s, "Rafael (1:00). Sem as execucoes 0045 e 0057 o p Holm da interacao sobe para 0,060. Passagem: O Vitor fala do que isso significa e do que limita.")

    # 7. Ameacas
    s = prs.slides.add_slide(VAZIO); titulo(s, "Ameaças à validade e limitações")
    itens = [("Conclusão", "n = 5, não 50: poder ~0, exceto para a memória", "Alto", REDIS),
             ("Interna", "Windows + WSL2, sem governador de CPU nem mini-piloto", "Médio", AMBAR),
             ("Construto", "Carga sintética de uma operação, base pequena, config. padrão", "Médio", AMBAR),
             ("Externa", "Uma máquina, instância única, versões já superadas (8.12 e 9.2)", "Alto", REDIS)]
    for i, (nome, desc, risco, cor) in enumerate(itens):
        x, y = 0.6 + (i % 2) * 6.2, 1.7 + (i // 2) * 2.55
        cartao(s, x, y, 5.9, 2.3)
        texto(s, x + 0.2, y + 0.15, 3.6, 0.6, nome, tam=24, cor=NAVY, negrito=True)
        texto(s, x + 3.9, y + 0.15, 1.8, 0.6, "Risco " + risco.lower(), tam=18, cor=cor, negrito=True, alinh=PP_ALIGN.RIGHT)
        texto(s, x + 0.2, y + 0.85, 5.5, 1.4, desc, tam=18, cor=CINZA)
    numero(s, 7)
    notas(s, "Vitor (1:30). Fonte: docs/09, secoes 4 e 6, e docs/07. Risco alto para validade externa e para a conclusao, exceto na memoria.")

    # 8. Conclusao
    s = prs.slides.add_slide(VAZIO); fundo(s, NAVY)
    texto(s, 0.6, 0.4, 12.1, 1.0, "O que fazer com isso", tam=36, cor=BRANCO, negrito=True, ancora=MSO_ANCHOR.MIDDLE, nome="Titulo")
    linhas = [("Memória", "~20% menor no Valkey. Confirmado.", RGBColor(0x7D, 0xD3, 0xA8)),
              ("Leitura", "Sem diferença detectável. Migrar não mostrou custo.", RGBColor(0xCA, 0xDC, 0xFC)),
              ("Escrita", "Indício de −14%, não confirmado. Meça a sua carga antes de migrar (~17% mais capacidade se for real).", RGBColor(0xF5, 0xC2, 0x6B))]
    for i, (a, b, cor) in enumerate(linhas):
        y = 1.7 + i * 1.45
        texto(s, 0.6, y, 2.6, 1.2, a, tam=28, cor=cor, negrito=True, ancora=MSO_ANCHOR.MIDDLE)
        texto(s, 3.3, y, 9.4, 1.2, b, tam=22, cor=BRANCO, ancora=MSO_ANCHOR.MIDDLE)
    texto(s, 0.6, 6.1, 12.1, 0.9, "Próximo passo: repetir em Linux nativo, com n = 50 e as versões novas. Os scripts já fazem isso.", tam=18, cor=RGBColor(0xCA, 0xDC, 0xFC))
    notas(s, "Vitor (1:00). Trocar Redis 8.10.3 por Valkey 9.1.3, config. padrao: reduziu a memoria base, nao mudou a leitura de forma detectavel e deixou indicio de perda de ~14% na escrita.")

    # 9. Perguntas
    s = prs.slides.add_slide(VAZIO); fundo(s, NAVY)
    texto(s, 0.8, 2.3, 11.7, 1.4, "Perguntas?", tam=54, cor=BRANCO, negrito=True, nome="Titulo")
    texto(s, 0.8, 4.0, 11.7, 1.8, ["Dados, scripts e documento:", "github.com/Paulooassis/Laboratorio-05-medicao"], tam=24, cor=RGBColor(0xCA, 0xDC, 0xFC))
    notas(s, "Todos (1:00 de folga). Perguntas provaveis e respostas: docs/10-roteiro-apresentacao.md.")

    saida.parent.mkdir(parents=True, exist_ok=True)
    prs.save(saida)
    print("Slides gerados:", saida)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--saida", type=Path, default=RAIZ / "docs" / "apresentacao" / "slides.pptx")
    construir(ap.parse_args().saida)
