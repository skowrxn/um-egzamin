# 05 — Podstawy sieci neuronowych i PyTorch

## Część A: Podstawy sieci neuronowych

### 1. Neuron sztuczny i perceptron
Inspiracja biologicznym neuronem. **Perceptron** (Rosenblatt, 1957) — jedna z najprostszych architektur. Neuron (TLU/LTU) działa tak:
1. Oblicz **ważoną sumę** wejść: $z = w_1 x_1 + w_2 x_2 + \dots + w_n x_n = \mathbf{x}^T\mathbf{w}$.
2. Zastosuj **funkcję schodkową** (np. Heaviside): $h_w(\mathbf{x}) = \text{step}(z)$.

**Rola komponentów:**
- **Wagi (weights)** — siła każdego połączenia; to one są trenowane. Decydują, jak bardzo dane wejście wpływa na wynik.
- **Bias (obciążenie)** — stały dodatek przesuwający próg aktywacji; pozwala neuronowi aktywować się nawet przy zerowych wejściach. (Odpowiednik $\Theta_0$ / wyrazu wolnego.)
- **Funkcja aktywacji** — wprowadza **nieliniowość**. Bez niej cała sieć (nawet wielowarstwowa) sprowadza się do jednej funkcji liniowej i nie nauczy się nic złożonego.

### 2. Warstwa gęsta (dense / fully connected)
Każdy neuron warstwy połączony z **każdym** neuronem warstwy poprzedniej. Wyjście warstwy:
$$\hat{\mathbf{Y}} = \phi(\mathbf{X}\mathbf{W} + \mathbf{b})$$
gdzie $\phi$ — funkcja aktywacji, $\mathbf{W}$ — macierz wag, $\mathbf{b}$ — wektor biasów.

### 3. Uczenie perceptronu
Inspiracja **zasadą Hebba** („cells that fire together, wire together"). Aktualizacja wagi:
$$w_{i,j}' = w_{i,j} + \eta\,(y_j - \hat{y}_j)\,x_i$$
gdzie $\eta$ — krok uczenia. Jeśli predykcja była zła, waga przesuwa się w stronę poprawy.

### 4. Perceptron a XOR
Pojedynczy perceptron **nie umie** rozwiązać prostego XOR (dane nieseparowalne liniowo). Rozwiązanie: **dodać warstwę ukrytą** → perceptron wielowarstwowy (MLP).

### 5. Perceptron wielowarstwowy (MLP) i propagacja wsteczna
**MLP** = warstwa wejściowa + jedna lub więcej warstw ukrytych + warstwa wyjściowa.

**Propagacja wsteczna (backpropagation)** — algorytm uczenia (Rumelhart, Hinton, Williams, 1986):
1. **Krok w przód:** przepuść dane przez sieć, policz predykcję i stratę.
2. **Krok wstecz:** policz gradient błędu względem **każdego** parametru, idąc od wyjścia do wejścia (metodą **automatycznego różniczkowania wstecz**, reverse-mode autodiff — Linnainmaa, 1970).
3. **Korekta wag** w kierunku zmniejszającym błąd (jak gradient descent).
- Wzór skrótowy: **reverse autodiff + gradient descent = backpropagation**.
- Aby pojawił się gradient, funkcję schodkową **zastępujemy** funkcją różniczkowalną (sigmoid, ReLU itd.).

### 6. Warstwa wyjściowa wg zadania
**Regresja:**
- tyle neuronów wyjściowych, ile etykiet,
- aktywacja: zwykle **brak** (liniowa); ReLU/softplus jeśli wynik ma być dodatni; sigmoid/tanh jeśli w zadanym przedziale,
- strata: MSE, MAE lub Huber.

**Klasyfikacja:**
- **binarna:** 1 neuron, aktywacja **sigmoid**,
- **wieloetykietowa:** 1 neuron na etykietę, aktywacja **sigmoid**,
- **wieloklasowa:** 1 neuron na klasę, aktywacja **softmax**,
- strata: log loss / entropia krzyżowa.

### 7. Dobór architektury (z wykładu)
- **Liczba warstw ukrytych:** zacznij od 1–2; głębsze sieci lepiej modelują złożone zależności i lepiej generalizują. Zwiększaj aż do przeuczenia. Trudne zadania → głębokie sieci + modele pretrained + transfer learning.
- **Liczba neuronów na warstwę:** często podobna w każdej warstwie („kwadratowa" sieć). Unikaj wąskich gardeł (bottleneck). Lepiej dodawać warstwy niż neurony w jednej warstwie. Przeuczenie kontroluj przez early stopping i regularyzację.
- **Krok uczenia (learning rate):** wpływa na zbieżność; procedura — start od małego LR, zwiększaj, znajdź punkt tuż przed „odbiciem" straty.
- **Rozmiar wsadu (batch size):** większy lepiej wykorzystuje GPU, ale są różne zdania co do wpływu na jakość.

### 8. Szacowanie liczby parametrów warstwy gęstej
**To częste zadanie egzaminacyjne.** Dla warstwy z `wejście` neuronów wejściowych do `n` neuronów:
$$\text{params} = \underbrace{\text{wejście}\times n}_{\text{wagi}} + \underbrace{n}_{\text{biasy}}$$
Każdy neuron ma jedną wagę na każde wejście **plus** jeden bias. (Rozpisany przykład w `11-zadania-przykladowe.md`.)

---

## Część B: Podstawy PyTorch

### 1. Tensory
Podstawowa struktura — **tensor** (jak `ndarray` z NumPy, ale może żyć na **GPU** i wspiera **autograd**).
- Domyślny typ to **`float32`** (NumPy: `float64`) — dla sieci `float32` wystarcza i jest szybsze/oszczędniejsze.
- Operacje jak na NumPy: indeksowanie `X[:, 1]`, `X.shape`, `X @ X.T`, `X.exp()`, konwersja `X.numpy()` / `torch.tensor(np_array)`.
- Wersje **„in-place"** (z podkreśleniem): `X.relu_()`, `X.zero_()` — oszczędzają pamięć.
- **GPU:** wykrywanie urządzenia (`cuda`/`mps`/`cpu`), przenoszenie `M.to(device)`. Operacje na GPU są znacznie szybsze dla dużych macierzy.

### 2. Mechanizm autograd (różniczkowanie automatyczne)
- Ustawienie `requires_grad=True` sprawia, że PyTorch **śledzi operacje** na tensorze i buduje **graf obliczeniowy**.
- `f.backward()` propaguje gradienty **wstecz** przez graf, aż do liści; gradient ląduje w `x.grad`.
- Przykład: $f(x)=x^2$, $f'(x)=2x$; dla $x=5$ → `f`=25, `x.grad`=10.

### 3. `no_grad()` i krok gradientowy
Aktualizację wag **nie** chcemy zapisywać w grafie obliczeniowym — robimy ją w kontekście **`torch.no_grad()`**:
```python
with torch.no_grad():
    x -= learning_rate * x.grad
```
Alternatywa: `x.detach()` — tensor „oderwany" od grafu.

### 4. Pętla treningu (niskopoziomowo)
```python
for epoch in range(n_epochs):
    y_pred = X_train @ w + b          # krok w przód
    loss = ((y_pred - y_train)**2).mean()  # MSE
    loss.backward()                   # krok wstecz (gradienty)
    with torch.no_grad():
        w -= learning_rate * w.grad
        b -= learning_rate * b.grad
        w.grad.zero_(); b.grad.zero_()  # WAŻNE: zerowanie gradientów!
```
> **Częsty błąd:** brak `zero_()` — gradienty się kumulują między iteracjami.

### 5. Wysokopoziomowe API
- **`nn.Linear(in_features, out_features)`** — gotowa warstwa gęsta (wagi + bias jako `nn.Parameter`). Predykcja: wywołaj model jak funkcję `model(X)`.
- **Optymalizator** robi krok gradientowy i zerowanie za nas:
```python
optimizer = torch.optim.SGD(model.parameters(), lr=learning_rate)
criterion = nn.MSELoss()   # "criterion" = funkcja straty
...
loss.backward()
optimizer.step()       # krok gradientowy
optimizer.zero_grad()  # zerowanie
```
- **`nn.Sequential`** — sieć o prostej strukturze (bez obejść):
```python
model = nn.Sequential(
    nn.Linear(n_features, 50), nn.ReLU(),
    nn.Linear(50, 40), nn.ReLU(),
    nn.Linear(40, 1)
)
```
- **`nn.Module`** — dla złożonych modeli (z obejściami, wieloma wejściami/wyjściami, jak Wide & Deep); definiujemy `__init__` i `forward()`.

### 6. `Dataset` i `DataLoader`
Problem niskopoziomowej pętli: gradienty liczone zawsze dla **całego** zbioru (batch GD).
- **`TensorDataset(X, y)`** — opakowuje dane.
- **`DataLoader(dataset, batch_size=32, shuffle=True)`** — „karmi" sieć **mini-batchami** → przejście na **mini-batch gradient descent**. `shuffle=True` miesza dane co epokę.
```python
for X_batch, y_batch in train_loader:
    X_batch, y_batch = X_batch.to(device), y_batch.to(device)
    ...
```

### 7. `train()` i `eval()` — tryby modelu
- **`model.train()`** — tryb treningu; warstwy jak Dropout i BatchNorm działają „uczeniowo".
- **`model.eval()`** — tryb oceny/inferencji; Dropout wyłączony, BatchNorm używa zebranych statystyk. **Zawsze** ustawiaj `eval()` przed predykcją/walidacją.
- Predykcję robimy w `with torch.no_grad():` (bez liczenia gradientów = szybciej, mniej pamięci).

### 8. Włączanie/wyłączanie uczenia warstw (zamrażanie)
Każdy parametr ma flagę `requires_grad`. Aby **zamrozić** warstwę (nie uczyć jej — kluczowe w transfer learning):
```python
for param in layer.parameters():
    param.requires_grad = False   # zamrożone
# i odwrotnie True, by odmrozić
```

### 9. Metryki — wbudowane i `torchmetrics`
- PyTorch nie ma wielu gotowych metryk (np. brak RMSE) — można napisać własną funkcję.
- **`torchmetrics`** — biblioteka z metrykami: tworzysz obiekt (np. `torchmetrics.Accuracy(task="multiclass", num_classes=10)`), wołasz `metric.reset()`, `metric.update(y_pred, y_true)` w pętli i `metric.compute()` na końcu.

### 10. Inne przydatne (z wykładu)
- **`CrossEntropyLoss`** liczy stratę wprost z **logitów** (bez jawnego softmaxa); by dostać prawdopodobieństwa, sam wywołaj `F.softmax`. Dla niezbalansowanych klas można podać `weight`.
- **Zapis modelu:** lepiej zapisywać **same wagi** (`model.state_dict()`), bo pełny `pickle` jest niebezpieczny (możliwy złośliwy kod) i bywa niekompatybilny między wersjami.
- **TensorFlow/Keras** (alternatywa): modele *sequential* i *functional*; aktywacje podajemy w warstwach; `model.compile(...)`, `model.fit(...)`, `model.summary()`.
