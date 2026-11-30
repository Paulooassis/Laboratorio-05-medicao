# 6. Coleta completa, validação e análise (Lab05S02)

Este documento cobre as tarefas 12 (coleta completa), 13 (validação), 14a (descritiva e gráficos) e 14c (interação com o *pipeline*). Os testes de hipótese de H-1 a H-5 (14b) e as ameaças à validade (15) estão em outras tarefas.

> **Situação em 29/11/2026:** a coleta completa foi executada (seção 6.6), com **n = 5 por tratamento** e numa máquina diferente da do piloto. Os desvios do protocolo estão na seção 6.6.1. A validação e a descritiva (seções 6.6.2 e 6.6.3) já foram rodadas. Os testes de hipótese (14b) e a interação (14c) ainda não.

## 6.1 Tarefa 12: procedimento da coleta completa

A coleta segue o protocolo do [docs/05](05-revisao-piloto-tamanho-amostra.md): mini-piloto como portão, n = 50 por tratamento, 12 tratamentos (8 de carga saturada + 4 de carga fixa a 50.000 ops/s), ordem em blocos completos aleatorizados.

### Antes de começar (máquina do estudo)

```bash
sudo cpupower frequency-set -g performance   # o coletor recusa outro governador
powerprofilesctl set performance
# notebook na tomada, navegador e outros apps fechados, sem usar a máquina até o fim
```

O coletor confere a tomada e o governador antes de começar e para se algo estiver fora do protocolo. O resultado da checagem fica em `data/raw/<coleta>/metadados.json` (`verificacao_ambiente`).

### Passo 1: mini-piloto, o portão (~26 min)

```bash
python3 scripts/coleta_experimento.py --coleta minipiloto --repeticoes 3
python3 scripts/validacao_dados.py   --coleta minipiloto
python3 scripts/diagnostico_ordem.py --coleta minipiloto   # results/minipiloto/ordem.md -> "Critério de aceite"
python3 scripts/simulacao_poder.py   --coleta minipiloto   # results/minipiloto/poder.md -> "Decisão"
```

Só siga para o passo 2 se **os dois** saírem **APROVADO**. Se algum sair REPROVADO, ache a fonte do ruído (processo em segundo plano, temperatura, governador), corrija e repita o mini-piloto. **Não** aumente o n para compensar (docs/05, seção 5.3).

### Passo 2: coleta completa (~5 h 35 min, 612 execuções)

```bash
python3 scripts/coleta_experimento.py --coleta completa --repeticoes 50
```

Uma falha numa execução não para a coleta: ela vai para o log e para o CSV com `status=erro`, e a execução é repetida (até 3 tentativas). Se a coleta for interrompida (Ctrl+C, queda de energia), os contêineres são removidos e o CSV mantém as linhas já gravadas. Nesse caso, apague `data/processed/completa_execucoes.csv` e `data/raw/completa/` e recomece. O coletor não retoma uma coleta pela metade, porque isso quebraria os blocos aleatorizados.

### Passo 3: validação, análise e diagnóstico (alguns minutos)

```bash
python3 scripts/validacao_dados.py   --coleta completa
python3 scripts/diagnostico_ordem.py --coleta completa   # critério de aceite da deriva
python3 scripts/analise.py           --coleta completa   # descritiva, gráficos e testes H-1 a H-5
python3 scripts/interacao.py         --coleta completa   # H-6
python3 scripts/simulacao_poder.py   --coleta completa   # poder alcançado com o CV real
```

### O que é versionado

| Arquivo | Conteúdo |
|---|---|
| `data/raw/completa/` | JSON bruto do memtier e `_meta.json` de cada execução, `metadados.json` (semente, plano, ambiente, *digests*) e `coleta.log` |
| `data/processed/completa_execucoes.csv` | Uma linha por execução, inclusive as inválidas e as de aquecimento |
| `data/processed/completa_validado.csv` | Mesmas linhas, mais `valido`, `motivo_descarte` e `outliers` |
| `results/completa/` | Tabelas e gráficos das seções 6.2 a 6.5 |

Os dados do mini-piloto também são versionados (`minipiloto`), mas não entram na análise final.

## 6.2 Tarefa 13: validação

`validacao_dados.py` aplica as regras V1 a V10 ([scripts/README.md](../scripts/README.md#validacao_dadospy-validação-dos-dados)). O que mudou nesta tarefa:

- **Registros inválidos documentados um a um.** O `validacao.md` passou a ter a seção "Execuções descartadas por problema", com o `run_id` e o motivo de cada execução descartada (aquecimento à parte). O mesmo vai para o `validacao.json` (`descartados_detalhe`). Antes só havia a contagem por motivo.
- **Outliers:** continuam só sinalizados, sem remoção automática. Ficam na coluna `outliers` do CSV validado e numa tabela do `validacao.md`. Desde a coleta completa, cada um também vai para `results/<coleta>/outliers.csv`, com o valor, a mediana do tratamento e as cercas de Tukey, para a discussão das ameaças à validade.
- **Execuções repetidas:** quando uma execução é inválida, o coletor a repete. A tentativa inválida fica no CSV, descartada pela V1, e a válida entra com o mesmo tratamento e a mesma repetição.

## 6.3 Tarefa 14a: estatística descritiva e gráficos

`analise.py` gera, por tratamento (software × comando × *pipeline* × carga) e métrica: n, média, mediana, desvio-padrão, CV, mínimo, máximo, Q1, Q3, IQR e IC 95% da mediana por *bootstrap* (`descritiva.md` / `.csv`).

Gráficos em `results/<coleta>/`:

| Gráfico | O que mostra |
|---|---|
| `boxplot_<métrica>.png` | Distribuição de M1–M5 por software em cada condição, com os pontos de cada execução |
| `ecdf_lat_p50_ms.png`, `ecdf_lat_p99_ms.png` | **Novo nesta tarefa.** ECDF das latências por execução, uma curva por software, em cada condição. Previsto no plano de análise (docs/03, seção 3.5) e ainda não gerado. Mostra se um software é mais lento em toda a distribuição ou só em algumas execuções |
| `interacao_vazao.png` | Vazão mediana por *pipeline*, uma linha por software (visual de H-6) |

## 6.4 Tarefa 14c: interação software × *pipeline* (H-6)

**Pergunta (Q4):** a diferença entre Valkey e Redis muda quando os comandos são enviados em *pipeline*?

**H-6** (docs/03): a diferença Valkey − Redis na vazão (M1) **não depende** do *pipeline* (H0) × depende (H1). M2 e M3 passam pela mesma análise, mas como análise exploratória, porque Q4 pede M1–M3 estratificadas e só M1 tem hipótese formal.

Novo script: `scripts/interacao.py`. Só usa as execuções de carga saturada: na carga fixa o *pipeline* é sempre 1, então não há o que cruzar.

| Passo | Como |
|---|---|
| Teste | ANOVA fatorial 2×2 (software × *pipeline*) tipo III, por comando. Se os resíduos não forem normais (Shapiro-Wilk, α = 0,05), usa a **ART ANOVA** (*Aligned Rank Transform*, Wobbrock et al., 2011), como no plano |
| Tamanho do efeito | η² parcial do termo de interação (0,01 pequeno, 0,06 médio, 0,14 grande) |
| Relevância prática | Diferença % das medianas (Valkey − Redis) em cada *pipeline*, com IC 95% por *bootstrap*, e a **diferença das diferenças** (p=16 − p=1, em pontos percentuais), com IC 95% |
| Comparações múltiplas | Holm dentro de cada métrica (2 testes: GET e SET). A família de H-6 é separada da família de 18 testes de H-1 a H-5 |
| Conclusão | Combina o teste com o IC. Uma interação só é dita **irrelevante na prática** se o IC da diferença das diferenças ficar **inteiro** dentro de ±5 p.p., o limiar de relevância do plano. Se não rejeitar H0 e o IC passar de ±5 p.p., o resultado é **inconclusivo**, e não "sem interação" |

Saídas: `interacao.md` / `.csv` e `interacao_<métrica>.png` (diferença Valkey − Redis por *pipeline*, com IC 95% e a faixa de ±5%).

**Por que a diferença das diferenças, e não só o p-valor.** Com n = 50 por célula, uma interação de 1 a 2 p.p. pode sair significativa sem importar para quem opera o serviço. Na direção contrária, um p alto com IC largo não prova que a interação não existe. O IC em pontos percentuais responde direto à pergunta de quem usa o software: "o ganho (ou a perda) de trocar para o Valkey muda se eu usar *pipeline*?".

**Teste de funcionamento sobre o piloto (n = 5 por célula, não é resultado do estudo).** Nenhuma interação em M1 (GET: p Holm = 0,31; SET: p Holm = 0,13), mas todos os ICs da diferença das diferenças passam de ±5 p.p. (por exemplo, GET: −3,2 p.p. [−22,2; 26,4]). Com n = 5, o resultado é inconclusivo, como esperado. Os arquivos de `results/piloto/` não foram regerados (docs/05: eles ficam na versão da S01).

**Testes automatizados** (`tests/test_interacao.py`): a ANOVA isola cada efeito e bate com a fórmula clássica no desenho balanceado; a ART detecta interação em dados assimétricos e não inventa interação num modelo aditivo; e há testes para o Holm, para a regra de conclusão e para a exclusão da carga fixa.

## 6.5 Ligação com as outras tarefas

| Tarefa | O que ela usa daqui |
|---|---|
| 14b Testes de hipótese (H-1 a H-5) | `analise.py` → `testes.md` (já existente) e os dados validados da seção 6.2 |
| 15 Ameaças à validade ([docs/07](07-ameacas-validade.md)) | Critério de deriva (`ordem.md`), *outliers* sinalizados, H-6 inconclusiva se o IC passar de ±5 p.p., e a limitação da ART com valores extremos (o alinhamento usa médias) |
| 16 Impacto | Diferenças % com IC (descritiva, testes e interação) |

## 6.6 Resultados da coleta completa

*A preencher depois da coleta (seção 6.1, passos 1 a 3):*

- [ ] Mini-piloto: critério de deriva e decisão de poder (APROVADO/REPROVADO)
- [x] Coleta completa: data, duração, execuções válidas e descartadas por motivo (`results/completa/validacao.md`)
- [ ] Critério de aceite da deriva (`results/completa/ordem.md`)
- [x] Descritiva por tratamento e gráficos principais (`descritiva.md`, `boxplot_*.png`, `ecdf_*.png`)
- [ ] H-6: decisão por comando e diferença das diferenças com IC (`interacao.md`, `interacao_ops_s.png`)

### 6.6.1 Coleta completa executada (29/11/2026)

```bash
python scripts/coleta_experimento.py --coleta completa --repeticoes 5 --taxa-fixa 10000
python scripts/validacao_dados.py   --coleta completa
```

| Item | Valor |
|---|---|
| Data e duração | 29/11/2026, 20h03 às 20h46 (43 min) |
| Execuções | 72 (12 de aquecimento + 12 tratamentos × 5), 72 com `status=ok`, nenhuma repetida |
| Ordem | Blocos completos aleatorizados, semente `20261119`. Plano sorteado em `data/raw/completa/metadados.json` (`plano`) |
| Validação | 60 válidas (5 por tratamento), 12 descartadas por desenho (aquecimento, V2), 0 descartadas por problema, 17 *outliers* sinalizados e não removidos |
| Máquina | Notebook i5-1135G7 (4 núcleos / 8 threads), 7,7 GiB de RAM, Windows 11 (10.0.26200) na tomada, plano de energia "Samsung Mode" |
| Docker | Docker Desktop 28.1.1, VM WSL2 (kernel 6.6.87.1) com 8 CPUs e 3,7 GiB. Servidor nas CPUs 0,4 e memtier nas 1-3,5-7, como no protocolo |
| Imagens | Mesmas *tags* do protocolo. *Digests* em `metadados.json` (o de `redis:8.10.3` difere do registrado no piloto) |

Os metadados (ambiente, checagem da tomada, parâmetros, plano e *commit*) ficam em `data/raw/completa/metadados.json`. O log de cada execução fica em `data/raw/completa/coleta.log`.

**Desvios do protocolo (docs/05), a tratar nas ameaças à validade (tarefa 15):**

1. **n = 5 por tratamento, e não 50.** O n foi reduzido por causa do tempo de máquina disponível. Com isso, o poder estatístico fica abaixo do planejado na simulação da S02.
2. **Mini-piloto não executado.** Os portões de deriva e de poder (passo 1) não foram aplicados antes da coleta.
3. **Outra máquina e outro sistema operacional.** A coleta rodou em Windows 11 com o Docker numa VM WSL2, e não no Linux nativo do piloto. A CPU é o mesmo modelo, mas há menos RAM. Não existe governador de CPU no Windows: o coletor conferiu a tomada (`Win32_Battery`) e registrou o plano de energia ativo. Os resultados não devem ser comparados diretamente com os do piloto.
4. **Carga fixa a 10.000 ops/s, e não 50.000.** Num teste curto nesta máquina, a vazão saturada com *pipeline* 1 ficou entre ~24 e ~43 mil ops/s, de modo que 50 mil ops/s também saturaria. Na coleta completa, essa vazão ficou entre ~56 e ~72 mil ops/s. Com 50 mil o servidor não saturaria, mas ficaria a 70–90% da saturação, longe dos ~43% do piloto (docs/07, K2). Com 10 mil ops/s, a CPU ficou em ~22–26%, abaixo do teto, como a condição pede.

### 6.6.2 Validação da coleta completa

```bash
python scripts/validacao_dados.py --coleta completa
```

| Item | Resultado |
|---|---|
| Dados processados | `data/processed/completa_execucoes.csv` (72 linhas, como o coletor gravou) e `data/processed/completa_validado.csv` (as mesmas 72 linhas, mais `valido`, `motivo_descarte` e `outliers`) |
| Válidas | 60, 5 em cada um dos 12 tratamentos. Nenhum tratamento ficou incompleto |
| Inválidas | 12, todas de aquecimento (V2, descartadas por desenho). Nenhuma execução foi descartada por problema (V1, V3–V10) e nenhuma foi repetida pelo coletor. A lista com o motivo de cada uma está em `results/completa/validacao.md` e `validacao.json` |
| *Outliers* | 30 sinalizações (execução × métrica) em 17 execuções, **nenhuma removida**. Detalhe em `results/completa/outliers.csv` |

**Leitura dos *outliers*.** Com n = 5 por tratamento, o IQR é estreito e as cercas de Tukey sinalizam desvios pequenos. Por exemplo, a CPU de `0023-redis-get-p1-t1` (100,80%) fica fora das cercas [100,65; 100,72]. Só três execuções se afastam de forma relevante na prática:

| Execução | O que aconteceu |
|---|---|
| `0045-redis-set-p16-t1` | Vazão 22% acima da mediana do tratamento (695 mil × 568 mil ops/s), com latências menores |
| `0057-redis-set-p16-t1` | Vazão 11% abaixo da mediana (505 mil ops/s), com p99 21% maior |
| `0052-valkey-set-p1-fixa-t1` | Na carga fixa, p99 de 28,3 ms contra a mediana de 16,1 ms, e vazão 2,3% abaixo da taxa (ainda dentro da tolerância de ±5% da V10) |

As três ficam na análise. Por isso os testes não paramétricos (Mann-Whitney) e a mediana são as referências do plano, e o efeito desses valores é discutido nas ameaças à validade de conclusão (tarefa 15).

### 6.6.3 Estatística descritiva e gráficos da coleta completa (tarefa 14a)

```bash
python scripts/analise.py --coleta completa
```

A tabela completa, com n, média, mediana, DP, CV, mínimo, máximo, IQR e IC 95% da mediana de cada tratamento e métrica, está em `results/completa/descritiva.md` (e `.csv`). Os gráficos que vão para o documento ficam na mesma pasta:

| Gráfico | Arquivo |
|---|---|
| Distribuição de M1–M5 por software em cada condição (boxplot com os pontos) | `boxplot_ops_s.png`, `boxplot_lat_p50_ms.png`, `boxplot_lat_p99_ms.png`, `boxplot_mem_rss_mib.png`, `boxplot_cpu_medio_pct.png` |
| ECDF das latências p50 e p99 por condição | `ecdf_lat_p50_ms.png`, `ecdf_lat_p99_ms.png` |
| Vazão mediana por *pipeline* (visual de H-6) | `interacao_vazao.png` |

O `analise.py` também gera `testes.md` / `testes.csv`. Esses arquivos não entram nesta tarefa e ficam para a 14b.

**Medianas por condição** (n = 5 por grupo; diferença = Valkey − Redis, em % da mediana do Redis):

| Métrica | Condição | Redis | Valkey | Dif. | CV Redis / Valkey |
|---|---|---|---|---|---|
| M1 Vazão (ops/s) | GET · p1 | 66.500 | 67.390 | +1,3% | 6,7% / 8,9% |
| | GET · p16 | 508.927 | 493.498 | −3,0% | 6,1% / 4,1% |
| | SET · p1 | 67.051 | 57.445 | −14,3% | 6,5% / 11,1% |
| | SET · p16 | 568.380 | 486.651 | −14,4% | 12,0% / 5,5% |
| M2 Latência p50 (ms) | GET · p1 | 2,64 | 2,64 | 0,0% | 5,2% / 5,4% |
| | GET · p16 | 5,63 | 5,82 | +3,4% | 7,2% / 3,1% |
| | SET · p1 | 2,70 | 3,01 | +11,2% | 6,6% / 7,8% |
| | SET · p16 | 4,93 | 5,63 | +14,3% | 7,2% / 4,8% |
| M3 Latência p99 (ms) | GET · p1 | 8,16 | 9,60 | +17,6% | 29,4% / 30,2% |
| | GET · p16 | 20,10 | 20,35 | +1,3% | 5,1% / 5,2% |
| | SET · p1 | 8,70 | 13,38 | +53,7% | 25,3% / 24,7% |
| | SET · p16 | 18,56 | 21,12 | +13,8% | 11,7% / 4,7% |
| M4 Memória RSS (MiB) | as 6 condições | 60,3–61,3 | 48,2–49,0 | −20% | ≤ 0,6% |
| M5 CPU (%) | carga saturada | 99,5–100,7 | 99,3–100,8 | < 1% | ≤ 0,4% |
| | GET · 10 mil ops/s | 21,28 | 22,44 | +5,4% | 3,7% / 10,9% |
| | SET · 10 mil ops/s | 25,18 | 22,77 | −9,5% | 13,2% / 14,6% |

**O que a descritiva mostra (sem inferência, que fica para a 14b):**

- **Vazão:** no GET os dois ficam próximos (diferenças de −3% a +1%, dentro do CV). No SET o Valkey fica cerca de 14% abaixo do Redis, com e sem *pipeline*.
- **Latência:** acompanha a vazão. No SET o Valkey tem p50 11–14% maior. A p99 com *pipeline* 1 varia muito entre execuções (CV de 25–30%), e as diferenças nela devem ser lidas com cuidado.
- **Memória:** é a diferença mais estável. O Valkey usa cerca de 20% menos RSS (~48 MiB × ~60 MiB) em todas as condições, com CV abaixo de 1%.
- **CPU:** na carga saturada fica no teto (~100% de um núcleo) nos dois, como previsto (docs/05, D2). Na carga fixa as diferenças (+5,4% no GET e −9,5% no SET) são da ordem do CV (11–15%).
- **Carga fixa:** a vazão ficou a menos de 0,5% da taxa de 10 mil ops/s (mediana). A p99 nessa condição (~15–17 ms) é maior que na saturada com *pipeline* 1 (~8–13 ms). Isso é discutido nas ameaças à validade de construto (tarefa 15).
