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

### Valor de cada outlier e cercas do tratamento

Cercas de Tukey [Q1 - 1,5 IQR; Q3 + 1,5 IQR] calculadas entre as execucoes validas do mesmo tratamento. As execucoes continuam na analise.

| Execucao | Metrica | Valor | Mediana do tratamento | Cercas | Lado |
|---|---|---|---|---|---|
| `0036-redis-get-p1-t1` | ops_s | 59162.230 | 66500.430 | [62202.160; 72320.000] | abaixo |
| `0023-redis-get-p1-t1` | cpu_medio_pct | 100.796 | 100.680 | [100.646; 100.721] | acima |
| `0041-redis-get-p1-t1` | cpu_medio_pct | 100.235 | 100.680 | [100.646; 100.721] | abaixo |
| `0060-redis-get-p1-fixa-t1` | mem_rss_mib | 60.199 | 60.453 | [60.230; 60.699] | abaixo |
| `0029-redis-set-p1-t1` | ops_s | 69752.180 | 67050.640 | [64368.225; 69336.265] | acima |
| `0063-redis-set-p1-t1` | ops_s | 58478.620 | 67050.640 | [64368.225; 69336.265] | abaixo |
| `0029-redis-set-p1-t1` | lat_p50_ms | 2.463 | 2.703 | [2.551; 2.871] | abaixo |
| `0063-redis-set-p1-t1` | lat_p50_ms | 2.959 | 2.703 | [2.551; 2.871] | acima |
| `0029-redis-set-p1-t1` | cpu_medio_pct | 99.992 | 100.678 | [100.001; 101.412] | abaixo |
| `0037-redis-set-p1-fixa-t1` | lat_p50_ms | 1.439 | 0.623 | [0.467; 0.819] | acima |
| `0045-redis-set-p16-t1` | ops_s | 694963.290 | 568379.800 | [556166.305; 580297.625] | acima |
| `0057-redis-set-p16-t1` | ops_s | 504519.790 | 568379.800 | [556166.305; 580297.625] | abaixo |
| `0045-redis-set-p16-t1` | lat_p50_ms | 4.287 | 4.927 | [4.879; 5.007] | abaixo |
| `0057-redis-set-p16-t1` | lat_p50_ms | 5.247 | 4.927 | [4.879; 5.007] | acima |
| `0045-redis-set-p16-t1` | lat_p99_ms | 16.255 | 18.559 | [18.047; 19.071] | abaixo |
| `0057-redis-set-p16-t1` | lat_p99_ms | 22.399 | 18.559 | [18.047; 19.071] | acima |
| `0045-redis-set-p16-t1` | mem_rss_mib | 59.902 | 60.562 | [60.155; 60.939] | abaixo |
| `0057-redis-set-p16-t1` | cpu_medio_pct | 99.969 | 99.533 | [99.176; 99.933] | acima |
| `0062-redis-set-p16-t1` | cpu_medio_pct | 99.043 | 99.533 | [99.176; 99.933] | abaixo |
| `0026-valkey-get-p1-t1` | mem_rss_mib | 48.316 | 48.188 | [48.118; 48.230] | acima |
| `0051-valkey-get-p1-fixa-t1` | mem_rss_mib | 48.375 | 48.195 | [48.121; 48.308] | acima |
| `0051-valkey-get-p1-fixa-t1` | cpu_medio_pct | 26.643 | 22.444 | [18.377; 25.797] | acima |
| `0046-valkey-get-p16-t1` | ops_s | 532824.930 | 493497.620 | [476842.065; 506120.745] | acima |
| `0052-valkey-set-p1-fixa-t1` | ops_s | 9770.180 | 10005.300 | [9981.305; 10022.785] | abaixo |
| `0052-valkey-set-p1-fixa-t1` | lat_p50_ms | 0.839 | 0.639 | [0.607; 0.671] | acima |
| `0052-valkey-set-p1-fixa-t1` | lat_p99_ms | 28.287 | 16.127 | [14.527; 17.087] | acima |
| `0061-valkey-set-p1-fixa-t1` | lat_p99_ms | 14.015 | 16.127 | [14.527; 17.087] | abaixo |
| `0016-valkey-set-p1-fixa-t1` | mem_rss_mib | 48.207 | 48.273 | [48.261; 48.293] | abaixo |
| `0052-valkey-set-p1-fixa-t1` | mem_rss_mib | 48.500 | 48.273 | [48.261; 48.293] | acima |
| `0014-valkey-set-p16-t1` | lat_p99_ms | 19.071 | 21.119 | [19.455; 22.527] | abaixo |
