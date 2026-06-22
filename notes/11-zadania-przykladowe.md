# 11 — Zadania przykładowe (rozwiązane krok po kroku)

Poniżej typowe zadania obliczeniowe w stylu egzaminów z lat poprzednich, z pełnym tokiem rozumowania. Najpierw **schemat metody**, potem przykład.

---

## Zadanie A — K-Means: środki centroidów po 1. iteracji

**Schemat:** (1) przypisz każdy punkt do bliższego centroidu (porównaj odległości); (2) nowy centroid = **średnia** punktów w jego grupie.

**Przykład.** Dane $X = [8, 1, 7, 9, 3, 9]^T$, $k=2$, początkowe centroidy $c_1=0$, $c_2=3$. Wylicz centroidy po 1. iteracji.

Krok 1 — przypisanie (porównujemy $|x-0|$ i $|x-3|$):

| $x$ | $\lvert x-0\rvert$ | $\lvert x-3\rvert$ | bliżej |
|---|---|---|---|
| 8 | 8 | 5 | $c_2$ |
| 1 | 1 | 2 | $c_1$ |
| 7 | 7 | 4 | $c_2$ |
| 9 | 9 | 6 | $c_2$ |
| 3 | 3 | 0 | $c_2$ |
| 9 | 9 | 6 | $c_2$ |

Grupa $c_1=\{1\}$, grupa $c_2=\{8,7,9,3,9\}$.

Krok 2 — nowe średnie:
- $c_1 = 1/1 = \mathbf{1.00}$
- $c_2 = (8+7+9+3+9)/5 = 36/5 = \mathbf{7.20}$

**Wynik: $[1.00,\ 7.20]$.**

> **Pułapka (pusty klaster):** dla $X=[6,8,5,3,4,7]$ i centroidów $[0,3]$ *wszystkie* punkty trafiają do $c_2$ (każdy bliżej 3 niż 0). Wtedy $c_2=(6+8+5+3+4+7)/6=33/6=5.5$, a $c_1$ zostaje pusty (konwencja: pozostaje 0 lub jest reinicjowany). Zawsze najpierw sprawdź przypisania!

---

## Zadanie B — Liczba trenowalnych parametrów warstw gęstych

**Schemat:** warstwa od `we` neuronów do `n` neuronów ma $\text{params} = we\cdot n + n$ (wagi + biasy). Liczbą wejść kolejnej warstwy jest liczba neuronów poprzedniej.

**Przykład.** Warstwa wejściowa: 8 neuronów. Kolejne warstwy gęste: 31, 19, 42, 35.

| Warstwa | we → n | wagi $we\cdot n$ | biasy $n$ | parametry |
|---|---|---|---|---|
| 1 | 8 → 31 | 248 | 31 | **279** |
| 2 | 31 → 19 | 589 | 19 | **608** |
| 3 | 19 → 42 | 798 | 42 | **840** |
| 4 | 42 → 35 | 1470 | 35 | **1505** |

**Suma:** $279+608+840+1505 = \mathbf{3232}$.

---

## Zadanie C — Przejście w przód (forward pass) przez sieć

**Schemat:** dla każdej warstwy policz $z = \sum_i x_i w_i$ (+ bias, jeśli jest), zastosuj funkcję aktywacji. Uwaga na konwencję wag (kolumny = neurony, wiersze = połączenia z wejściami).

**Przykład.** Sieć: wejście 3 neurony → warstwa ukryta 3 neurony (ReLU) → wyjście 1 neuron (liniowe). Wagi ukryte (kolumna = neuron ukryty, wiersz = wejście):
$$w_h=\begin{bmatrix}0.36 & 0.63 & -1.00\\ 0.10 & 0.72 & 0.10\\ 0.65 & 0.16 & -0.77\end{bmatrix},\quad w_o=\begin{bmatrix}-0.58\\ 0.22\\ 0.59\end{bmatrix}$$
Wejście $x=[0,\,0,\,1]$.

Krok 1 — sumy ważone warstwy ukrytej ($z_j = \sum_i x_i\, w_h[i][j]$):
- neuron 1: $0\cdot0.36 + 0\cdot0.10 + 1\cdot0.65 = 0.65$
- neuron 2: $0\cdot0.63 + 0\cdot0.72 + 1\cdot0.16 = 0.16$
- neuron 3: $0\cdot(-1.00) + 0\cdot0.10 + 1\cdot(-0.77) = -0.77$

Krok 2 — ReLU ($\max(0,z)$): $h = [0.65,\ 0.16,\ \mathbf{0}]$ (bo $-0.77<0$).

Krok 3 — neuron wyjściowy (liniowy):
$$\text{out} = 0.65\cdot(-0.58) + 0.16\cdot0.22 + 0\cdot0.59 = -0.377 + 0.0352 + 0 = \mathbf{-0.3418}$$

**Wynik: $-0.3418$.**

---

## Zadanie D — KNN (regresja), k=3

**Schemat:** policz odległości od zapytania do wszystkich punktów; weź $k$ najbliższych; wynik = średnia ich $y$ (regresja) lub etykieta większościowa (klasyfikacja).

**Przykład.** $X=[0.39,0.12,0.73,0.03,0.69,0.24]$, $y=[0.30,0.09,0.96,0.84,0.97,0.98]$. Przewidź $y$ dla $x=0.16$, $k=3$.

Odległości $|0.16-x_i|$: 0.39→0.23, 0.12→**0.04**, 0.73→0.57, 0.03→**0.13**, 0.69→0.53, 0.24→**0.08**.

3 najbliższe: 0.12 (0.04), 0.24 (0.08), 0.03 (0.13) → ich $y$: 0.09, 0.98, 0.84.
$$\hat{y} = (0.09 + 0.98 + 0.84)/3 = 1.91/3 \approx \mathbf{0.64}$$

> **Remis odległości:** gdyby dwa punkty były równo odległe (jak dla $x=0.21$, gdzie 0.39 i 0.03 mają tę samą odległość 0.18), wynik zależy od tego, który wybierzemy — stąd na egzaminie bywają dwie poprawne odpowiedzi (np. 0.46 lub 0.64).

---

## Zadanie E — Mapa cech z konwolucji 2D (padding SAME, stride 1)

**Schemat:** nakładaj filtr na każdą pozycję; mnóż element po elemencie i sumuj. Padding SAME = otocz obraz zerami tak, by wynik miał ten sam rozmiar.

**Przykład.** Obraz $I$ (5×5) i filtr $F$ (poziomy), stride=1, padding=SAME:
$$I=\begin{bmatrix}0&1&0&1&0\\1&0&0&0&1\\1&0&1&0&1\\1&1&0&1&0\\0&1&0&0&0\end{bmatrix},\quad F=\begin{bmatrix}0&0&0\\1&1&1\\0&0&0\end{bmatrix}$$

Filtr $F$ ma jedynki tylko w środkowym wierszu → wyjście $[i][j] = I[i][j-1]+I[i][j]+I[i][j+1]$ (suma piksela i jego lewego/prawego sąsiada; brzegi traktujemy jako 0).

Wiersz po wierszu (od lewej do prawej, brzeg = 0):
- wiersz 0 `0 1 0 1 0` → $[0{+}0{+}1,\ 0{+}1{+}0,\ 1{+}0{+}1,\ 0{+}1{+}0,\ 1{+}0{+}0] = [1,1,2,1,1]$
- wiersz 1 `1 0 0 0 1` → $[1,1,0,1,1]$
- wiersz 2 `1 0 1 0 1` → $[1,2,1,2,1]$
- wiersz 3 `1 1 0 1 0` → $[2,2,2,1,1]$
- wiersz 4 `0 1 0 0 0` → $[1,1,1,0,0]$

**Mapa cech:**
$$\begin{bmatrix}1&1&2&1&1\\1&1&0&1&1\\1&2&1&2&1\\2&2&2&1&1\\1&1&1&0&0\end{bmatrix}$$

> Filtr $[1,1,1]$ w środkowym wierszu działa jak **rozmycie poziome** — sumuje sąsiadów w poziomie.

---

## Zadanie F — Rozmiar wyjścia warstwy konwolucyjnej (padding/stride)

**Schemat (jeden wymiar):** VALID: $\lfloor (W-F)/S\rfloor + 1$. SAME przy $S>1$: $\lceil W/S\rceil$. Liczba map cech = liczba filtrów. Pooling liczymy tym samym wzorem (filtr = rozmiar okna, krok zwykle = rozmiar okna).

**Przykład.** Obraz $1024\times1024$, 1 kanał. Sieć:
```python
tf.keras.layers.Conv2D(64, (5,5), input_shape=(1024,1024,1),
                       padding='VALID', strides=(2,2)),
tf.keras.layers.MaxPooling2D((1,1))
```
Jaki kształt wyjścia?

Krok 1 — Conv2D, VALID, $W=1024$, $F=5$, $S=2$:
$$\left\lfloor \frac{1024-5}{2}\right\rfloor + 1 = \left\lfloor \frac{1019}{2}\right\rfloor + 1 = 509 + 1 = 510$$
Filtrów 64 → wyjście **$510\times510\times64$**.

Krok 2 — MaxPooling2D z oknem $(1,1)$, krok $1$: $\lfloor (510-1)/1\rfloor + 1 = 510$. Bez zmiany.

**Wynik: 64 mapy cech o rozmiarze $510\times510$ (kształt $510\times510\times64$).**

---

## Zadanie G — Metryki z macierzy pomyłek

**Schemat:** odczytaj TP, TN, FP, FN, podstaw do wzorów.

**Przykład.** $c_m=\begin{bmatrix}73 & 50\\ 32 & 34\end{bmatrix}$ (układ scikit: wiersze = klasa rzeczywista, kolumny = przewidziana; lewy-górny = TN).

Tu: TN=73, FP=50, FN=32, TP=34.

$$\text{accuracy} = \frac{TP+TN}{\text{suma}} = \frac{34+73}{73+50+32+34} = \frac{107}{189} \approx \mathbf{0.566}$$

Dodatkowo (warto umieć):
- precyzja $= \frac{TP}{TP+FP} = \frac{34}{34+50} = \frac{34}{84} \approx 0.405$
- czułość $= \frac{TP}{TP+FN} = \frac{34}{34+32} = \frac{34}{66} \approx 0.515$
- $F_1 = \frac{2\cdot0.405\cdot0.515}{0.405+0.515} \approx 0.453$

---

## Zadanie H — Decyzja metody zespołowej (Soft Voting)

**Schemat (binarne):** Soft Voting **uśrednia prawdopodobieństwa** klasy pozytywnej. Jeśli średnia $\ge 0.5$ → klasa pozytywna (1), inaczej negatywna (0). (Hard Voting brałby dominantę etykiet po progu 0.5.)

**Przykład.** 8 klasyfikatorów binarnych, prawdopodobieństwa klasy pozytywnej:
$$[0.46,\ 0.61,\ 0.52,\ 0.37,\ 0.48,\ 0.01,\ 0.81,\ 0.74]$$

Suma $= 4.00$. Średnia $P(\text{poz}) = 4.00/8 = 0.50$; zatem $P(\text{neg}) = 0.50$.

**Wynik: dokładny remis (0.50 vs 0.50).** Przy konwencji „$\ge 0.5$ → klasa pozytywna" decyzja to **klasa pozytywna (1)**, ale warto zaznaczyć, że to przypadek graniczny.

> Dla porównania **Hard Voting**: progujemy każde $p$ po 0.5 → etykiety $[0,1,1,0,0,0,1,1]$ = cztery „1" i cztery „0" → też remis (rozstrzyga konwencja).

---

## Zadanie I — Parametry i mnożenia w warstwie SimpleRNN

**Schemat:** dla `SimpleRNN` z $n_h$ neuronami i $n_x$ cechami:
$$\text{params} = n_h\cdot n_x + n_h\cdot n_h + n_h$$
(wagi wejścia + wagi stanu + biasy; długość sekwencji **nie wpływa** — wagi współdzielone w czasie).

**Przykład.** `SimpleRNN`, 7 neuronów, wejście = sekwencje 4-elementowe o 4 cechach. Czyli $n_h=7$, $n_x=4$, długość sekwencji $T=4$.

**Liczba parametrów trenowalnych:**
$$7\cdot4 + 7\cdot7 + 7 = 28 + 49 + 7 = \mathbf{84}$$

**Liczba „niezerowych" mnożeń (gdzie żaden czynnik nie jest z definicji zerem):**
W każdym kroku liczymy $W_x\,x_t$ ($n_h\cdot n_x = 28$ mnożeń) oraz $W_h\,h_{t-1}$ ($n_h\cdot n_h = 49$ mnożeń). Bias jest *dodawany*, nie mnożony — nie liczymy.
- **Krok $t=1$:** stan początkowy $h_0 = \mathbf{0}$ (z definicji zera) → 49 mnożeń $W_h h_0$ ma czynnik zerowy → **nie liczą się**. Zostaje tylko $28$.
- **Kroki $t=2,3,4$:** $h_{t-1}$ jest już niezerowe → $28 + 49 = 77$ każdy.

$$\text{razem} = 28 + 77 + 77 + 77 = 28 + 3\cdot77 = \mathbf{259}$$

**Wynik: 84 parametry trenowalne, 259 niezerowych mnożeń.**

---

## Zadanie J — Rozpoznawanie regresorów z wykresów

**Schemat:** dopasuj kształt linii modelu do znanych regresorów i oceń parametryczność (dane = punkty, odpowiedź modelu = linia).

| Kształt na wykresie | Regresor | Parametryczny? |
|---|---|---|
| prosta linia | **regresja liniowa** | parametryczny |
| gładka krzywa (parabola itp.) | **regresja wielomianowa** | parametryczny |
| linia „schodkowa" (poziome odcinki) | **drzewo decyzyjne** (regresja) | nieparametryczny |
| linia poszarpana, lokalnie uśredniająca punkty | **KNN** (regresja) | nieparametryczny |

> **Wskazówka:** schodki o **stałych poziomach** = drzewo; „poszarpana" linia gęsto reagująca na sąsiednie punkty = KNN; gładka jednolita krzywa = model wielomianowy/liniowy.

---

## Zadanie K — Znajdź i popraw błędy w kodzie sieci

**Schemat:** sprawdź zgodność: (1) kształt wejścia z danymi, (2) warstwę wyjściową z zadaniem (liczba neuronów + aktywacja), (3) funkcję straty z typem zadania (regresja vs klasyfikacja).

**Przykład.** Problem **regresji**: cechy to macierz $27\times27$, etykiety to wektor **7** dowolnych wartości. Kod (3 błędy):
```python
from tensorflow import keras
model = keras.Sequential([
    keras.layers.Input(shape=[22, 22]),                 # BŁĄD 1
    keras.layers.Flatten(),
    keras.layers.Dense(100, activation="relu"),
    keras.layers.Dense(100, activation="relu"),
    keras.layers.Dense(3, activation="none")            # BŁĄD 2
])
model.compile(loss="sparse_categorical_crossentropy",   # BŁĄD 3
              optimizer="sgd")
```

**Poprawki:**
1. **Kształt wejścia** musi pasować do danych $27\times27$: `Input(shape=[27, 27])` (nie `[22,22]`).
2. **Warstwa wyjściowa** dla regresji z 7 wartościami: **7 neuronów** i aktywacja **liniowa** (brak): `Dense(7)` (czyli `activation=None`/`"linear"`, a nie `Dense(3, activation="none")` — `"none"` to w ogóle błędna nazwa).
3. **Funkcja straty** dla regresji to **`"mse"`** (błąd średniokwadratowy), a nie `sparse_categorical_crossentropy` (to dla klasyfikacji).

**Poprawiony kod:**
```python
model = keras.Sequential([
    keras.layers.Input(shape=[27, 27]),
    keras.layers.Flatten(),
    keras.layers.Dense(100, activation="relu"),
    keras.layers.Dense(100, activation="relu"),
    keras.layers.Dense(7)                 # 7 wyjść, aktywacja liniowa
])
model.compile(loss="mse", optimizer="sgd")
```
> Uwaga: liczba neuronów w warstwach ukrytych (100, 100) i wybór sieci gęstej są poprawne — błędy dotyczą wejścia, wyjścia i straty.

---

## Zadanie L — Nieczystość Giniego w węźle drzewa

**Schemat:** $G = 1 - \sum_k p_k^2$, gdzie $p_k$ = odsetek instancji klasy $k$ w węźle.

**Przykład.** Węzeł zawiera 54 instancje: 0 z klasy „setosa", 49 z „versicolor", 5 z „virginica".
$$G = 1 - \left(\tfrac{0}{54}\right)^2 - \left(\tfrac{49}{54}\right)^2 - \left(\tfrac{5}{54}\right)^2 = 1 - 0 - 0.823 - 0.0086 \approx \mathbf{0.168}$$
Im bliżej 0, tym węzeł czystszy (jedna klasa dominuje). Prawdopodobieństwo klasy „versicolor" w tym węźle: $49/54 \approx 0.907$.

---

## Zadanie M — Inercja i wskaźnik sylwetkowy (K-Means)

**Inercja** = suma kwadratów odległości instancji od ich centroidów (mniejsza = ciaśniejsze klastry). Sama maleje z liczbą klastrów → szukamy „łokcia".

**Silhouette:** $s = \dfrac{b - a}{\max(a, b)}$, gdzie $a$ = śr. odległość punktu do innych w jego grupie, $b$ = śr. odległość do najbliższej obcej grupy. Wynik w $[-1,1]$; bliżej 1 = punkt dobrze dopasowany do swojego klastra; uśredniamy po całym zbiorze, by ocenić liczbę klastrów.
