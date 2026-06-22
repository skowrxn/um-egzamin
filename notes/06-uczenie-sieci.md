# 06 — Uczenie sieci

Zakres egzaminu: **problemy propagacji wstecznej, rola hiperparametrów, inicjacja wag, funkcje aktywacji (sigmoid, ReLU, leaky ReLU, ELU), modyfikacje przyspieszające algorytmy gradientowe, harmonogramowanie kroku uczenia.**

## 1. Problemy w propagacji wstecznej

### Znikające i eksplodujące gradienty
Przy propagacji gradientów od warstw wyższych do niższych mogą one:
- **znikać (vanishing gradients):** stają się coraz mniejsze → niższe warstwy prawie się nie uczą,
- **eksplodować (exploding gradients):** rosną nadmiernie → uczenie się rozjeżdża.

To główny powód, dla którego głębokie sieci długo były trudne do trenowania.

### Inne typowe problemy
- **Umierające neurony ReLU** (patrz aktywacje),
- zła **inicjalizacja wag**,
- zły **learning rate** (za mały → wolno; za duży → przeskakuje minimum lub się rozbiega),
- niewyskalowane cechy (asymetryczna funkcja celu).

## 2. Inicjalizacja wag różnymi rozkładami
Glorot i He zaproponowali, by **wariancja wejść każdej warstwy ≈ wariancja jej wyjść** — to stabilizuje gradienty. Wagi losujemy z rozkładu normalnego o $\mu=0$ i odpowiedniej wariancji:

| Metoda | Dla funkcji aktywacji | Wariancja $\sigma^2$ |
| --- | --- | --- |
| **Xavier Glorot** | brak, tanh, sigmoid, softmax | $1/\text{fan}_{avg}$ |
| **Kaiming He** | ReLU i pochodne | $2/\text{fan}_{in}$ |
| **Yann LeCun** | SELU | $1/\text{fan}_{in}$ |

gdzie $\text{fan}_{in}$ = liczba wejść, $\text{fan}_{avg}$ = średnia z wejść i wyjść.
- W PyTorch domyślnie `nn.Linear` używa inicjalizacji Kaiminga (przeskalowanej), bias losowy — można poprawić ręcznie lub funkcjami `nn.init.kaiming_uniform_`, `nn.init.zeros_`.

## 3. Funkcje aktywacji
Wprowadzają nieliniowość. Najważniejsze:

- **Sigmoid:** $\sigma(z)=\frac{1}{1+e^{-z}}$, wynik w (0,1). Wada: **nasyca się** (saturacja) dla dużych |z| → znikające gradienty; dlatego rzadko w warstwach ukrytych głębokich sieci (ale OK na wyjściu klasyfikacji binarnej).
- **ReLU:** $\text{ReLU}(z)=\max(0,z)$. Szybka, nie nasyca się dla dodatnich $z$. **Wada — umierające neurony:** jeśli suma ważona jest zawsze ujemna, neuron zawsze daje 0 i przestaje się uczyć.
- **Leaky ReLU:** $\text{LeakyReLU}_\alpha(z)=\max(\alpha z, z)$, mała ujemna „nieszczelność" (np. $\alpha=0.01$) → neuron nie umiera.
- **ELU (Exponential Linear Unit):**
$$\text{ELU}_\alpha(z)=\begin{cases}\alpha(e^z-1) & z<0\\ z & z\ge 0\end{cases}$$
gładka dla $z<0$, pomaga gradientom; wolniejsza obliczeniowo niż ReLU.
- **SELU (Scaled ELU):** samonormalizująca się (z inicjalizacją LeCun).
- **Softplus:** $\log(1+e^z)$ — gładki wariant ReLU (czasem na wyjściu regresji dodatniej).

> **Skrót:** domyślnie próbuj **ReLU i pochodne** w warstwach ukrytych. Sigmoid/tanh tylko gdy potrzeba wyjścia w przedziale.

## 4. Normalizacja wsadów (Batch Normalization)
Operacja tuż przed/po aktywacji każdej warstwy ukrytej: **centrowanie i normalizacja** wejścia + skalowanie i przesunięcie wyniku (uczone parametry). Inicjalizacja He + ELU/ReLU pomaga na początku, ale niestabilność może wrócić później — BatchNorm temu zapobiega. W PyTorch: `nn.BatchNorm1d(...)`.

## 5. Dropout (regularyzacja sieci)
W każdym kroku uczenia każdy neuron z prawdopodobieństwem $p$ jest **„wyłączany" (dropped out)** — ignorowany tylko w tym kroku. Zmusza sieć do nieprzeładowywania pojedynczych neuronów → mniejsze przeuczenie.
- Hiperparametr $p$ (dropout rate): zwykle **10–50%** (węższy zakres w sieciach rekurencyjnych i konwolucyjnych).
- W PyTorch: `nn.Dropout(0.5)`. Działa tylko w trybie `train()`, wyłączony w `eval()`.

## 6. Szybsze algorytmy optymalizacji (modyfikacje gradientowe)

### Gradient z pędem (Momentum)
Zwykły gradient patrzy tylko na chwilową wartość. Pęd dodaje **wektor pędu** $\mathbf{m}$ — gradient wpływa na *przyspieszenie*, nie na prędkość:
$$\mathbf{m} \leftarrow \beta\mathbf{m} - \eta\nabla_\Theta J(\Theta); \qquad \Theta \leftarrow \Theta + \mathbf{m}$$
Dla $\beta=0.9$ prędkość może wzrosnąć ~10×. Szczególnie pomaga przy różnych skalach wejść („wydłużona misa"). W PyTorch: `SGD(..., momentum=0.9)`.

### Nesterov (NAG)
Liczy gradient „z wyprzedzeniem", w punkcie $\Theta + \beta\mathbf{m}$ — prawie zawsze szybszy od zwykłego pędu. `SGD(..., nesterov=True)`.

### AdaGrad
Adaptacyjnie zmniejsza krok uczenia — szybciej w stromych wymiarach, wolniej w łagodnych. Dobry dla prostych problemów kwadratowych, ale w sieciach **może za szybko wygasić** learning rate i zatrzymać uczenie przed optimum.

### RMSProp
Adaptacyjny krok dla każdego parametru na podstawie **średniej kwadratów gradientów** — naprawia problem AdaGrad.

### Adam i warianty
**Adam** = momentum + adaptacyjny krok (używa średniej gradientów *i* ich wariancji). Bardzo popularny domyślny wybór. Warianty: **AdamW**, AMSGrad, Nadam, AdaMax.

**Porównanie (z wykładu):** `SGD` — wolna zbieżność, ale najlepsza jakość; warianty adaptacyjne (Adam itd.) — szybsza zbieżność, jakość zwykle ⭐⭐/⭐⭐⭐; AdaGrad — bywa zatrzymuje się za wcześnie.

## 7. Harmonogramowanie kroku uczenia (learning rate scheduling)
Zamiast stałego LR — zmieniamy go w trakcie treningu (zwykle malejąco), by na początku szybko schodzić, a na końcu precyzyjnie dostrajać.

- **Harmonogram wykładniczy (`ExponentialLR`):** po każdej epoce mnoży LR przez `gamma` (nieco < 1).
- **Wyżarzanie cosinusowe (cosine annealing):** LR utrzymuje się wysoko przez większość treningu, potem łagodnie spada wg cosinusa:
$$\eta_t = \eta_{\min} + \tfrac{1}{2}(\eta_{\max}-\eta_{\min})\!\left(1+\cos\!\frac{t}{T_{\max}}\pi\right)$$
- **Harmonogram adaptacyjny (`ReduceLROnPlateau`):** mnoży LR przez `factor`, gdy zadana metryka (np. strata walidacyjna) **przestaje się poprawiać** przez `patience` epok.
- **Miękki start (LR warmup):** na początku łagodnie **zwiększamy** LR od małej wartości (`LinearLR`, `LambdaLR`) — zapobiega rozjechaniu się na starcie.

Wywołanie zwykle przez `scheduler.step()` po każdej epoce.

## 8. Rola hiperparametrów — podsumowanie
- **learning rate** — najważniejszy; za duży → rozbieżność, za mały → wolno.
- **batch size** — większy: stabilniejsze gradienty, lepsze GPU; mniejszy: więcej „szumu" (może pomóc wyjść z minimum lokalnego).
- **liczba epok** — za mało → niedouczenie; za dużo → przeuczenie (stąd early stopping).
- **momentum / beta** — wygładza i przyspiesza.
- **dropout rate, regularyzacja** — kontrolują przeuczenie.
- **liczba warstw/neuronów** — pojemność modelu.
- Optymalizacja: GridSearch/RandomizedSearch (scikit) lub **Optuna** (TPE sampler) — definiujemy `objective(trial)` i `Study`.
