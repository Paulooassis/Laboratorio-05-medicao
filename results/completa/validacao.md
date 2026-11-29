# Validacao dos dados: coleta `completa`

| Item | Quantidade |
|---|---|
| Registros no CSV | 72 |
| Execucoes de aquecimento (descartadas por desenho) | 12 |
| Execucoes validas | 60 |
| Execucoes descartadas por problema | 0 |
| Outliers sinalizados (nao removidos) | 17 |

## Motivos de descarte

- V2 aquecimento: 12

## Execucoes validas por tratamento (esperado: 5)

| Software | Comando | Pipeline | Carga | Validas |
|---|---|---|---|---|
| Redis | GET | 1 | saturada | 5 |
| Redis | GET | 1 | 10000 ops/s | 5 |
| Redis | GET | 16 | saturada | 5 |
| Redis | SET | 1 | saturada | 5 |
| Redis | SET | 1 | 10000 ops/s | 5 |
| Redis | SET | 16 | saturada | 5 |
| Valkey | GET | 1 | saturada | 5 |
| Valkey | GET | 1 | 10000 ops/s | 5 |
| Valkey | GET | 16 | saturada | 5 |
| Valkey | SET | 1 | saturada | 5 |
| Valkey | SET | 1 | 10000 ops/s | 5 |
| Valkey | SET | 16 | saturada | 5 |

## Execucoes descartadas por problema (exceto aquecimento)

Nenhuma.

## Outliers sinalizados

| Execucao | Metricas |
|---|---|
| `0014-valkey-set-p16-t1` | lat_p99_ms |
| `0016-valkey-set-p1-fixa-t1` | mem_rss_mib |
| `0023-redis-get-p1-t1` | cpu_medio_pct |
| `0026-valkey-get-p1-t1` | mem_rss_mib |
| `0029-redis-set-p1-t1` | ops_s lat_p50_ms cpu_medio_pct |
| `0036-redis-get-p1-t1` | ops_s |
| `0037-redis-set-p1-fixa-t1` | lat_p50_ms |
| `0041-redis-get-p1-t1` | cpu_medio_pct |
| `0045-redis-set-p16-t1` | ops_s lat_p50_ms lat_p99_ms mem_rss_mib |
| `0046-valkey-get-p16-t1` | ops_s |
| `0051-valkey-get-p1-fixa-t1` | mem_rss_mib cpu_medio_pct |
| `0052-valkey-set-p1-fixa-t1` | ops_s lat_p50_ms lat_p99_ms mem_rss_mib |
| `0057-redis-set-p16-t1` | ops_s lat_p50_ms lat_p99_ms cpu_medio_pct |
| `0060-redis-get-p1-fixa-t1` | mem_rss_mib |
| `0061-valkey-set-p1-fixa-t1` | lat_p99_ms |
| `0062-redis-set-p16-t1` | cpu_medio_pct |
| `0063-redis-set-p1-t1` | ops_s lat_p50_ms |
