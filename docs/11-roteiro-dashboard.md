# 11. Roteiro de apresentação do dashboard

**Tema:** Redis × Valkey em operação: trocar o servidor de cache muda o desempenho?
**Duração:** cerca de 9 min 15 s de fala, mais a folga para perguntas.
**Base:** o dashboard em [`docs/apresentacao/dashboard/index.html`](apresentacao/dashboard/index.html) (modo apresentação: tecla `P`, setas para navegar). Cada seção abaixo corresponde a um passo do dashboard, na mesma ordem. Os números vêm de `results/completa/` e `data/impacto/`, os mesmos que alimentam os gráficos; o mesmo texto aparece no botão **Roteiro** do dashboard (tecla `R`).

| # | Seção | Tempo |
|---|---|---|
| 1 | O que é o Valkey | 0:45 |
| 2 | Quanto é usado | 0:45 |
| 3 | Os testes | 1:00 |
| 4 | Memória | 1:00 |
| 5 | Leitura | 1:00 |
| 6 | Escrita | 1:00 |
| 7 | Resposta típica | 0:45 |
| 8 | Pior caso | 0:45 |
| 9 | CPU | 0:45 |
| 10 | Conclusão | 1:30 |

## 1. O que é o Valkey (0:45)

O Valkey é um fork do Redis: em março de 2024, depois que o Redis mudou de licença, a Linux Foundation criou o Valkey a partir do Redis 7.2.4. Os dois falam o mesmo protocolo e usam os mesmos clientes, então trocar um pelo outro é só trocar a imagem do contêiner. O que muda é a origem, o mantenedor e a licença: o Valkey é BSD-3-Clause, e o Redis passou a usar RSALv2, SSPLv1 e AGPLv3 a partir da versão 8.0. A pergunta do estudo é: além disso, o desempenho muda?

## 2. Quanto é usado (0:45)

O Redis ainda é muito maior: 11,8 bilhões de downloads da imagem oficial, contra 438 milhões do Valkey, ou 3,7 a cada 100. Nos clientes Python e Node.js a proporção é parecida. Mas o Valkey já tem uso real: 36 a cada 100 estrelas no GitHub e cerca de 21% dos downloads novos nos últimos 12 dias. Muita gente tem essa decisão pela frente.

## 3. Os testes (1:00)

Foram 60 execuções controladas: 6 cenários, cada um com 5 repetições para o Redis e 5 para o Valkey. São leitura e escrita, enviando um comando por vez ou 16 em lote, mais duas condições de carga leve só para medir CPU. Medimos velocidade, tempo de resposta típico e no pior caso, memória e CPU. Tudo nas imagens oficiais, com configuração padrão, na mesma máquina e com a mesma carga, em ordem sorteada.

## 4. Memória (1:00)

Esta é a diferença que se confirma: o Valkey usou 48 MiB e o Redis 61 MiB, cerca de 20% menos, nos quatro cenários. O teste estatístico confirma com folga. Um cuidado: nossa base é pequena, e boa parte da economia é o custo fixo do processo, uns 12 MiB; com bases grandes, a diferença relativa tende a ser menor.

## 5. Leitura (1:00)

Na leitura, a velocidade é indistinguível: +1% com um comando por vez e −3% em lote. As caixas do Redis e do Valkey praticamente se sobrepõem, e o teste não confirma diferença. Na prática, para cache de leitura, não vimos custo de desempenho.

## 6. Escrita (1:00)

Na escrita, o Valkey ficou cerca de 14% abaixo do Redis nos dois formatos (−14% e −14%). Parece um problema, mas o teste não confirma e as formas dos violinos ainda se sobrepõem. Com 5 repetições, o poder estatístico é baixo: é um alerta para investigar, não uma prova.

## 7. Resposta típica (0:45)

Em lote, a leitura respondeu praticamente igual (+3%) e a escrita levou 14% mais tempo, de 4,93 para 5,63 ms. É o mesmo padrão da velocidade: um sinal na escrita que o teste não confirma.

## 8. Pior caso (0:45)

No pior caso, com um comando por vez, as medições oscilam 25% a 30% de uma execução para outra. Por isso as diferenças de +18% e +54% não são confiáveis. É o tipo de métrica que exige muito mais repetições.

## 9. CPU (0:45)

Com carga máxima, a CPU de um núcleo fica no teto nos dois servidores, então medimos com carga leve, de 10 mil operações por segundo. A diferença foi +5% na leitura e −10% na escrita, sem confirmação.

## 10. Conclusão (1:30)

Em resumo: o Valkey usa cerca de 20% menos memória, e isso está confirmado. Na leitura, os dois empatam. Na escrita, há um indício de perda de 14% que não conseguimos confirmar. Para cache de leitura, dá para migrar; para escrita, meça a sua própria carga antes, porque se a perda for real seriam uns 17% a mais de capacidade. Com 5 repetições, só a memória é conclusão firme; o próximo passo é repetir em Linux com 50 repetições.

## Perguntas prováveis

| Pergunta | Resposta curta |
|---|---|
| Então o Valkey é mais lento na escrita? | Não dá para afirmar. O sinal é de ~14%, mas o teste estatístico não o confirma com 5 repetições. |
| Por que só 5 repetições? | Limite de tempo de máquina. O plano era 50 e os scripts já estão prontos para isso. |
| Isso vale para produção? | Só como direção: uma máquina, carga artificial e versões já superadas. Meça a sua carga antes de decidir. |

## Ensaio

- Cronometrar a fala com o dashboard em modo apresentação. Se passar de 9 min, cortar primeiro a seção 8 (pior caso) e a seção 9 (CPU), que só reforçam que não há diferença confirmada.
- Decorar a primeira frase de cada seção e o número destacado. O resto pode ser lido da tela.
- Conferir com o dashboard qualquer número que mude se os dados forem regenerados (`python3 scripts/gerar_dashboard.py`).
