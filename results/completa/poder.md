# Simulação de poder e erro tipo I: coleta `completa`

Mann-Whitney U bilateral, dados log-normais com o maior CV observado entre Redis e Valkey, 2000 réplicas por cenário, efeito = 5% na mediana. α corrigido = 0,05 / 18 = 0,0028 (pior caso do Holm).

## Erro tipo I (H0 verdadeira, n = 50, α = 0,05)

Taxa de rejeição: mínima 0.038, média 0.049, máxima 0.060 (esperado ≈ 0,05).

## Poder para detectar 5% de diferença

Alvo = entra na decisão do n (H-1, H-2, H-4 e H-5; ver docs/05, D3).

| Métrica | Comando | Pipeline | Carga | Alvo | CV (%) | Poder n=50 (α=0,05) | Poder n=50 (α=0,0028) | Menor n com poder ≥ 0,8 (α=0,0028) |
|---|---|---|---|---|---|---|---|---|
| M1 Vazão | GET | 1 | saturada | sim | 8.93 | 0.75 | 0.33 | > 100 |
| M2 Latência p50 | GET | 1 | saturada | sim | 5.37 | 0.99 | 0.90 | 40 |
| M3 Latência p99 | GET | 1 | saturada | não | 30.20 | 0.12 | 0.01 | > 100 |
| M4 Memória | GET | 1 | saturada | sim | 0.25 | 1.00 | 1.00 | 10 |
| M5 CPU | GET | 1 | 10000 ops/s | sim | 10.86 | 0.59 | 0.18 | > 100 |
| M1 Vazão | GET | 16 | saturada | sim | 6.05 | 0.96 | 0.79 | 60 |
| M2 Latência p50 | GET | 16 | saturada | sim | 7.18 | 0.90 | 0.60 | 80 |
| M3 Latência p99 | GET | 16 | saturada | não | 5.24 | 0.99 | 0.92 | 40 |
| M4 Memória | GET | 16 | saturada | sim | 0.36 | 1.00 | 1.00 | 10 |
| M1 Vazão | SET | 1 | saturada | sim | 11.07 | 0.57 | 0.20 | > 100 |
| M2 Latência p50 | SET | 1 | saturada | sim | 7.84 | 0.84 | 0.49 | 100 |
| M3 Latência p99 | SET | 1 | saturada | não | 25.29 | 0.14 | 0.02 | > 100 |
| M4 Memória | SET | 1 | saturada | sim | 0.28 | 1.00 | 1.00 | 10 |
| M5 CPU | SET | 1 | 10000 ops/s | sim | 14.63 | 0.36 | 0.07 | > 100 |
| M1 Vazão | SET | 16 | saturada | sim | 11.97 | 0.49 | 0.14 | > 100 |
| M2 Latência p50 | SET | 16 | saturada | sim | 7.23 | 0.90 | 0.60 | 80 |
| M3 Latência p99 | SET | 16 | saturada | não | 11.74 | 0.53 | 0.16 | > 100 |
| M4 Memória | SET | 16 | saturada | sim | 0.53 | 1.00 | 1.00 | 10 |

## Cenários: poder × CV (α = 0,0028, efeito 5%)

| CV (%) | n=5 | n=10 | n=15 | n=20 | n=30 | n=40 | n=50 | n=60 | n=80 | n=100 |
|---|---|---|---|---|---|---|---|---|---|---|
| 2 | 0.00 | 0.88 | 1.00 | 1.00 | 1.00 | 1.00 | 1.00 | 1.00 | 1.00 | 1.00 |
| 3 | 0.00 | 0.41 | 0.80 | 0.95 | 1.00 | 1.00 | 1.00 | 1.00 | 1.00 | 1.00 |
| 4 | 0.00 | 0.16 | 0.44 | 0.67 | 0.91 | 0.98 | 1.00 | 1.00 | 1.00 | 1.00 |
| 5 | 0.00 | 0.08 | 0.22 | 0.39 | 0.71 | 0.87 | 0.94 | 0.98 | 1.00 | 1.00 |
| 6 | 0.00 | 0.03 | 0.12 | 0.21 | 0.47 | 0.66 | 0.81 | 0.91 | 0.97 | 0.99 |
| 8 | 0.00 | 0.02 | 0.06 | 0.09 | 0.23 | 0.34 | 0.45 | 0.56 | 0.76 | 0.87 |
| 10 | 0.00 | 0.01 | 0.03 | 0.04 | 0.09 | 0.17 | 0.24 | 0.33 | 0.49 | 0.62 |

Com n = 50, o poder fica ≥ 0,8 até CV = 6%.

## Decisão

**REPROVADO:** 9 combinação(ões) alvo ficam com poder < 0,8 em n = 50 (α corrigido). Não aumentar o n além do orçamento: corrigir o ambiente (docs/05, D1) e repetir o mini-piloto.
- M1 Vazão, GET p=1 saturada (CV 8.9%): poder 0.33
- M5 CPU, GET p=1 10000 ops/s (CV 10.9%): poder 0.18
- M1 Vazão, GET p=16 saturada (CV 6.1%): poder 0.79
- M2 Latência p50, GET p=16 saturada (CV 7.2%): poder 0.60
- M1 Vazão, SET p=1 saturada (CV 11.1%): poder 0.20
- M2 Latência p50, SET p=1 saturada (CV 7.8%): poder 0.49
- M5 CPU, SET p=1 10000 ops/s (CV 14.6%): poder 0.07
- M1 Vazão, SET p=16 saturada (CV 12.0%): poder 0.14
- M2 Latência p50, SET p=16 saturada (CV 7.2%): poder 0.60

Fora do alvo, com poder < 0,8 (testadas, mas uma não rejeição não é evidência de igualdade):
- M3 Latência p99, GET p=1 saturada (CV 30.2%): poder 0.01
- M3 Latência p99, SET p=1 saturada (CV 25.3%): poder 0.02
- M3 Latência p99, SET p=16 saturada (CV 11.7%): poder 0.16
