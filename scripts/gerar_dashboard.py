"""Gera os dados do dashboard da apresentacao (docs/apresentacao/dashboard/dados.js).

Uso: python scripts/gerar_dashboard.py [--coleta completa]

Le results/<coleta>/testes.csv, results/<coleta>/interacao.csv, as execucoes
validas de data/processed/ e as evidencias de adocao mais recentes de data/impacto/.
O HTML, o CSS e o JS do dashboard ficam ao lado de dados.js e nao tem dependencias:
abra docs/apresentacao/dashboard/index.html no navegador.
"""
from __future__ import annotations

import argparse
import json
from datetime import datetime
from pathlib import Path

import pandas as pd

RAIZ = Path(__file__).resolve().parent.parent
METRICAS = ["M1", "M2", "M3", "M4", "M5"]


def nan_none(v):
    return None if pd.isna(v) else v


def construir(coleta: str) -> dict:
    testes = pd.read_csv(RAIZ / "results" / coleta / "testes.csv")
    inter = pd.read_csv(RAIZ / "results" / coleta / "interacao.csv")
    runs = pd.read_csv(RAIZ / "data" / "processed" / f"{coleta}_validado.csv")
    runs = runs[(runs["valido"] == True) & (runs["aquecimento"] == False)]  # noqa: E712
    col = {"M1": "ops_s", "M2": "lat_p50_ms", "M3": "lat_p99_ms", "M4": "mem_rss_mib", "M5": "cpu_medio_pct"}

    condicoes = []
    for (cmd, pl, taxa), g in runs.groupby(["comando", "pipeline", "taxa"]):
        item = {"id": f"{cmd}-p{pl}-t{taxa}", "comando": cmd, "pipeline": int(pl), "taxa": int(taxa), "pontos": {}}
        for m, c in col.items():
            item["pontos"][m] = {s: [float(x) for x in gs[c]] for s, gs in g.groupby("software")}
        condicoes.append(item)

    tabela = []
    for _, r in testes.iterrows():
        tabela.append({
            "metrica": r["metrica"], "nome": r["nome"], "comando": r["comando"], "pipeline": int(r["pipeline"]),
            "taxa": int(r["taxa"]), "redis": r["mediana_redis"], "valkey": r["mediana_valkey"],
            "dif": r["dif_mediana_pct"], "ic_inf": r["ic95_dif_inf"], "ic_sup": r["ic95_dif_sup"],
            "p_holm": r["p_holm"], "sig": bool(r["significativo_holm"]), "efeito": r["efeito"], "magnitude": r["magnitude"], "teste": r["teste"],
        })

    inter = inter[inter["metrica"] == "M1"]
    interacao = [{
        "comando": r["comando"], "dif1": r["dif_pct_baixo"], "dif16": r["dif_pct_alto"],
        "ddd": r["dif_das_dif_pp"], "ic_inf": r["dif_das_dif_ic_inf"], "ic_sup": r["dif_das_dif_ic_sup"],
        "metodo": r["metodo"], "p_holm": r["p_holm"],
    } for _, r in inter.iterrows()]

    arq = sorted((RAIZ / "data" / "impacto").glob("impacto_*.csv"))[-1]
    imp = pd.read_csv(arq)
    pulls = {r["software"]: int(r["valor"]) for _, r in imp[imp["metrica"] == "pulls_total"].iterrows()}
    def valor(sw, prefixo):
        r = imp[(imp["software"] == sw) & (imp["metrica"].str.startswith(prefixo))]
        return int(r["valor"].astype(float).sum())

    adocao = [
        {"nome": "Downloads da imagem (Docker Hub)", "fonte": "Docker Hub", **{sw: valor(sw, "pulls_total") for sw in ("Redis", "Valkey")}},
        {"nome": "Downloads do cliente Python por mês", "fonte": "PyPI Stats", **{sw: valor(sw, "downloads_cliente_python") for sw in ("Redis", "Valkey")}},
        {"nome": "Downloads de clientes Node.js por mês", "fonte": "npm (redis + ioredis × iovalkey + valkey-glide)", **{sw: valor(sw, "downloads_npm") for sw in ("Redis", "Valkey")}},
        {"nome": "Instalações Homebrew em 30 dias", "fonte": "Homebrew", **{sw: valor(sw, "instalacoes_homebrew_30d") for sw in ("Redis", "Valkey")}},
        {"nome": "Estrelas no GitHub", "fonte": "GitHub API", **{sw: valor(sw, "estrelas_github") for sw in ("Redis", "Valkey")}},
    ]
    return {
        "adocao": adocao,
        "coleta": coleta, "gerado_em": datetime.now().isoformat(timespec="minutes"), "coletado_em": str(runs["inicio"].min())[:10],
        "execucoes_validas": int(len(runs)), "n_por_tratamento": int(runs.groupby(["software", "comando", "pipeline", "taxa"]).size().min()),
        "condicoes": condicoes, "testes": tabela, "interacao": interacao,
        "impacto": {"pulls": pulls, "data": arq.stem.replace("impacto_", "")},
    }


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--coleta", default="completa")
    a = ap.parse_args()
    d = construir(a.coleta)
    saida = RAIZ / "docs" / "apresentacao" / "dashboard" / "dados.js"
    saida.write_text("window.DADOS = " + json.dumps(d, ensure_ascii=False, default=nan_none) + ";\n", encoding="utf-8")
    print(f"{saida.relative_to(RAIZ)}: {d['execucoes_validas']} execucoes, {len(d['testes'])} testes")
