# 10. Roteiro da apresentação de 10 minutos (tarefa 19a)

**Tema:** Redis × Valkey em operação: trocar o servidor de cache muda o desempenho?
**Duração total:** 10 min (9 min de fala + 1 min de folga para perguntas ou atraso).
**Base:** [docs/09](09-rascunho-documento.md) (resultados, ameaças e limitações) e [docs/08](08-impacto.md) (impacto). Todo número citado na fala está nesses documentos.

Os slides desta apresentação (tarefa 19b) seguem a numeração da coluna "Slide".

## Divisão entre os integrantes

| Integrante | Blocos | Tempo |
|---|---|---|
| **Paulo Assis** | 1. Abertura e problema · 2. Método | 3 min 00 s |
| **Rafael Franco** | 3. Resultados | 3 min 30 s |
| **Vitor Rebula Nogueira** | 4. Ameaças e limitações · 5. Conclusão e impacto | 2 min 30 s |

A divisão é uma proposta: troquem os blocos à vontade, desde que cada um fique com cerca de um terço dos 9 min de fala (3:00 + 3:30 + 2:30) e a passagem de bastão (última frase de cada bloco) continue fazendo sentido.

## Linha do tempo

| # | Slide | Bloco | Quem | Tempo | Acumulado |
|---|---|---|---|---|---|
| 1 | 1 | Título e a pergunta | Paulo | 0:30 | 0:30 |
| 2 | 2 | Por que Redis e Valkey importam | Paulo | 1:00 | 1:30 |
| 3 | 3 | Como medimos | Paulo | 1:30 | 3:00 |
| 4 | 4 | Resultado 1: memória | Rafael | 1:00 | 4:00 |
| 5 | 5 | Resultado 2: leitura e escrita | Rafael | 1:30 | 5:30 |
| 6 | 6 | Resultado 3: pipeline e diagnósticos | Rafael | 1:00 | 6:30 |
| 7 | 7 | Ameaças à validade e limitações | Vitor | 1:30 | 8:00 |
| 8 | 8 | Conclusão e o que fazer com isso | Vitor | 1:00 | 9:00 |
| 9 | 9 | Perguntas (folga) | todos | 1:00 | 10:00 |

## Falas

### Bloco 1: Paulo (slides 1 e 2, 1 min 30 s)

**Slide 1 (0:30).** Título, nomes e a pergunta de pesquisa.

> Se uma equipe que roda Redis como cache trocar a imagem do contêiner pelo Valkey, o desempenho muda? Foi isso que medimos, com as duas imagens oficiais, na mesma máquina e com a mesma carga.

**Slide 2 (1:00).** Contexto e relevância.

> O Redis é o 1º entre os bancos chave-valor no DB-Engines e tem 11,8 bilhões de *pulls* no Docker Hub. Em 2024 ele mudou de licença, e a Linux Foundation criou o Valkey a partir do Redis 7.2.4. Os dois falam o mesmo protocolo, então a troca é, na prática, trocar a imagem, e os provedores de nuvem já oferecem o Valkey gerenciado. O Valkey tem só 3,6% dos *pulls* acumulados, mas ficou com 21% dos novos nos últimos 12 dias. Ou seja: muita gente tem essa decisão pela frente.

*Dado de apoio:* docs/08, seção 8.1.

### Bloco 2: Paulo (slide 3, 1 min 30 s)

**Slide 3 (1:30).** Desenho do experimento.

> Comparamos Redis 8.10.3 e Valkey 9.1.3, com a configuração padrão, usando o `memtier_benchmark`. O desenho é fatorial: software, comando GET ou SET, e pipeline 1 ou 16, mais uma condição de carga fixa para a CPU. São 12 tratamentos. Cada execução sobe um contêiner novo, carrega 100 mil chaves de 256 bytes e aplica 30 segundos de carga. A ordem das execuções foi sorteada em blocos. Medimos vazão, latência p50 e p99, memória residente e CPU. Foram 5 repetições por tratamento, 60 execuções válidas. Os testes são t de Welch com correção de Holm, e olhamos também o intervalo de confiança e o tamanho do efeito. **Passagem:** "Agora o Rafael mostra o que saiu."

*Dado de apoio:* docs/09, seções 2.2 a 2.4.

### Bloco 3: Rafael (slides 4 a 6, 3 min 30 s)

**Slide 4 (1:00).** Memória, a única diferença confirmada. Mostrar a Figura 2 (`boxplot_mem_rss_mib.png`).

> O Valkey usou cerca de 20% menos memória residente: 48 MiB contra 60 MiB do Redis. Isso apareceu nas quatro condições, os grupos não se sobrepõem, e o p corrigido é menor que 0,0001. É a única diferença que os testes sustentam. Um detalhe honesto: nossa base é pequena, de uns 25 MB, então essa diferença é principalmente o custo base do processo, cerca de 12 MiB por instância, e não eficiência por chave.

**Slide 5 (1:30).** Leitura e escrita. Mostrar a Figura 1 (`boxplot_ops_s.png`) e a tabela resumida de vazão e p50.

> Na leitura, GET, não há diferença detectável: a vazão difere em 1,3% sem pipeline e em menos 3% com pipeline 16, e os intervalos incluem o zero. Na escrita, SET, o Valkey ficou cerca de 14% abaixo do Redis nos dois pipelines, e a latência p50 foi de 11% a 14% maior. Só que isso não passou na correção de Holm. Com cinco repetições, o poder estatístico é quase nulo. Então tratamos como um sinal a confirmar, e não como um fato.

**Slide 6 (1:00).** Pipeline e diagnósticos. Mostrar a Figura 3 (`interacao_ops_s.png`).

> Perguntamos também se o efeito depende do pipeline. No SET, a diferença é praticamente a mesma com e sem pipeline, menos 14,3% e menos 14,4%. O teste de interação deu significativo, mas depende de duas execuções extremas do Redis e some nas medianas, então não há evidência sólida de interação. Nos diagnósticos, o critério de deriva da coleta saiu reprovado, por cinco execuções isoladas, sem tendência ao longo do tempo. Sem elas, a vazão muda no máximo 1,4 ponto percentual. **Passagem:** "O Vitor fala do que isso significa e do que limita."

*Dado de apoio:* docs/09, seções 3.2 a 3.4.

### Bloco 4: Vitor (slide 7, 1 min 30 s)

**Slide 7 (1:30).** Ameaças e limitações. Mostrar a tabela dos quatro tipos de ameaça.

> Quatro limites pesam mais. Primeiro, n igual a 5, e não os 50 planejados: só um efeito enorme, como o da memória, pode ser afirmado. Segundo, o ambiente: rodamos em Windows com WSL2, sem o governador de CPU e sem o mini-piloto que serviria de portão, e cliente e servidor dividem a mesma máquina. Terceiro, a carga é sintética, de uma operação só, com base pequena e configuração padrão. Quarto, são uma máquina e versões que já foram superadas, Redis 8.12 e Valkey 9.2. Por isso o risco é alto para a validade externa e para a conclusão, exceto na memória.

*Dado de apoio:* docs/09, seções 4 e 6, e docs/07.

### Bloco 5: Vitor (slide 8, 1 min; o slide 9 é a folga de 1 min)

**Slide 8 (1:00).** Resposta à pergunta e implicação prática.

> Respondendo à pergunta: trocar Redis 8.10.3 por Valkey 9.1.3, na configuração padrão, reduziu a memória base, não mudou de forma detectável o desempenho de leitura, e deixou um indício de perda de cerca de 14% na escrita que não conseguimos confirmar. Na prática: para cache de leitura, a migração não mostrou custo e economiza memória. Para carga de escrita, meça a sua própria carga antes de migrar, porque se a perda for real seriam uns 17% a mais de capacidade para o mesmo pico. Próximo passo: repetir em Linux nativo, com n igual a 50 e as versões novas. Os scripts já fazem isso.

**Slide 9 (1:00).** Perguntas. Deixar na tela o repositório e o resumo em uma linha.

> Obrigado. Dados, scripts e documento estão no repositório. Estamos abertos a perguntas.

## Perguntas prováveis

| Pergunta | Resposta curta | Quem responde |
|---|---|---|
| Por que só 5 repetições, se o plano era 50? | O n foi reduzido por causa do tempo de máquina disponível (docs/06, 6.6.1). É o principal limite do estudo (docs/09, seção 6, item 1) | Paulo |
| Então o Valkey é mais lento na escrita? | Não dá para afirmar. O sinal é de ~14%, mas não passa no Holm e o IC inclui o zero com pipeline 1 | Rafael |
| Por que a memória é tão menor? | Por causa do custo base do processo (~12 MiB por instância). Com bases de vários GiB, a diferença relativa tende a ser pequena (docs/08, seção 8.3) | Rafael |
| Dá para generalizar para produção? | Só como direção. Uma máquina, carga sintética, instância única e versões superadas (docs/07, ameaças externas) | Vitor |
| Por que usaram Windows? | A coleta rodou na máquina disponível. O ambiente e o desvio estão registrados, e recomendamos repetir em Linux nativo (docs/09, seção 6) | Paulo |
| O que a equipe que usa Redis deve fazer? | Medir a própria carga de escrita antes de migrar. Para leitura, a migração não mostrou custo | Vitor |

## Ensaio

- Cronometrar a fala completa com os slides. Se passar de 9 min, cortar primeiro a segunda metade do slide 3 (testes estatísticos) e a frase de diagnósticos do slide 6.
- Cada integrante decora a **primeira frase** do seu bloco e a **passagem de bastão**. O resto pode ser lido dos tópicos do slide.
- Conferir com o `docs/09` qualquer número que mudar antes da entrega.
