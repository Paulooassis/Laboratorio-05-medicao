# Interação software × pipeline: coleta `completa`

H-6: a diferença Valkey − Redis na vazão (M1) **não depende** do *pipeline* (H0). M2 e M3 são exploratórias. Só carga saturada.

Diferença = (mediana Valkey − mediana Redis) / mediana Redis, em %, com IC 95% por *bootstrap*. Diferença das diferenças = pipeline alto − pipeline baixo, em pontos percentuais (p.p.). Método: ANOVA 2×2 tipo III se os resíduos forem normais (Shapiro-Wilk), senão ART ANOVA. p ajustado por Holm dentro de cada métrica (GET e SET).

| Métrica | Hipótese | Comando | Dif. p=1 (%) | Dif. p=16 (%) | Dif. das dif. (p.p.) | Método | F | p | p Holm | η²p | Conclusão |
|---|---|---|---|---|---|---|---|---|---|---|---|
| M1 Vazão | H-6 | GET | 1,3 [-14,7; 13,9] | -3,0 [-5,6; 10,1] | -4,4 [-16,6; 18,2] | ANOVA 2×2 | F(1, 16) = 0,20 | 0,6639 | 0,6639 | 0,012 (pequeno) | sem evidência de interação; inconclusivo (IC passa de ±5 p.p.) |
| M1 Vazão | H-6 | SET | -14,3 [-17,7; 6,4] | -14,4 [-30,0; -3,5] | -0,1 [-27,9; 12,3] | ART ANOVA | F(1, 16) = 9,97 | 0,0061 | 0,0122 | 0,384 (grande) | interação significativa; relevância incerta (estimativa < 5 p.p., IC passa de ±5 p.p.) |
| M2 Latência p50 | exploratória | GET | 0,0 [-8,2; 11,2] | 3,4 [-9,9; 6,3] | 3,4 [-14,5; 11,8] | ANOVA 2×2 | F(1, 16) = 0,16 | 0,6921 | 0,6921 | 0,010 (pequeno) | sem evidência de interação; inconclusivo (IC passa de ±5 p.p.) |
| M2 Latência p50 | exploratória | SET | 11,2 [-5,8; 22,1] | 14,3 [3,9; 31,4] | 3,0 [-9,8; 23,4] | ANOVA 2×2 | F(1, 16) = 3,53 | 0,0788 | 0,1576 | 0,181 (grande) | sem evidência de interação; inconclusivo (IC passa de ±5 p.p.) |
| M3 Latência p99 | exploratória | GET | 17,6 [-36,6; 89,0] | 1,3 [-7,7; 7,1] | -16,4 [-90,8; 37,3] | ANOVA 2×2 | F(1, 16) = 0,14 | 0,7103 | 1,0000 | 0,009 (desprezível) | sem evidência de interação; inconclusivo (IC passa de ±5 p.p.) |
| M3 Latência p99 | exploratória | SET | 53,7 [-14,8; 111,1] | 13,8 [-5,7; 29,9] | -39,9 [-98,6; 28,6] | ANOVA 2×2 | F(1, 16) = 0,30 | 0,5897 | 1,0000 | 0,019 (pequeno) | sem evidência de interação; inconclusivo (IC passa de ±5 p.p.) |

## Decisão sobre H-6

- **GET:** não se rejeita H0 (p Holm = 0,6639, η²p = 0,012). A diferença Valkey − Redis vai de 1,3% (p=1) para -3,0% (p=16): sem evidência de interação; inconclusivo (IC passa de ±5 p.p.).
- **SET:** rejeita-se H0 (p Holm = 0,0122, η²p = 0,384). A diferença Valkey − Redis vai de -14,3% (p=1) para -14,4% (p=16): interação significativa; relevância incerta (estimativa < 5 p.p., IC passa de ±5 p.p.).

Não rejeitar H0 não prova que não há interação: veja o IC da diferença das diferenças. Se ele ficar inteiro dentro de ±5 p.p., uma interação relevante é improvável.
