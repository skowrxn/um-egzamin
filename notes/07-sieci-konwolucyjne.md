# 07 — Sieci konwolucyjne (CNN)

Zakres: **warstwy konwolucyjne i ich działanie, trening, obliczanie rozmiarów wyjścia (padding/stride), budowanie sieci z wielu warstw, warstwy zbierające, torchvision, typowe architektury, gotowe modele, transfer learning, augmentacja obrazów, lokalizacja obiektów i metryki.**

## 1. Po co konwolucje? (motywacja)
Inspiracja **korą wzrokową**: neurony mają ograniczone **pole odbiorcze (receptive field)** — patrzą na fragment obrazu, są wyspecjalizowane (np. wykrywają linie poziome/pionowe).
**Problem warstw gęstych dla obrazów:** obraz 100×100 = 10 000 pikseli; warstwa gęsta z 1000 neuronów to **10 milionów połączeń**. Konwolucje rozwiązują to przez **lokalne połączenia i współdzielenie wag**.

## 2. Warstwa konwolucyjna — działanie
- Dane reprezentowane jako **macierze 2D** (a nie wektory 1D).
- Neuron w wierszu $i$, kolumnie $j$ łączy się tylko z fragmentem niższej warstwy: wiersze $(i, i+f_h-1)$, kolumny $(j, j+f_w-1)$, gdzie $f_h\times f_w$ to rozmiar **pola odbiorczego**.
- **Filtr (jądro / kernel):** to są **wagi** warstwy konwolucyjnej — to one są trenowane. Ten sam filtr stosowany jest do **całego** obrazu (współdzielenie wag).
- Każdy filtr produkuje jedną **mapę cech (feature map)**. Warstwa z $N$ filtrami zwraca $N$ map cech.
- **Padding** („ramka z zer"): dodajemy zera wokół obrazu, by mapa cech nie kurczyła się.
- **Stride (krok):** o ile przesuwamy pole odbiorcze. Większy krok → mniejsza mapa cech.

**Pełny wzór wyjścia** (pozycja $(i,j)$ w mapie $k$, niższa warstwa ma $f_{n'}$ map):
$$z_{i,j,k} = b_k + \sum_{u=0}^{f_h-1}\sum_{v=0}^{f_w-1}\sum_{k'=0}^{f_{n'}-1} x_{i',j',k'}\cdot w_{u,v,k',k},\quad i'=i\,s_h+u,\ j'=j\,s_w+v$$

## 3. Obliczanie rozmiaru wyjścia (BARDZO ważne na egzamin)
Dla jednego wymiaru: wejście $W$, filtr $F$, krok $S$:
- **padding VALID** (bez paddingu): $\left\lfloor \dfrac{W-F}{S}\right\rfloor + 1$
- **padding SAME** (wynik tej samej wielkości przy $S=1$): $\left\lceil \dfrac{W}{S}\right\rceil$; dla $S=1$ rozmiar **się nie zmienia**.

Liczba **map cech na wyjściu** = liczba **filtrów**. (Rozpisany przykład w `11-zadania-przykladowe.md`.)

**Przykład w PyTorch:**
```python
conv = nn.Conv2d(in_channels=3, out_channels=32, kernel_size=7, padding="same")
# "same" albo "valid"
```
Tensor obrazów ma strukturę `(wsad, liczba_kanałów, wysokość, szerokość)`.

## 4. Warstwy zbierające (pooling)
Cel: **zmniejszyć** obraz → mniej obliczeń, mniej pamięci, mniej parametrów (przeciw przeuczeniu).
- Podobne do konwolucji, ale **nie mają wag** — używają funkcji agregacji.
- **Max pooling:** bierze maksimum z okna (np. 2×2, krok 2): `nn.MaxPool2d(kernel_size=2)`.
- **Average pooling:** średnia z okna: `nn.AvgPool2d(...)`.
- Można też zbierać „w głąb" (po kanałach) — depthwise pooling.
- **Global average pooling** — uśrednia całą mapę do jednej liczby (pozbywa się danych przestrzennych; używane np. w GoogLeNet zamiast warstw gęstych).

## 5. Typowa architektura CNN
Powtarzany wzorzec: **[Conv → ReLU → (Conv → ReLU) → Pool]** kilka razy, potem **Flatten** i warstwy **gęste** na końcu (z Dropout). Przykład (Fashion MNIST):
```python
nn.Sequential(
  Conv2d(1, 64, kernel_size=7, padding="same"), nn.ReLU(), nn.MaxPool2d(2),
  Conv2d(64, 128, padding="same"), nn.ReLU(),
  Conv2d(128, 128, padding="same"), nn.ReLU(), nn.MaxPool2d(2),
  ... nn.Flatten(),
  nn.Linear(2304, 128), nn.ReLU(), nn.Dropout(0.5),
  nn.Linear(128, 64), nn.ReLU(), nn.Dropout(0.5),
  nn.Linear(64, 10))
```

## 6. Trening warstw konwolucyjnych
Tak jak zwykłych sieci — **backpropagation**. Trenowane są **wagi filtrów** (i biasy). Współdzielenie wag oznacza, że jeden filtr uczy się wykrywać daną cechę w całym obrazie. Pętla treningu identyczna jak dla MLP (loss, `backward`, `optimizer.step`, `zero_grad`); typowo optymalizator AdamW, strata CrossEntropy, metryka Accuracy.

## 7. Typowe architektury (historia)
- **LeNet-5 (1998):** klasyka, rozpoznawanie cyfr (MNIST); naprzemiennie warstwy konwolucyjne i avg-pooling, aktywacja tanh.
- **AlexNet (2012):** większa/głębsza, pierwszy raz warstwy konwolucyjne jedna na drugiej; regularyzacja: **Dropout 50%** + **augmentacja danych**; LRN (local response normalization).
- **GoogLeNet (2014):** głębsza, ale **10× mniej parametrów** (6M vs 60M) dzięki **modułom incepcyjnym** (inception) i warstwom $1\times1$ (**bottleneck** — redukcja liczby map cech); global average pooling zamiast warstw gęstych.
- **ResNet (2015):** **uczenie rezydualne** — obejścia (skip/shortcut connections) przyspieszają trening bardzo głębokich sieci; warstwa uczy się „reszty" zamiast całości.
- Inne: VGGNet (2014), Xception (2016), SENet (2017), MobileNet (2017), EfficientNet (2019), ConvNeXt.
- Tendencja: sieci coraz **głębsze**, ale z **coraz mniejszą** liczbą parametrów.

## 8. torchvision i gotowe modele
- **torchvision** — biblioteka do obrazów: zbiory danych (`FashionMNIST`, `Flowers102`), transformacje (`transforms.v2`), gotowe modele (`torchvision.models`).
- Ładowanie obrazów do tensorów (0.0–1.0): `T.Compose([T.ToImage(), T.ToDtype(torch.float32, scale=True)])`.
- Gotowy model z wagami ImageNet:
```python
weights = torchvision.models.ConvNeXt_Base_Weights.IMAGENET1K_V1
model = torchvision.models.convnext_base(weights=weights)
transform = weights.transforms()  # właściwy preprocessing modelu
class_names = weights.meta["categories"]
```

## 9. Uczenie transferowe (transfer learning)
**Idea:** zamiast uczyć od zera, weź sieć wytrenowaną na dużym zbiorze (np. ImageNet) i **dostrój** do swojego zadania. Niższe warstwy wykryły uniwersalne cechy (krawędzie, tekstury) — warto je zachować.

**Procedura (z wykładu):**
1. Weź gotowy model, **podmień „głowę"** (warstwę wyjściową) na nową, pasującą do liczby Twoich klas:
   `model.classifier[2] = nn.Linear(1024, n_classes)`.
2. **Zamroź** niższe warstwy (`requires_grad = False`), odmroź tylko głowę:
```python
for p in model.parameters(): p.requires_grad = False
for p in model.classifier.parameters(): p.requires_grad = True
```
3. Trenuj kilka epok (tylko głowa się uczy).
4. Gdy głowa osiągnie sensowną dokładność (gradienty nie zburzą już dolnych warstw) — **odmroź** niższe warstwy i ucz dalej z małym LR.

**Nienadzorowane uczenie wstępne (pretraining):** uczymy niższe warstwy bez etykiet (np. autoenkoder), potem małym zbiorem z etykietami trenujemy wyższe warstwy.

## 10. Augmentacja obrazów
Sztuczne powiększanie zbioru przez losowe przekształcenia obrazów → mniejsze przeuczenie, lepsza generalizacja. Przykłady (`torchvision.transforms.v2`):
- `RandomHorizontalFlip`, `RandomRotation`, `RandomResizedCrop`, `ColorJitter` (jasność/kontrast/nasycenie), `Normalize`.

## 11. Lokalizacja i wykrywanie obiektów
- **Klasyfikacja + lokalizacja:** lokalizacja to zadanie **regresyjne** — przewidzieć **ramkę (bounding box)** wokół obiektu (np. 4 liczby: środek x, środek y, szerokość, wysokość). Model ma dwie „głowy": klasyfikacyjną i regresyjną (lokalizacja).
- **Wykrywanie obiektów (object detection):** wiele obiektów na obrazie.
  - tradycyjnie: „przesuwanie" modelu po obrazie różnymi ramkami,
  - problemy: różne wielkości ramek, wielokrotne wykrycie tego samego obiektu,
  - potrzebne wyjście oceniające „czy w ramce jest obiekt" — **objectness**.
- **Sieci w pełni konwolucyjne (fully convolutional):** zamieniają warstwy gęste na konwolucyjne → mogą przetwarzać obrazy **dowolnego rozmiaru**.
- **YOLO (You Only Look Once):** szybki detektor jednoprzebiegowy.
- **Segmentacja semantyczna:** każdy **piksel** dostaje klasę obiektu; wyzwanie — utrata rozdzielczości w głębi CNN.

### Metryka: Intersection over Union (IoU)
Ocena jakości przewidzianej ramki:
$$IoU = \frac{\text{pole przecięcia ramki właściwej i przewidzianej}}{\text{pole ich sumy}}$$
$IoU=1$ → idealne nałożenie; im wyżej, tym lepiej.
