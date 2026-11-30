# 8. Evidências de adoção e impacto estimado (tarefa 16)

Este documento atualiza as evidências públicas de adoção do Redis e do Valkey ([docs/01](01-software-e-criterios.md) usou a coleta de 17/11/2026) e estima o impacto dos resultados do experimento ([docs/06](06-coleta-completa-analise.md)) para equipes que operam um dos dois. A seção 8.4 explicita as fontes e os limites da estimativa.

## 8.1 Evidências públicas de adoção (atualizadas em 29/11/2026)

Coleta automatizada pelo mesmo script da tarefa 4, no fim do estudo, como previsto no plano (docs/03, 3.4):

```bash
python scripts/coleta_impacto.py   # data/impacto/impacto_2026-11-29.csv e .json
```

São 36 registros, sem erro em nenhuma fonte. Cada número está no CSV com a data e a URL de origem. A tabela compara com a coleta de 17/11/2026 (`data/impacto/impacto_2026-11-17.csv`).

| Evidência | Redis 17/11 | Redis 29/11 | Valkey 17/11 | Valkey 29/11 | Fonte (consultada em 29/11/2026) |
|---|---|---|---|---|---|
| *Pulls* da imagem oficial (Docker Hub) | 11.701.981.073 | **11.803.296.866** | 410.901.075 | **438.133.062** | https://hub.docker.com/v2/repositories/library/redis/ · https://hub.docker.com/v2/repositories/valkey/valkey/ |
| Downloads do cliente Python no último mês (PyPI) | 242.121.925 | **250.312.655** (`redis`) | 6.415.109 | **6.154.299** (`valkey`) | https://pypistats.org/api/packages/redis/recent · https://pypistats.org/api/packages/valkey/recent |
| Downloads de clientes Node.js no último mês (npm) | 247.084.727 | **271.257.806** (`ioredis` + `redis`) | 6.541.146 | **7.851.982** (`iovalkey` + `@valkey/valkey-glide`) | https://api.npmjs.org/downloads/point/last-month/{pacote} |
| Instalações via Homebrew (365 dias) | 345.662 | **339.707** | 13.870 | **14.673** | https://formulae.brew.sh/api/formula/redis.json · https://formulae.brew.sh/api/formula/valkey.json |
| Instalações via Homebrew (30 dias) | 23.399 | **23.291** | 1.941 | **2.014** | idem |
| Posição no DB-Engines (*key-value stores*) | 1º | **1º** | 12º | **12º** | https://db-engines.com/en/system/Redis · https://db-engines.com/en/system/Valkey |
| Posição no DB-Engines (geral) | 8º | **8º** | 87º | **87º** | idem |
| Estrelas no GitHub | 77.687 | **77.785** | 27.735 | **27.929** | https://api.github.com/repos/redis/redis · https://api.github.com/repos/valkey-io/valkey |
| Versão estável mais recente | 8.10.3 (26/10) | **8.12.0 (22/11)** | 9.1.3 (26/10) | **9.2.1 (26/11)** | https://endoflife.date/api/redis.json · https://endoflife.date/api/valkey.json |
| Ciclos de versão mantidos | 9 | **8** (8.12 a 6.2) | 5 | **6** (9.2 a 7.2) | idem |
| Última atualização da imagem oficial | 16/11/2026 | **27/11/2026** | 17/11/2026 | **29/11/2026** | Docker Hub API |

> Os valores de 17/11 são os do CSV daquela data. Algumas contagens do Homebrew no docs/01 diferem do CSV em menos de 0,3%, provavelmente por terem sido lidas em outro momento do mesmo dia. Esta tabela usa o CSV.

### Leitura

- **Os três critérios continuam valendo.** Os dois softwares lançaram versões novas no período (Redis 8.12.0 e Valkey 9.2.1) e as imagens foram atualizadas na última semana. O Redis segue em 1º entre os *key-value stores*.
- **O Valkey cresce mais rápido que sua base.** Em 12 dias, o Redis ganhou 101,3 milhões de *pulls* (~8,4 milhões/dia), e o Valkey, 27,2 milhões (~2,3 milhões/dia). O Valkey tem **3,6% dos *pulls* acumulados**, mas ficou com **21% dos *pulls* novos** no período. Os downloads dos clientes Node.js do Valkey subiram 20% contra 10% dos do Redis, e o Homebrew mostra o mesmo sentido.
- **A base instalada ainda é do Redis.** Os clientes do Valkey somam 2,5% dos downloads do cliente Python do Redis e 2,9% dos de Node.js. Quem decide entre os dois hoje é, na maioria, uma equipe que **já opera Redis** e avalia migrar, e é para ela que o experimento foi desenhado (docs/01, 1.1).

## 8.2 Para quem o resultado importa

Os dois servidores falam o mesmo protocolo e usam os mesmos clientes (docs/01). Trocar um pelo outro é, na prática, trocar a imagem. Por isso o resultado interessa a:

1. **Equipes que operam Redis e avaliam migrar para o Valkey**, seja pela mudança de licença do Redis (RSALv2/SSPLv1/AGPLv3), seja pela oferta gerenciada nas nuvens (por exemplo, AWS ElastiCache for Valkey). É o maior grupo, pelo tamanho da base do Redis (8.1).
2. **Equipes que começam um projeto novo** e precisam escolher um dos dois.
3. **Equipes que já migraram para o Valkey** e querem saber o que esperar de custo e desempenho.

## 8.3 Impacto estimado

As estimativas usam as diferenças medidas na coleta completa (docs/06, 6.6.3 e 6.6.4), sempre com o IC 95%. "Confiança" resume o que os testes e as ameaças à validade (docs/07) permitem afirmar.

| Perfil de uso | O que o experimento mostra (Valkey × Redis) | Impacto estimado para a equipe | Confiança |
|---|---|---|---|
| **Qualquer instância** (memória) | RSS ~20% menor: ~48,2 MiB × ~60,5 MiB, **−12,3 MiB por instância**, com IC de −20,7% a −19,5% (H-4 rejeitada nas 4 condições) | Economia de cerca de 12 MiB por instância com bases pequenas. Exemplo: 100 instâncias pequenas (cache por serviço, por cliente ou *sidecar*) liberam ~1,2 GiB. Em instâncias com vários GiB de dados, a economia relativa tende a ser pequena (docs/07, K5) | **Alta** para a diferença base. **Baixa** para extrapolar a bases grandes |
| **Cache de leitura** (`GET`) | Vazão +1,3% [−14,7; +13,9] sem *pipeline* e −3,0% [−5,6; +10,1] com *pipeline* 16. Latência p50 0,0% e +3,4%. Nenhum teste rejeitado | **Nenhuma diferença detectada.** Para o uso mais comum (cache de leitura), não há sinal de que migrar mude a capacidade. O experimento não descarta diferenças de até ~15% | **Baixa** (n = 5, docs/07, C1) |
| **Carga de escrita** (`SET`) | Vazão −14,3% [−17,7; +6,4] sem *pipeline* e −14,4% [−30,0; −3,5] com *pipeline* 16. Latência p50 +11,2% e +14,3%. Nenhum teste passou no Holm | **Possível perda de capacidade.** Se o efeito for real, a equipe precisa de **~17% mais capacidade** para atender ao mesmo pico de escrita (1 / 0,857). Pelo IC com *pipeline* 16, isso fica entre +3,6% e +43%. Exemplo: uma frota de escrita em 60% de uso no pico passaria a ~70% | **Baixa a média:** direção consistente nos dois *pipelines*, mas não significativa com n = 5 |
| **Mesma carga, consumo de CPU** | +5,4% [−6,1; +25,2] no `GET` e −9,5% [−23,5; +17,8] no `SET`, a 10 mil ops/s | **Inconclusivo.** Não dá para dizer se a migração muda o custo de CPU | **Muito baixa** (docs/07, K2) |
| **Uso de *pipeline*** | Diferença Valkey − Redis praticamente igual com e sem *pipeline* no `SET` (−14,3% e −14,4%). Interação inconclusiva (docs/06, 6.6.5) | O *pipeline* não parece mudar a decisão. Quem usa *pipeline* deve esperar o mesmo efeito de quem não usa | **Baixa** |

**Resumo para quem decide.** Neste experimento, migrar do Redis 8.10.3 para o Valkey 9.1.3 com a configuração padrão:

- **reduziu o uso de memória base de forma clara;**
- **não mudou de forma detectável o desempenho de leitura;**
- **pode reduzir a capacidade de escrita em ~14%,** um sinal que precisa ser confirmado.

A recomendação prática para uma equipe que está avaliando migrar é **medir a própria carga de escrita antes**, com os scripts deste repositório (n = 50, docs/06, 6.1), em vez de assumir que os dois são equivalentes.

## 8.4 Fontes e limites da estimativa

### Fontes

| Dado | Fonte | Data |
|---|---|---|
| Adoção (8.1) | Docker Hub, PyPI Stats, npm, Homebrew, endoflife.date, DB-Engines e GitHub API, com as URLs da tabela e do CSV | 17/11/2026 e 29/11/2026 |
| Diferenças de desempenho (8.3) | `results/completa/descritiva.md` e `testes.md` (coleta completa, n = 5 por tratamento) | 29/11/2026 |
| Ameaças à validade usadas na coluna "Confiança" | [docs/07](07-ameacas-validade.md) | 29/11/2026 |

### Limites das evidências de adoção

- ***Pulls* não são usuários nem equipes.** Pipelines de CI, *mirrors* e reinícios de contêiner geram *pulls* repetidos. Os números indicam escala e tendência, e não quantas equipes usam cada software. Por isso o documento **não** converte *pulls* em número de equipes afetadas.
- **Downloads de clientes** também vêm de CI e de dependências transitivas. Além disso, os clientes do Redis (`redis`, `ioredis`) também servem para o Valkey, então a base que fala com Valkey é subestimada pelos clientes "Valkey".
- **Janelas de 12 dias.** O fluxo de *pulls* (21% para o Valkey) vem de um único intervalo, de 17/11 a 29/11. Não é uma tendência de longo prazo. As contagens "último mês" das duas datas se sobrepõem em 18 dias.
- **DB-Engines** mede popularidade (buscas, menções e vagas), e não uso em produção. A posição é ordinal (docs/01).

### Limites da estimativa de impacto

- **Amostra pequena (n = 5):** só a diferença de memória é estatisticamente sustentada. As outras são estimativas com IC largo (docs/07, C1).
- **Uma máquina e um ambiente** (notebook, Windows + WSL2, 1 núcleo físico para o servidor). Em servidores Linux com mais núcleos e rede real, as diferenças podem mudar de tamanho e até de sentido (docs/07, E1 e I2).
- **Versões já superadas.** No fim do estudo, o Redis 8.12.0 e o Valkey 9.2.1 já tinham sido lançados (8.1). O resultado vale para 8.10.3 × 9.1.3 (docs/07, E2).
- **Configuração padrão e carga sintética:** sem *I/O threads*, persistência ajustada, replicação ou *cluster*. Cargas só de `GET` ou só de `SET`, com valores de 256 bytes e 100 mil chaves (docs/07, K4, K6 e E3). Cargas mistas reais ficam entre os dois extremos medidos, de forma não linear.
- **Os exemplos numéricos são ilustrativos:** as 100 instâncias e a frota em 60% de uso no pico são cenários hipotéticos, para mostrar a ordem de grandeza. Não são dados de equipes reais.
- **O desempenho não é o único fator da decisão.** Licença, suporte, oferta gerenciada e roteiro dos projetos pesam e ficam fora do experimento.
