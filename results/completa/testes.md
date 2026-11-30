# Testes Redis × Valkey: coleta `completa`

Diferença = (mediana Valkey − mediana Redis) / mediana Redis, com IC 95% por *bootstrap* (10.000 reamostragens). Efeito positivo: Valkey maior. p Holm: ajustado por Holm-Bonferroni sobre toda a família de testes.

| Métrica | Comando | Pipeline | Carga | Med. Redis | Med. Valkey | Dif. (%) | IC 95% dif. (%) | Teste | p | p Holm | Efeito | Magnitude |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| M1 Vazão | GET | 1 | saturada | 66.500,43 | 67.389,88 | 1,3 | [-14,7; 13,9] | t de Welch | 0,7225 | 1,0000 | g de Hedges = -0,21 | pequeno |
| M1 Vazão | GET | 16 | saturada | 508.927,35 | 493.497,62 | -3,0 | [-5,6; 10,1] | t de Welch | 0,7172 | 1,0000 | g de Hedges = 0,22 | pequeno |
| M1 Vazão | SET | 1 | saturada | 67.050,64 | 57.445,03 | -14,3 | [-17,7; 6,4] | t de Welch | 0,2506 | 1,0000 | g de Hedges = -0,72 | médio |
| M1 Vazão | SET | 16 | saturada | 568.379,80 | 486.651,17 | -14,4 | [-30,0; -3,5] | t de Welch | 0,0691 | 0,8986 | g de Hedges = -1,30 | grande |
| M2 Latência p50 | GET | 1 | saturada | 2,64 | 2,64 | 0,0 | [-8,2; 11,2] | t de Welch | 0,7811 | 1,0000 | g de Hedges = 0,16 | desprezível |
| M2 Latência p50 | GET | 16 | saturada | 5,63 | 5,82 | 3,4 | [-9,9; 6,3] | t de Welch | 0,7650 | 1,0000 | g de Hedges = -0,18 | desprezível |
| M2 Latência p50 | SET | 1 | saturada | 2,70 | 3,01 | 11,2 | [-5,8; 22,1] | t de Welch | 0,2176 | 1,0000 | g de Hedges = 0,77 | médio |
| M2 Latência p50 | SET | 16 | saturada | 4,93 | 5,63 | 14,3 | [3,9; 31,4] | t de Welch | 0,0157 | 0,2193 | g de Hedges = 1,78 | grande |
| M3 Latência p99 | GET | 1 | saturada | 8,16 | 9,60 | 17,6 | [-36,6; 89,0] | t de Welch | 0,7767 | 1,0000 | g de Hedges = 0,17 | desprezível |
| M3 Latência p99 | GET | 16 | saturada | 20,09 | 20,35 | 1,3 | [-7,7; 7,1] | t de Welch | 0,7654 | 1,0000 | g de Hedges = -0,18 | desprezível |
| M3 Latência p99 | SET | 1 | saturada | 8,70 | 13,38 | 53,7 | [-14,8; 111,1] | t de Welch | 0,1094 | 1,0000 | g de Hedges = 1,04 | grande |
| M3 Latência p99 | SET | 16 | saturada | 18,56 | 21,12 | 13,8 | [-5,7; 29,9] | t de Welch | 0,1437 | 1,0000 | g de Hedges = 0,97 | grande |
| M4 Memória residente | GET | 1 | saturada | 60,59 | 48,19 | -20,5 | [-20,7; -20,2] | t de Welch | 0,0000 | 0,0000 | g de Hedges = -94,13 | grande |
| M4 Memória residente | GET | 16 | saturada | 61,27 | 49,00 | -20,0 | [-20,4; -19,6] | t de Welch | 0,0000 | 0,0000 | g de Hedges = -61,80 | grande |
| M4 Memória residente | SET | 1 | saturada | 60,43 | 48,17 | -20,3 | [-20,7; -20,1] | t de Welch | 0,0000 | 0,0000 | g de Hedges = -89,49 | grande |
| M4 Memória residente | SET | 16 | saturada | 60,56 | 48,22 | -20,4 | [-20,6; -19,5] | t de Welch | 0,0000 | 0,0000 | g de Hedges = -47,70 | grande |
| M5 CPU média | GET | 1 | 10.000 ops/s | 21,29 | 22,44 | 5,4 | [-6,1; 25,2] | t de Welch | 0,3006 | 1,0000 | g de Hedges = 0,66 | médio |
| M5 CPU média | SET | 1 | 10.000 ops/s | 25,18 | 22,77 | -9,5 | [-23,5; 17,8] | t de Welch | 0,6596 | 1,0000 | g de Hedges = -0,26 | pequeno |
