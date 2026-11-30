# Diagnóstico de deriva temporal: coleta `completa`

Desvio % = (valor − mediana do tratamento) / mediana do tratamento. Gráfico: [ordem_desvios.png](ordem_desvios.png).

## Critério de aceite

Nenhuma execução com vazão ≥ 10% abaixo da mediana do tratamento e nenhuma tendência em M1–M3, com todas as execuções juntas, com |ρ| > 0,30 e p < 0,05. A tendência por software (tabela abaixo) é só informativa.

**Resultado: REPROVADO**

- 1 execução(ões) sinalizada(s) na ordem 36–36
- 1 execução(ões) sinalizada(s) na ordem 39–39
- 1 execução(ões) sinalizada(s) na ordem 57–57
- 1 execução(ões) sinalizada(s) na ordem 59–59
- 1 execução(ões) sinalizada(s) na ordem 63–63

## Tendência ao longo da coleta (Spearman: ordem × desvio)

| Métrica | Grupo | n | ρ | p |
|---|---|---|---|---|
| M1 Vazão | Todos | 40 | -0,14 | 0,3741 |
| M1 Vazão | Redis | 20 | -0,11 | 0,6506 |
| M1 Vazão | Valkey | 20 | -0,13 | 0,5788 |
| M2 Latência p50 | Todos | 60 | 0,01 | 0,9154 |
| M2 Latência p50 | Redis | 30 | -0,18 | 0,3535 |
| M2 Latência p50 | Valkey | 30 | 0,19 | 0,3167 |
| M3 Latência p99 | Todos | 60 | 0,06 | 0,6322 |
| M3 Latência p99 | Redis | 30 | -0,13 | 0,4861 |
| M3 Latência p99 | Valkey | 30 | 0,22 | 0,2333 |
| M4 Memória | Todos | 60 | -0,11 | 0,4156 |
| M4 Memória | Redis | 30 | -0,34 | 0,0642 |
| M4 Memória | Valkey | 30 | 0,18 | 0,3501 |
| M5 CPU | Todos | 60 | -0,01 | 0,9129 |
| M5 CPU | Redis | 30 | -0,23 | 0,2246 |
| M5 CPU | Valkey | 30 | 0,17 | 0,3756 |

## Episódios (vazão ≥ 10% abaixo da mediana do tratamento)

**Episódio 1:** ordem 36–36 (23:24–23:24 UTC), 1 execução(ões), software: Redis.

| Execução | Vazão | Lat. p50 | Lat. p99 | Memória | CPU |
|---|---|---|---|---|---|
| `0036-redis-get-p1-t1` | -11,0% | 7,9% | 73,3% | -0,3% | 0,0% |

**Episódio 2:** ordem 39–39 (23:26–23:26 UTC), 1 execução(ões), software: Redis.

| Execução | Vazão | Lat. p50 | Lat. p99 | Memória | CPU |
|---|---|---|---|---|---|
| `0039-redis-get-p16-t1` | -11,6% | 14,8% | 6,4% | 0,4% | 0,0% |

**Episódio 3:** ordem 57–57 (23:36–23:36 UTC), 1 execução(ões), software: Redis.

| Execução | Vazão | Lat. p50 | Lat. p99 | Memória | CPU |
|---|---|---|---|---|---|
| `0057-redis-set-p16-t1` | -11,2% | 6,5% | 20,7% | 0,1% | 0,4% |

**Episódio 4:** ordem 59–59 (23:38–23:38 UTC), 1 execução(ões), software: Valkey.

| Execução | Vazão | Lat. p50 | Lat. p99 | Memória | CPU |
|---|---|---|---|---|---|
| `0059-valkey-get-p1-t1` | -15,8% | 8,5% | 60,7% | -0,1% | 0,0% |

**Episódio 5:** ordem 63–63 (23:40–23:40 UTC), 1 execução(ões), software: Redis.

| Execução | Vazão | Lat. p50 | Lat. p99 | Memória | CPU |
|---|---|---|---|---|---|
| `0063-redis-set-p1-t1` | -12,8% | 9,5% | 36,8% | -0,3% | -0,1% |

## Sensibilidade: diferença Valkey × Redis sem as execuções sinalizadas

Diferença = (mediana Valkey − mediana Redis) / mediana Redis. Variação em pontos percentuais (p.p.).

| Métrica | Comando | Pipeline | Carga (ops/s) | Excluídas | Dif. todas (%) | Dif. sem sinalizadas (%) | Variação (p.p.) |
|---|---|---|---|---|---|---|---|
| M1 Vazão | GET | 1 | saturada | 2 | 1,3 | -0,1 | -1,4 |
| M1 Vazão | GET | 1 | 10000 | 0 | 0,2 | 0,2 | 0,0 |
| M1 Vazão | GET | 16 | saturada | 1 | -3,0 | -3,5 | -0,4 |
| M1 Vazão | SET | 1 | saturada | 1 | -14,3 | -14,6 | -0,3 |
| M1 Vazão | SET | 1 | 10000 | 0 | 0,2 | 0,2 | 0,0 |
| M1 Vazão | SET | 16 | saturada | 1 | -14,4 | -14,6 | -0,2 |
| M2 Latência p50 | GET | 1 | saturada | 2 | 0,0 | 0,6 | 0,6 |
| M2 Latência p50 | GET | 1 | 10000 | 0 | 7,7 | 7,7 | 0,0 |
| M2 Latência p50 | GET | 16 | saturada | 1 | 3,4 | 4,6 | 1,2 |
| M2 Latência p50 | SET | 1 | saturada | 1 | 11,2 | 11,9 | 0,7 |
| M2 Latência p50 | SET | 1 | 10000 | 0 | 2,6 | 2,6 | 0,0 |
| M2 Latência p50 | SET | 16 | saturada | 1 | 14,3 | 14,3 | 0,0 |
| M3 Latência p99 | GET | 1 | saturada | 2 | 17,6 | 12,4 | -5,2 |
| M3 Latência p99 | GET | 1 | 10000 | 0 | -12,3 | -12,3 | 0,0 |
| M3 Latência p99 | GET | 16 | saturada | 1 | 1,3 | 1,9 | 0,6 |
| M3 Latência p99 | SET | 1 | saturada | 1 | 53,7 | 70,6 | 16,9 |
| M3 Latência p99 | SET | 1 | 10000 | 0 | -0,4 | -0,4 | 0,0 |
| M3 Latência p99 | SET | 16 | saturada | 1 | 13,8 | 14,2 | 0,4 |
| M4 Memória | GET | 1 | saturada | 2 | -20,5 | -20,5 | -0,0 |
| M4 Memória | GET | 1 | 10000 | 0 | -20,3 | -20,3 | 0,0 |
| M4 Memória | GET | 16 | saturada | 1 | -20,0 | -19,9 | 0,1 |
| M4 Memória | SET | 1 | saturada | 1 | -20,3 | -20,3 | -0,0 |
| M4 Memória | SET | 1 | 10000 | 0 | -20,0 | -20,0 | 0,0 |
| M4 Memória | SET | 16 | saturada | 1 | -20,4 | -20,3 | 0,1 |
| M5 CPU | GET | 1 | saturada | 2 | 0,1 | 0,0 | -0,1 |
| M5 CPU | GET | 1 | 10000 | 0 | 5,4 | 5,4 | 0,0 |
| M5 CPU | GET | 16 | saturada | 1 | -0,1 | 0,0 | 0,1 |
| M5 CPU | SET | 1 | saturada | 1 | -0,2 | -0,3 | -0,1 |
| M5 CPU | SET | 1 | 10000 | 0 | -9,5 | -9,5 | 0,0 |
| M5 CPU | SET | 16 | saturada | 1 | -0,2 | -0,2 | 0,0 |
