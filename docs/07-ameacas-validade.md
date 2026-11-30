# 7. Ameaças à validade (tarefa 15)

Este documento lista as ameaças à validade do experimento Redis × Valkey, nas quatro categorias de Wohlin et al. (2012): **conclusão**, **interna**, **construto** e **externa**. Para cada ameaça, a tabela traz a evidência que a sustenta, a **mitigação** adotada e o que sobra depois dela (risco residual). A seção 7.5 explicita as **limitações** do estudo.

As evidências vêm da coleta completa de 29/11/2026 ([docs/06, seção 6.6](06-coleta-completa-analise.md#66-resultados-da-coleta-completa)) e destes arquivos:

| Arquivo | O que sustenta |
|---|---|
| `results/completa/validacao.md`, `outliers.csv` | Execuções inválidas e *outliers* |
| `results/completa/descritiva.md` | CV e medianas por tratamento |
| `results/completa/ordem.md` | Critério de deriva, episódios e sensibilidade sem as execuções sinalizadas |
| `results/completa/poder.md` | Poder e erro tipo I com o CV observado |
| `results/completa/testes.md`, `interacao.md` | Resultado dos testes de H-1 a H-5 e de H-6 (docs/06, 6.6.4 e 6.6.5) |
| `data/raw/completa/metadados.json` | Ambiente, plano sorteado, semente e *digests* |

```bash
python scripts/diagnostico_ordem.py --coleta completa   # ordem.md
python scripts/simulacao_poder.py   --coleta completa   # poder.md
```

## 7.1 Validade de conclusão

*A relação estatística entre o software e as métricas é confiável?*

| ID | Ameaça | Evidência | Mitigação | Risco residual |
|---|---|---|---|---|
| C1 | **Amostra pequena (n = 5 por tratamento)** e poder estatístico quase nulo | Com n = 5, o menor p-valor possível do Mann-Whitney bilateral é 2/252 ≈ **0,0079**, maior que o α do primeiro passo do Holm (0,05/18 ≈ 0,0028). **Nenhum Mann-Whitney pode sair significativo** depois da correção. Na tabela de cenários do `poder.md`, o poder para 5% de diferença com n = 5 é 0,00 para qualquer CV | Reportar a diferença % das medianas com IC 95% (*bootstrap*) e o tamanho do efeito (δ de Cliff ou g de Hedges) junto com o p. Tratar os testes como **exploratórios**. Uma H0 não rejeitada **não** é evidência de igualdade | **Alto.** Na prática, só H-4 (memória) foi rejeitada depois do Holm: as faixas [mín; máx] dos dois softwares não se sobrepõem em nenhuma das 6 condições. As diferenças de ~14% em vazão e latência no SET, com efeito grande, não passaram no Holm (docs/06, 6.6.4) e continuam incertas. Recomendação: repetir com n = 50 (docs/05, D3) |
| C2 | **Variabilidade maior que a planejada** | CV de M1 entre 6 e 12% na carga saturada (no piloto, sem a deriva, foi de 2 a 5%). Mesmo com n = 50, o `poder.md` aponta 9 combinações-alvo com poder < 0,8 (decisão REPROVADO) | A ordem em blocos espalha o ruído igualmente entre os softwares (I1). A mediana e os testes por postos reduzem o peso dos valores extremos | **Alto.** Parte do ruído vem do ambiente Windows/WSL2 (I2). Com esse CV, nem o n planejado bastaria para detectar 5% |
| C3 | **Latência p99 (M3) muito ruidosa** | CV de 25 a 30% em M3 com *pipeline* 1 (`descritiva.md`). Poder de 0,01 a 0,16 mesmo com n = 50 | H-3 é testada, mas não é alvo de poder (docs/05, D3). A ECDF mostra a distribuição inteira, e não só a mediana | **Alto** para H-3. A diferença na p99 do SET com *pipeline* 1 (+53,7%) muda 16,9 p.p. sem as execuções sinalizadas (`ordem.md`, sensibilidade) |
| C4 | ***Outliers* e caudas longas** | 30 sinalizações (execução × métrica) em 17 execuções. Três desviam de forma relevante: `0045` e `0057` (Redis, SET, p16; vazão +22% e −11%) e `0052` (Valkey, SET, carga fixa; p99 de 28,3 ms contra a mediana de 16,1 ms) | Nada é removido automaticamente. Cada *outlier* é listado com o valor e as cercas (`outliers.csv`). A mediana é a referência das diferenças, e o δ de Cliff é calculado junto com o g de Hedges. Análise de sensibilidade sem as execuções sinalizadas (`ordem.md`) | **Baixo** para as diferenças de M1, M2 e M4: sem as execuções sinalizadas, elas mudam no máximo 1,4 p.p. em M1 e 1,2 p.p. em M2. **Alto** para M3 (C3) e para a interação de H-6 no SET: sem `0045` e `0057`, o p Holm da ART sobe de 0,012 para 0,060 (docs/06, 6.6.5) |
| C5 | **Escolha do teste com n pequeno** | O Shapiro-Wilk com n = 5 quase nunca rejeita a normalidade. Na coleta completa ele não rejeitou em nenhum dos 36 grupos, e **os 18 testes usaram o t de Welch** (docs/06, 6.6.4), mesmo com caudas longas e *outliers* (C4) | O plano espera o Mann-Whitney (docs/03, 3.5). O tamanho do efeito não paramétrico (δ de Cliff) é sempre calculado (`delta_cliff`) e pode ser comparado com o g de Hedges | **Médio.** Com n = 5, o t de Welch é o único teste capaz de rejeitar H0 depois do Holm (C1). Por isso, um resultado significativo nessas condições depende da suposição de normalidade e deve ser lido junto com o δ de Cliff |
| C6 | **Comparações múltiplas** | 18 testes de H-1 a H-5 e 2 de H-6 | Holm-Bonferroni dentro de cada família (docs/03 e docs/06, 6.4). Limiar de relevância prática de 5% na mediana | **Baixo.** Com n = 5, o Holm reforça a perda de poder (C1) |
| C7 | **Erro tipo I da simulação** | Taxa de rejeição sob H0 entre 0,038 e 0,060 (esperado 0,05) | Simulação com 2.000 réplicas e semente fixa | **Baixo** |

## 7.2 Validade interna

*As diferenças observadas são causadas pelo software, e não por outro fator?*

| ID | Ameaça | Evidência | Mitigação | Risco residual |
|---|---|---|---|---|
| I1 | **Deriva e interferências ao longo da coleta** | O critério de aceite do `ordem.md` saiu **REPROVADO**: 5 execuções isoladas (ordens 36, 39, 57, 59 e 63; 4 Redis e 1 Valkey) ficaram com vazão 10% ou mais abaixo da mediana do tratamento. **Não há tendência:** com todas as execuções, \|ρ\| ≤ 0,14 e p ≥ 0,37 em M1–M3 | Ordem em **blocos completos aleatorizados** com semente registrada (`20261119`): cada bloco tem uma execução de cada tratamento, então uma interferência atinge os dois softwares com a mesma chance. Nenhuma execução foi removida. A sensibilidade sem as sinalizadas está no `ordem.md` | **Médio.** Os episódios são pontuais e não deslocam as diferenças em M1, M2 e M4 (C4). Como 4 dos 5 caíram no Redis, a vazão do Redis pode estar levemente subestimada nessas condições |
| I2 | **Ambiente não totalmente controlado** | A coleta rodou em Windows 11, com o Docker numa VM WSL2 e editor e terminal abertos. Não existe governador de CPU no Windows. Plano de energia "Samsung Mode" (do fabricante). Bateria em 12%, carregando, no início | O coletor conferiu a tomada (`Win32_Battery`) antes de começar e registrou o plano de energia, a VM do Docker e o sistema em `metadados.json`. A máquina não foi usada durante a coleta | **Médio.** Processos de fundo do Windows e a recarga da bateria podem explicar os episódios de I1 e o CV de C2. Recomendação: repetir em Linux nativo com o governador `performance` (docs/05, D1) |
| I3 | **Mini-piloto não executado** | Os portões de deriva e de poder (docs/05, 5.3) não foram aplicados antes da coleta. Aplicados depois, sobre a própria coleta, os dois saem REPROVADO (I1 e C2) | Desvio registrado no docs/06 (6.6.1). Os diagnósticos foram rodados *a posteriori* e estão versionados | **Médio.** A coleta não teria passado no portão. Ela é usada com as ressalvas desta seção, sem ser apresentada como a coleta do protocolo |
| I4 | **Cliente e servidor na mesma máquina** | O `memtier_benchmark` e o servidor dividem CPU, memória e barramento | CPUs separadas com `--cpuset-cpus`: servidor em 0,4 e cliente em 1-3,5-7 (docs/03, 3.4). O mesmo cliente e a mesma configuração para os dois softwares | **Médio.** Dentro da VM WSL2, as CPUs 0 e 4 não têm garantia de serem o mesmo núcleo físico do host, como na máquina Linux. A separação física entre cliente e servidor é aproximada |
| I5 | **Estado carregado entre execuções** | Cache, fragmentação de memória ou conexões de uma execução poderiam afetar a seguinte | Contêiner novo a cada execução, base populada do zero e uma execução de aquecimento por tratamento, descartada (V2) | **Baixo** |
| I6 | **Instrumentação** | CPU por `docker stats` (~1 amostra/s), memória por `INFO memory` ao fim da carga | Mesma instrumentação para os dois softwares. Os 2 s iniciais da CPU são descartados. V9 exige amostras suficientes. Nenhuma execução medida foi descartada por V1 ou V3–V10 | **Baixo** |
| I7 | **Versão das imagens** | O *digest* de `redis:8.10.3` na coleta difere do registrado no piloto | O *digest* usado está em `metadados.json`. A versão reportada pelo servidor é conferida em cada execução (V7) e bate em todas | **Baixo** dentro da coleta (uma só imagem). Impede comparar diretamente com o piloto |

## 7.3 Validade de construto

*As métricas medem o que a pergunta de pesquisa quer saber?*

| ID | Ameaça | Evidência | Mitigação | Risco residual |
|---|---|---|---|---|
| K1 | **CPU no teto na carga saturada** | M5 ≈ 100% de um núcleo nos dois softwares, com CV ≤ 0,4% | Condição de **carga fixa**, em que a CPU indica o custo do mesmo trabalho (docs/05, D2). H-5 só é testada nela. A métrica "CPU por 100 mil ops" foi rejeitada por ser só 1/vazão | **Baixo** para a saturada (M5 só como checagem) |
| K2 | **Carga fixa a 10 mil ops/s, e não 50 mil** | A taxa foi escolhida a partir de um teste curto antes da coleta, em que a vazão saturada com *pipeline* 1 ficou entre ~24 e 43 mil ops/s. Na coleta completa, essa vazão ficou entre ~56 e 72 mil ops/s: 50 mil não saturaria, mas ficaria a 70–90% da saturação, e não a ~43%, como no piloto | Taxa reduzida para 10 mil ops/s (desvio registrado no docs/06). A vazão ficou a menos de 0,5% da taxa (mediana), e nenhuma execução foi descartada por V10 (±5%) | **Médio.** Com ~21–25% de CPU, o custo fixo do servidor (laço de eventos, 200 conexões abertas) pesa mais que o custo por operação. O CV de M5 subiu para 11–15%. A comparação de CPU vale para carga leve, não para carga perto da saturação |
| K3 | **Latência na carga fixa** | A p99 na carga fixa (~15–17 ms) é maior que na carga saturada com *pipeline* 1 (~8–13 ms) | Na carga fixa, só M5 é testada. M2 e M3 ficam na descritiva (docs/05, D2) | **Médio.** O limitador de taxa do `memtier_benchmark` é por conexão e provavelmente envia em rajadas. A latência nessa condição não representa chegadas uniformes e não deve ser usada para comparar os softwares |
| K4 | **Carga sintética e de uma operação só** | Cada tratamento tem 100% `GET` ou 100% `SET`, com chaves uniformes, valores de 256 bytes e 100 mil chaves | Os dois comandos e os dois *pipelines* são fatores do desenho, e não um número único | **Médio** (viés de um só método). Cargas mistas, valores maiores, estruturas como *hash* e *list*, TTL e *eviction* ficam fora |
| K5 | **Memória (M4) com uma base pequena** | A base tem cerca de 25 MB (100 mil × 256 bytes), e a diferença de RSS é de ~12 MiB, quase igual em `GET` e `SET` e nos dois *pipelines* | M4 é lida pelo próprio servidor (`used_memory_rss`), o que o sistema operacional vê. `used_memory` também é registrado no CSV | **Médio.** Uma diferença constante indica principalmente o custo **base** do processo, e não a eficiência por chave. Os −20% não devem ser extrapolados para bases grandes |
| K6 | **Configuração padrão das imagens** | Os dois servidores rodam como vêm na imagem oficial, com `io_threads_active = 0` nos dois (`_meta.json`) | Mesma condição para os dois, sem ajuste a favor de nenhum. É o cenário de quem "troca a imagem" | **Médio.** Mede o comportamento padrão, e não o melhor de cada um. Recursos como as *I/O threads* do Valkey não foram exercitados |
| K7 | **Latência medida no cliente** | Inclui a rede *bridge* do Docker e o próprio cliente | Igual para os dois softwares. A comparação é relativa (diferença %) | **Baixo** para a comparação. Os valores absolutos não representam uma rede real |

## 7.4 Validade externa

*Os resultados valem fora deste experimento?*

| ID | Ameaça | Evidência | Mitigação | Risco residual |
|---|---|---|---|---|
| E1 | **Uma máquina só, de usuário final** | Notebook i5-1135G7 (4 núcleos), 7,7 GiB de RAM, Windows 11 + WSL2. O servidor usa 1 núcleo físico | Ambiente descrito por completo em `metadados.json` para reprodução. A comparação é relativa (Valkey × Redis na mesma máquina) | **Alto.** Servidores de produção rodam Linux nativo, com mais núcleos e rede real. A ordem e o tamanho das diferenças podem mudar |
| E2 | **Versões específicas** | Redis 8.10.3 e Valkey 9.1.3 (26/10/2026) | Versões e *digests* fixados e registrados | **Médio.** Os dois projetos lançam versões com frequência. O resultado vale para estas versões |
| E3 | **Instância única, sem persistência ajustada nem replicação** | Um processo por execução, sem *cluster*, réplica ou TLS | Fora do escopo declarado (docs/02: laboratório, *in vitro*) | **Alto** para quem usa *cluster*, replicação ou persistência intensa |
| E4 | **Carga gerada por ferramenta** | `memtier_benchmark`, e não tráfego real de aplicação | Ferramenta padrão de *benchmark* da área, a mesma para os dois | **Médio** (ver K4) |

## 7.5 Limitações do estudo

1. **Amostra de n = 5 por tratamento**, e não as 50 planejadas (docs/05, D3). Com esse n, nenhum teste Mann-Whitney pode ser significativo depois do Holm (C1), e o teste de normalidade não discrimina (os 18 testes usaram o t de Welch, C5). Os testes de hipótese são exploratórios: só H-4 (memória) foi rejeitada, e as demais não rejeições não indicam igualdade.
2. **Coleta fora do protocolo de ambiente:** sem o mini-piloto (I3), em Windows com Docker em WSL2 e numa máquina diferente da do piloto (I2, E1). Aplicados depois da coleta, o critério de deriva e o de poder saem **REPROVADO**.
3. **Carga fixa a 10 mil ops/s** (K2). A comparação de CPU vale para carga leve, e a latência nessa condição não é comparável (K3).
4. **Carga sintética, de uma operação, com base pequena** (K4, K5). A diferença de memória indica o custo base do processo, e não a eficiência por chave.
5. **Configuração padrão** dos dois servidores (K6). Não se avaliou o desempenho com ajuste fino.
6. **Resultados presos ao contexto**: estas versões, esta máquina e esta carga (E1–E4). A relação de causa vale *in vitro* (docs/02) e não substitui medição em produção.
7. **Sem comparação direta com o piloto:** outra máquina, outro sistema e outro *digest* do Redis (I7).
8. **Interação com o *pipeline* (H-6) inconclusiva:** os ICs da diferença das diferenças passam de ±5 p.p. A única interação significativa (SET) depende de duas execuções extremas e não aparece nas medianas (C4; docs/06, 6.6.5).

**O que reduziria as limitações principais:** repetir a coleta numa máquina Linux nativa, com o governador `performance`, passando pelo mini-piloto e com n = 50 (docs/06, seção 6.1). Os scripts já fazem isso sem mudança.

## Referência

Wohlin, C.; Runeson, P.; Höst, M.; Ohlsson, M. C.; Regnell, B.; Wesslén, A. *Experimentation in Software Engineering*. Springer, 2012. Capítulo 8 (*Validity evaluation*).
