# Notatki na egzamin — Uczenie Maszynowe 2025/2026

Te notatki pokrywają **dokładnie** zakres z `exam-scope-2026.md` i opierają się na 14 wykładach.
Język jest celowo prosty, ale bez nadmiernych uproszczeń. Wzory są oznaczone `$...$`.

## Jak korzystać
Każdy plik to jeden blok tematyczny z zakresu. Na końcu (`11-zadania-przykladowe.md`)
masz rozpisane krok po kroku rozwiązania typowych zadań obliczeniowych — w stylu egzaminów z lat 2021/22 i 2022/23.

## Spis plików

| Plik | Temat (z zakresu egzaminu) |
| --- | --- |
| `01-dane-i-ocena.md` | Zbiory danych • Metody oceny (metryki, przeuczenie/niedouczenie, entropia krzyżowa) |
| `02-charakterystyki-modeli.md` | Charakterystyki modeli: regresja, KNN, SVM, drzewa, K-Means, DBSCAN; parametryczne/nieparametryczne, regularyzacja, nieliniowość, hiperparametry |
| `03-metody-zespolowe.md` | Metody zespołowe (voting, bagging, pasting, random forest, boosting, stacking) |
| `04-redukcja-wymiarow.md` | Redukcja wymiarów (PCA, LLE, projekcja, rozmaitość) |
| `05-sieci-neuronowe-i-pytorch.md` | Podstawy sieci neuronowych + podstawy PyTorch |
| `06-uczenie-sieci.md` | Uczenie sieci (gradienty, inicjalizacja, aktywacje, optymalizatory, harmonogram LR) |
| `07-sieci-konwolucyjne.md` | Sieci konwolucyjne (CNN), padding/stride, pooling, transfer learning, lokalizacja |
| `08-sieci-rekurencyjne.md` | Sieci rekurencyjne (RNN, LSTM, GRU, szeregi czasowe, typy seq2seq) |
| `09-przetwarzanie-tekstu.md` | NLP: tokenizacja, osadzenia, generowanie/analiza tekstu, uwaga, encoder-decoder |
| `10-transformery.md` | Architektura transformerów, encoder/decoder-only, czatboty |
| `11-zadania-przykladowe.md` | Rozwiązane przykłady obliczeniowe |

---

## Ściąga ze wzorów (najważniejsze)

**Metryki klasyfikacji** (z macierzy pomyłek TP, TN, FP, FN):
- Dokładność (accuracy) $= \dfrac{TP+TN}{TP+TN+FP+FN}$
- Precyzja (precision) $= \dfrac{TP}{TP+FP}$
- Czułość (recall) $= \dfrac{TP}{TP+FN}$
- $F_1 = \dfrac{2}{\frac{1}{precision}+\frac{1}{recall}} = \dfrac{2\cdot precision\cdot recall}{precision+recall}$

**Metryki regresji:**
- $MSE = \dfrac{1}{m}\sum_{i=1}^{m}(\hat{y}_i - y_i)^2$
- $RMSE = \sqrt{MSE}$

**Liczba parametrów warstwy gęstej** (z `wejście` neuronów do `n` neuronów):
$$\text{params} = \text{wejście}\times n + n \quad(\text{wagi} + \text{bias})$$

**Rozmiar wyjścia warstwy konwolucyjnej** (jeden wymiar, wejście $W$, filtr $F$, krok $S$):
- padding VALID: $\left\lfloor \dfrac{W-F}{S}\right\rfloor + 1$
- padding SAME: $\left\lceil \dfrac{W}{S}\right\rceil$ (przy $S=1$ rozmiar się nie zmienia)

**Liczba parametrów prostej warstwy rekurencyjnej** (SimpleRNN, $n_h$ neuronów, $n_x$ cech):
$$\text{params} = n_h\cdot n_x + n_h\cdot n_h + n_h$$

**Gini (nieczystość węzła drzewa):** $G = 1 - \sum_{k} p_k^2$

**Wskaźnik sylwetkowy (silhouette):** $s = \dfrac{b-a}{\max(a,b)}$, gdzie $a$ = śr. odległość wewnątrz grupy, $b$ = śr. odległość do najbliższej obcej grupy.

**Uwaga (scaled dot-product attention):**
$$\text{Attention}(Q,K,V)=\text{softmax}\!\left(\frac{QK^\top}{\sqrt{d_k}}\right)V$$
