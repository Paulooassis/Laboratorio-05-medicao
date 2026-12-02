# Redis × Valkey em operação: trocar o servidor de cache muda o desempenho?

**Documento final (tarefas 18, 20b e 21), versão de 02/12/2026**

Laboratório de Experimentação de Software · Engenharia de Software · PUC Minas · Prof. Danilo Maia

> Consolida os resultados ([docs/06](06-coleta-completa-analise.md)), as ameaças à validade ([docs/07](07-ameacas-validade.md)), o impacto ([docs/08](08-impacto.md)) e as categorias de pesquisa ([docs/02, 2.4.1](02-pergunta-gqm-caminho-categorias.md#241-revisão-das-7-categorias-conforme-o-estudo-executado-v2-29112026)). Os números vêm dos arquivos de `results/completa/` e `data/`.

## Resumo

O Valkey é o *fork* do Redis mantido pela Linux Foundation desde 2024. Os dois falam o mesmo protocolo, e trocar um pelo outro é, na prática, trocar a imagem do contêiner. Este estudo mediu, num experimento controlado, se essa troca muda a vazão, a latência e o consumo de recursos de um servidor de cache.

**Método.** Redis 8.10.3 e Valkey 9.1.3, nas imagens oficiais e com a configuração padrão, sob carga do `memtier_benchmark`. Desenho fatorial com 12 tratamentos: software × comando (`GET`/`SET`) × *pipeline* (1/16) em carga saturada, mais uma condição de carga fixa. Ordem em blocos aleatorizados e n = 5 execuções por tratamento, totalizando 60 execuções válidas.

**Resultados.**

- **Memória:** o Valkey usou **~20% menos memória residente** em todas as condições, a única diferença confirmada pelos testes (p Holm < 0,0001).
- **Leitura (`GET`):** não houve diferença detectável de vazão nem de latência.
- **Escrita (`SET`):** o Valkey teve ~14% menos vazão e 11–14% mais latência p50, mas a diferença não passou na correção de Holm.
- **Pipeline:** não houve evidência sólida de que o efeito dependa do *pipeline*.

**Conclusão.** Com n = 5 e o ambiente parcialmente controlado (Windows + WSL2), só a vantagem de memória é afirmada. As diferenças de escrita são um sinal a confirmar com a coleta planejada (n = 50, Linux nativo).

## 1. Introdução

O Redis é o banco chave-valor mais usado do mundo: 1º entre os *key-value stores* no DB-Engines e 11,8 bilhões de *pulls* da imagem oficial em 29/11/2026. Em 2024, a mudança de licença do Redis levou à criação do Valkey, a partir do Redis 7.2.4. O Valkey tem licença BSD e é oferecido como serviço gerenciado por provedores de nuvem. Ele ainda tem só 3,6% dos *pulls* acumulados, mas ficou com 21% dos *pulls* novos entre 17/11 e 29/11/2026 (docs/08, 8.1). Quem opera Redis hoje tem, portanto, uma decisão real a tomar: manter ou migrar.

**Pergunta de pesquisa (PP).** Para quem usa um servidor chave-valor como cache, trocar o Redis pelo Valkey (versões estáveis atuais, configuração padrão, mesma máquina e mesma carga) muda a vazão, a latência e o consumo de recursos do serviço?

| Subpergunta | Métrica | Hipótese |
|---|---|---|
| PP1: há diferença de vazão em `GET` e `SET`? | M1 Vazão (ops/s) | H-1 |
| PP2: há diferença de latência típica e de cauda? | M2 p50 e M3 p99 (ms) | H-2 e H-3 |
| PP3: há diferença no uso de memória e de CPU? | M4 RSS (MiB) e M5 CPU (% de 1 núcleo) | H-4 e H-5 |
| PP4: a diferença se mantém com e sem *pipeline*? | M1 (M2 e M3 exploratórias) | H-6 (interação) |

Todas as hipóteses são bilaterais (H0: sem diferença). O nível de significância é α = 0,05, com Holm-Bonferroni (docs/03, 3.3).

## 2. Método

### 2.1 Classificação da pesquisa

O estudo é aplicado, quantitativo, experimental (com apoio documental), transversal e de laboratório. Pelo desenho, os objetivos são explicativos. Pelo que foi executado, o controle foi parcial, e o nível de evidência é alto só para a memória (docs/02, 2.4.1).

### 2.2 Objeto e ambiente

O objeto são os servidores em execução, e não repositórios de código. Os dois rodaram nas imagens oficiais (`redis:8.10.3` e `valkey/valkey:9.1.3`), com os *digests* registrados.

O ambiente foi um notebook com i5-1135G7 (4 núcleos/8 threads) e 7,7 GiB de RAM, em Windows 11 com Docker Desktop 28.1.1 (VM WSL2 com 8 CPUs). A máquina estava na tomada. O servidor ficou nas CPUs 0,4 e o gerador de carga nas CPUs 1-3,5-7 (`data/raw/completa/metadados.json`).

### 2.3 Desenho e procedimento

| Elemento | Definição |
|---|---|
| Fatores | Software (Redis, Valkey) × comando (`GET`, `SET`) × *pipeline* (1, 16), em carga saturada, mais software × comando em **carga fixa** de 10 mil ops/s (*pipeline* 1), em que a CPU não fica no teto |
| Tratamentos | 12 (8 saturados + 4 de carga fixa) |
| Unidade experimental | Uma execução: contêiner novo → 100 mil chaves de 256 bytes → 30 s de carga (4 *threads* × 50 conexões) → métricas → contêiner removido |
| Ordem | Blocos completos aleatorizados (cada bloco tem um tratamento de cada), semente `20261119` |
| Repetições | **n = 5 por tratamento**, mais 1 aquecimento descartado: 72 execuções em 43 min (29/11/2026) |
| Métricas | M1 vazão, M2 latência p50, M3 latência p99 (`memtier_benchmark`), M4 RSS (`INFO memory`), M5 CPU média (`docker stats`, ~1 amostra/s) |

**Desvios do protocolo planejado** (docs/06, 6.6.1):

- n = 5 em vez de 50;
- sem o mini-piloto;
- outra máquina e outro sistema (Windows/WSL2 em vez de Linux);
- carga fixa de 10 mil ops/s em vez de 50 mil.

### 2.4 Análise

| Etapa | Como |
|---|---|
| Validação | Regras V1–V10. *Outliers* (cercas de Tukey por tratamento) sinalizados, **não removidos** |
| Descritiva | Média, mediana, DP, CV, IQR e IC 95% da mediana por *bootstrap* |
| Testes (H-1 a H-5) | Shapiro-Wilk → t de Welch ou Mann-Whitney U. Holm sobre 18 testes. Tamanho do efeito (g de Hedges ou δ de Cliff). Diferença % das medianas com IC 95% por *bootstrap* |
| Interação (H-6) | ANOVA 2×2 tipo III ou ART ANOVA (Wobbrock et al., 2011), por comando. Diferença das diferenças em p.p., com IC 95%. Holm sobre 2 testes |
| Relevância prática | Diferença < 5% na mediana é irrelevante |
| Diagnósticos | Deriva ao longo da coleta (`ordem.md`), poder e erro tipo I por simulação (`poder.md`) |

Tudo é reproduzível com os scripts de `scripts/` (docs/06, 6.1).

## 3. Resultados

### 3.1 Validação

São 72 registros: 60 válidos (5 por tratamento) e 12 aquecimentos descartados por desenho. Nenhuma execução foi descartada por problema. Há 30 sinalizações de *outlier* em 17 execuções, mantidas na análise. Só três delas desviam de forma relevante: `0045` e `0057` (Redis, `SET`, *pipeline* 16, vazão +22% e −11%) e `0052` (Valkey, `SET`, carga fixa, p99 de 28,3 ms) (docs/06, 6.6.2).

### 3.2 Estatística descritiva e testes de hipótese

Diferença = (mediana Valkey − mediana Redis) / mediana Redis, com IC 95% por *bootstrap*.

| Métrica | Condição | Redis | Valkey | Dif. (%) [IC 95%] | p Holm | Efeito |
|---|---|---|---|---|---|---|
| M1 Vazão (ops/s) | GET · p1 | 66.500 | 67.390 | +1,3 [−14,7; 13,9] | 1,00 | g = −0,21 |
| | GET · p16 | 508.927 | 493.498 | −3,0 [−5,6; 10,1] | 1,00 | g = 0,22 |
| | SET · p1 | 67.051 | 57.445 | −14,3 [−17,7; 6,4] | 1,00 | g = −0,72 |
| | SET · p16 | 568.380 | 486.651 | −14,4 [−30,0; −3,5] | 0,90 | g = −1,30 |
| M2 Latência p50 (ms) | GET · p1 | 2,64 | 2,64 | 0,0 [−8,2; 11,2] | 1,00 | g = 0,16 |
| | GET · p16 | 5,63 | 5,82 | +3,4 [−9,9; 6,3] | 1,00 | g = −0,18 |
| | SET · p1 | 2,70 | 3,01 | +11,2 [−5,8; 22,1] | 1,00 | g = 0,77 |
| | SET · p16 | 4,93 | 5,63 | +14,3 [3,9; 31,4] | 0,22 | g = 1,78 |
| M3 Latência p99 (ms) | GET · p1 | 8,16 | 9,60 | +17,6 [−36,6; 89,0] | 1,00 | g = 0,17 |
| | GET · p16 | 20,09 | 20,35 | +1,3 [−7,7; 7,1] | 1,00 | g = −0,18 |
| | SET · p1 | 8,70 | 13,38 | +53,7 [−14,8; 111,1] | 1,00 | g = 1,04 |
| | SET · p16 | 18,56 | 21,12 | +13,8 [−5,7; 29,9] | 1,00 | g = 0,97 |
| **M4 Memória RSS (MiB)** | GET · p1 | 60,59 | 48,19 | **−20,5 [−20,7; −20,2]** | **< 0,0001** | g = −94,1 |
| | GET · p16 | 61,27 | 49,00 | **−20,0 [−20,4; −19,6]** | **< 0,0001** | g = −61,8 |
| | SET · p1 | 60,43 | 48,17 | **−20,3 [−20,7; −20,1]** | **< 0,0001** | g = −89,5 |
| | SET · p16 | 60,56 | 48,22 | **−20,4 [−20,6; −19,5]** | **< 0,0001** | g = −47,7 |
| M5 CPU (%) | GET · 10 mil ops/s | 21,29 | 22,44 | +5,4 [−6,1; 25,2] | 1,00 | g = 0,66 |
| | SET · 10 mil ops/s | 25,18 | 22,77 | −9,5 [−23,5; 17,8] | 1,00 | g = −0,26 |

Os 18 testes usaram o t de Welch: com n = 5, o Shapiro-Wilk não rejeitou a normalidade em nenhum grupo. Na carga saturada, a CPU ficou no teto (~100% de um núcleo) nos dois softwares, como previsto. Ela entra só como checagem.

Figuras no corpo do documento: vazão (Figura 1), memória (Figura 2) e interação software × *pipeline* na vazão (Figura 3, seção 3.3). As demais (`boxplot_lat_p50_ms.png`, `boxplot_lat_p99_ms.png`, `boxplot_cpu_medio_pct.png`, `ecdf_lat_p50_ms.png` e `ecdf_lat_p99_ms.png`) ficam em `results/completa/`.

![Figura 1: vazão por condição](../results/completa/boxplot_ops_s.png)

*Figura 1. Vazão (ops/s) por software e condição, uma execução por ponto (n = 5).*

![Figura 2: memória residente por condição](../results/completa/boxplot_mem_rss_mib.png)

*Figura 2. Memória residente (MiB). Os grupos não se sobrepõem em nenhuma condição.*

### 3.3 Interação software × *pipeline* (H-6)

| Comando | Dif. p1 (%) | Dif. p16 (%) | Dif. das dif. (p.p.) [IC 95%] | Método | p Holm | Decisão |
|---|---|---|---|---|---|---|
| GET | +1,3 | −3,0 | −4,4 [−16,6; 18,2] | ANOVA 2×2 | 0,66 | não rejeita H0; inconclusivo |
| SET | −14,3 | −14,4 | −0,1 [−27,9; 12,3] | ART ANOVA | 0,012 | rejeita H0, mas não sustentado pelas medianas |

A interação no `SET` depende das execuções `0045` e `0057`. Sem elas, o p Holm sobe para 0,060, e a diferença das diferenças continua em −0,1 p.p. (docs/06, 6.6.5).

![Figura 3: interação software × pipeline na vazão](../results/completa/interacao_ops_s.png)

*Figura 3. Interação software × *pipeline* na vazão: as retas do `SET` são paralelas nas medianas.*

### 3.4 Diagnósticos da coleta

- **Deriva:** o critério saiu REPROVADO. Cinco execuções isoladas (4 do Redis e 1 do Valkey) ficaram com vazão 10% ou mais abaixo da mediana do tratamento, mas sem tendência ao longo da coleta (|ρ| ≤ 0,14). Sem elas, as diferenças de M1 mudam no máximo 1,4 p.p. (`ordem.md`).
- **Poder:** com o CV observado (6–12% em M1), nem n = 50 daria poder ≥ 0,8 para 5% de diferença em 9 das combinações-alvo. Com n = 5, o poder é ~0 (`poder.md`).

## 4. Ameaças à validade

Resumo das ameaças do docs/07 (Wohlin et al., 2012), com as principais mitigações:

| Tipo | Principais ameaças | Mitigação | Risco residual |
|---|---|---|---|
| **Conclusão** | n = 5: nenhum Mann-Whitney passa no Holm e o poder é ~0 (C1). CV acima do planejado (C2). p99 muito ruidosa (C3). *Outliers* (C4). Shapiro sem poder, e todos os testes usaram Welch (C5) | IC 95% e tamanho do efeito junto com o p. Testes tratados como exploratórios. *Outliers* mantidos e análise de sensibilidade | **Alto**, exceto para a memória |
| **Interna** | Interferências pontuais (deriva REPROVADO, I1). Windows/WSL2 sem governador de CPU (I2). Sem mini-piloto (I3). Cliente e servidor na mesma máquina (I4) | Blocos aleatorizados, contêiner novo por execução, aquecimento descartado, CPUs separadas, checagem da tomada e metadados | **Médio** |
| **Construto** | CPU no teto na saturada (K1). Carga fixa baixa, de 10 mil ops/s (K2). Latência distorcida pelo limitador de taxa (K3). Carga de uma operação só (K4). Memória medida com base pequena (K5). Configuração padrão (K6) | Condição de carga fixa só para a CPU. Fatores de comando e *pipeline*. Mesma configuração para os dois | **Médio** |
| **Externa** | Uma máquina de usuário final (E1). Versões já superadas por 8.12.0 e 9.2.1 (E2). Instância única, sem *cluster* nem replicação (E3). Carga gerada por ferramenta (E4) | Ambiente e versões registrados para reprodução. Comparação relativa na mesma máquina | **Alto** |

## 5. Discussão e conclusões

**PP1 (vazão).** Na leitura, não há diferença detectável: +1,3% e −3,0%, com ICs que incluem o zero. Na escrita, o Valkey ficou ~14% abaixo do Redis nos dois *pipelines*, com efeito médio a grande. Mas o resultado não é significativo depois do Holm, e com *pipeline* 1 o IC inclui o zero. **H-1 não é rejeitada.** Isso não indica igualdade: indica um sinal de perda na escrita que precisa de mais repetições.

**PP2 (latência).** A p50 acompanha a vazão: igual na leitura e 11–14% maior no Valkey na escrita (com *pipeline* 16, o IC não inclui o zero, mas o resultado não passa no Holm). A p99 variou demais (CV de 25–30% com *pipeline* 1) para qualquer conclusão. **H-2 e H-3 não são rejeitadas.**

**PP3 (recursos).** **H-4 é rejeitada nas 4 condições:** o Valkey usa ~20% menos memória residente (~48 × ~60 MiB), com IC de ±0,5 p.p. e faixas que não se sobrepõem. Como a base é pequena (~25 MB), a diferença reflete principalmente o custo base do processo (~12 MiB por instância), e não a eficiência por chave. Na carga fixa, a CPU não mostrou diferença conclusiva (**H-5 não é rejeitada**).

**PP4 (*pipeline*).** O efeito do software na vazão foi praticamente o mesmo com e sem *pipeline* no `SET` (−14,3% e −14,4%). A única interação significativa veio de duas execuções extremas e não aparece nas medianas. **Não há evidência sólida de interação**, mas os ICs largos não permitem afirmar a ausência dela.

**Resposta à PP.** Neste experimento, trocar o Redis 8.10.3 pelo Valkey 9.1.3 na configuração padrão **reduziu o uso de memória base** e **não mudou de forma detectável o desempenho de leitura**. Há um **indício de perda de ~14% na capacidade de escrita**, que não pôde ser confirmado com n = 5.

**Implicação prática** (docs/08, 8.3). Para caches de leitura, a migração não mostrou custo de desempenho e economiza memória. Para cargas de escrita, a equipe deve medir a própria carga antes de migrar. Se a perda de ~14% for real, ela exigiria ~17% mais capacidade para o mesmo pico.

## 6. Limitações e trabalhos futuros

1. **n = 5 por tratamento**, e não as 50 planejadas. Só efeitos muito grandes, como o da memória, podem ser afirmados.
2. **Coleta fora do protocolo de ambiente:** Windows + WSL2, sem mini-piloto. O critério de deriva e o de poder saem REPROVADO.
3. **Carga fixa de 10 mil ops/s:** a comparação de CPU vale para carga leve, e a latência nessa condição não é comparável.
4. **Carga sintética, de uma operação, com base pequena e configuração padrão.**
5. **Contexto específico:** uma máquina, versões 8.10.3 × 9.1.3 (já superadas) e instância única.
6. **Pulls e downloads** medem escala e tendência de adoção, e não o número de equipes.

**Trabalhos futuros:**

- repetir a coleta numa máquina Linux nativa, com o governador `performance`, o mini-piloto e n = 50 (os scripts já fazem isso);
- incluir cargas mistas (por exemplo, 80% `GET` / 20% `SET`), bases maiores e as *I/O threads* do Valkey;
- repetir com as versões novas (Redis 8.12, Valkey 9.2).

**Status da coleta.** Esta é a coleta completa executada (n = 5, 29/11/2026), apresentada como o resultado do estudo, com as ressalvas das seções 4 e 6: só a memória é afirmada, e a escrita é um sinal a confirmar. A coleta com n = 50 em Linux nativo (portão do mini-piloto incluído) fica como trabalho futuro, com os scripts prontos.

## Referências

**Literatura** (acesso aos links em 30/11/2026)

- Cohen, J. *Statistical Power Analysis for the Behavioral Sciences*. 2. ed. Lawrence Erlbaum, 1988. ISBN 978-0-8058-0283-2.
- Holm, S. A simple sequentially rejective multiple test procedure. *Scandinavian Journal of Statistics*, 6(2), 65–70, 1979. https://www.jstor.org/stable/4615733
- Romano, J.; Kromrey, J. D.; Coraggio, J.; Skowronek, J. Appropriate statistics for ordinal level data: should we really be using t-test and Cohen's d for evaluating group differences on the NSSE and other surveys? *Annual meeting of the Florida Association of Institutional Research*, 2006. Sem link estável.
- Wobbrock, J. O.; Findlater, L.; Gergle, D.; Higgins, J. J. The Aligned Rank Transform for nonparametric factorial analyses using only ANOVA procedures. *Proceedings of CHI 2011*, 143–146. https://doi.org/10.1145/1978942.1978963
- Wohlin, C.; Runeson, P.; Höst, M.; Ohlsson, M. C.; Regnell, B.; Wesslén, A. *Experimentation in Software Engineering*. Springer, 2012. https://doi.org/10.1007/978-3-642-29044-2

**Evidências de adoção** (coletadas por script em 17/11/2026 e 29/11/2026; `data/impacto/` guarda cada número com a URL e a data)

| Evidência | Fonte | Acesso |
|---|---|---|
| *Pulls* da imagem oficial | Docker Hub: https://hub.docker.com/v2/repositories/library/redis/ e https://hub.docker.com/v2/repositories/valkey/valkey/ | 29/11/2026 |
| Downloads do cliente Python | PyPI Stats: https://pypistats.org/api/packages/redis/recent e https://pypistats.org/api/packages/valkey/recent | 29/11/2026 |
| Downloads de clientes Node.js | npm: https://api.npmjs.org/downloads/point/last-month/{pacote} (`redis`, `ioredis`, `iovalkey`, `@valkey/valkey-glide`) | 29/11/2026 |
| Instalações via Homebrew | https://formulae.brew.sh/api/formula/redis.json e https://formulae.brew.sh/api/formula/valkey.json | 29/11/2026 |
| Posição no ranking | DB-Engines: https://db-engines.com/en/system/Redis e https://db-engines.com/en/system/Valkey | 29/11/2026 |
| Estrelas e versões | GitHub API: https://api.github.com/repos/redis/redis e https://api.github.com/repos/valkey-io/valkey. endoflife.date: https://endoflife.date/api/redis.json e https://endoflife.date/api/valkey.json | 29/11/2026 |
| Oferta gerenciada (Valkey) | AWS ElastiCache for Valkey: https://aws.amazon.com/elasticache/what-is-valkey/ | 17/11/2026 |
