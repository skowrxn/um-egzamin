# 02 — Charakterystyki modeli

Zakres egzaminu wymaga, by dla poznanych modeli znać: **zasadę działania, wady, zalety, ograniczenia, podatności**, czy są **parametryczne czy nieparametryczne**, jak działa **regularyzacja**, **uczenie przyrostowe**, **wytłumaczalność**, jak **wprowadzają nieliniowość** oraz jakie mają **hiperparametry i jak je optymalizować**. Najpierw pojęcia przekrojowe, potem każdy model po kolei.

## 1. Pojęcia przekrojowe

### Parametryczne vs nieparametryczne
- **Parametryczne (oparte o model):** liczba parametrów jest **znana przed** uczeniem; po nauczeniu trzymamy w pamięci tylko parametry, a nie dane. Przykłady: regresja liniowa/wielomianowa/logistyczna, sieci neuronowe.
- **Nieparametryczne (oparte o instancje):** liczba parametrów **nie jest** z góry znana, zależy od danych; do predykcji często potrzebny jest cały (lub duży fragment) zbioru uczącego. Przykłady: **KNN** (trzyma cały zbiór), **drzewa decyzyjne** (liczba węzłów zależy od danych).

> **Skrót pamięciowy:** „parametryczny = znam liczbę współczynników z góry i wyrzucam dane; nieparametryczny = liczba rośnie z danymi / muszę pamiętać dane".

### Regularyzacja
Celowe **ograniczenie modelu**, by zmniejszyć przeuczenie. Formy:
- redukcja stopnia wielomianu,
- ograniczenie wartości parametrów (np. kara L1/L2),
- hiperparametry modelu: `C` w SVM (mniejsze `C` = silniejsza regularyzacja), `max_depth` / `min_samples_*` w drzewach, `C` w regresji logistycznej (mniejsze = silniejsza).

### Uczenie przyrostowe (incremental / online / out-of-core)
Uczenie kawałkami (mini-batche), bez trzymania całego zbioru w pamięci. Umożliwia **out-of-core learning** — uczenie, gdy dane nie mieszczą się w pamięci. Sztandarowy przykład: **SGD** (Stochastic Gradient Descent), a także IncrementalPCA. Regresja liniowa przez równanie normalne — *nie* jest przyrostowa (potrzebuje całej macierzy w pamięci).

### Wytłumaczalność (explainability)
Jak łatwo zrozumieć, *dlaczego* model podjął decyzję.
- **Dobra:** drzewa decyzyjne (czytelne reguły if-then), regresja liniowa (jasny wpływ każdej cechy przez współczynniki).
- **Słaba (czarne skrzynki):** sieci neuronowe, SVM z jądrem, duże ensemble.

### Wprowadzanie nieliniowości
Modele liniowe radzą sobie tylko z liniowo separowalnymi/zależnymi danymi. Sposoby dodania nieliniowości:
- **dodanie cech** (np. `PolynomialFeatures` — kwadraty i iloczyny cech),
- **sztuczka jądra (kernel trick)** w SVM,
- **funkcje aktywacji** w sieciach neuronowych (bez nich sieć = jedna wielka funkcja liniowa).

### Optymalizacja hiperparametrów
**Hiperparametr** to parametr *algorytmu* (a nie modelu), ustawiany przed uczeniem (np. `C`, `max_depth`, learning rate). Metody szukania najlepszych:
- **Przegląd zupełny (GridSearchCV):** sprawdza wszystkie kombinacje z siatki — dokładne, ale wolne.
- **Przegląd losowy (RandomizedSearchCV):** losuje `n_iter` zestawów — szybciej eksploruje duże przestrzenie.
- W sieciach neuronowych często **Optuna** (sampler TPE — Tree-structured Parzen Estimator).
- Zawsze ocenia się przez walidację krzyżową.

---

## 2. Regresja liniowa (Linear Regression)
**Zasada:** dopasowuje prostą/hiperpłaszczyznę $\hat{y} = \Theta_0 + \Theta_1 x_1 + \dots + \Theta_n x_n = \Theta\cdot x$, minimalizując **MSE/RMSE**.
**Rozwiązanie:** równanie normalne $\hat{\Theta} = (X^T X)^{-1} X^T y$ albo metoda gradientowa.
- **Parametryczna.**
- **Zalety:** prosta, szybka, w pełni wytłumaczalna (współczynniki).
- **Wady/ograniczenia:** tylko zależności **liniowe**; macierz cech musi się zmieścić w pamięci; odwracanie $X^T X$ kosztowne (od $O(n^{2.4})$ do $O(n^3)$ względem liczby cech; scikit używa SVD — $O(n^2)$, a względem liczby instancji liniowo $O(m)$).
- **Nieliniowość:** przez `PolynomialFeatures` → regresja wielomianowa.

## 3. Regresja wielomianowa (Polynomial Regression)
**Zasada:** ta sama regresja liniowa, ale na **rozszerzonych cechach**: dodajemy potęgi (np. $x^2$) i **cechy interakcji** (iloczyny, np. $x_1 x_2$). Dzięki temu model uchwyci nieliniowości i wzajemny wpływ cech (cechy nie są niezależne).
- **Regularyzacja:** zmniejszenie stopnia wielomianu (wyższy stopień → przeuczenie; niższy → niedouczenie).
- `PolynomialFeatures(degree=2)` z `[x1,x2,x3]` daje `[x1,x2,x3, x1², x1·x2, x1·x3, x2², x2·x3, x3²]`.

## 4. K-Najbliższych Sąsiadów (KNN)
**Zasada:** żeby przewidzieć dla nowej instancji, znajdź **k** najbliższych sąsiadów ze zbioru uczącego:
- **regresja:** wynik = średnia wartości $y$ sąsiadów,
- **klasyfikacja:** wynik = etykieta większościowa wśród sąsiadów.
**Miary odległości:** euklidesowa, kosinusowa, Czebyszewa, Hamminga.
- **Nieparametryczny** — trzyma **cały** zbiór uczący w pamięci.
- **Zalety:** prosty, brak fazy uczenia, dobrze modeluje lokalne zależności.
- **Wady:** wolna predykcja (porównanie z całym zbiorem), duże zużycie pamięci, wrażliwy na skalę cech i „klątwę wymiarowości".
- **Hiperparametr:** `k` (małe k → przeuczenie/szum; duże k → wygładzenie/niedouczenie).

## 5. Maszyny wektorów nośnych (SVM)
**Zasada (klasyfikacja):** szuka granicy, która tworzy **jak najszerszą „ulicę" (margines)** między klasami. Granica opiera się tylko na instancjach na brzegu ulicy — to **wektory nośne (support vectors)**. Dodanie nowych instancji *poza* ulicą nie zmienia granicy.
- **Hard margin:** żadnych naruszeń marginesu — działa tylko dla danych liniowo separowalnych i jest wrażliwy na wartości odstające (outliers).
- **Soft margin:** dopuszcza naruszenia; równowagę reguluje hiperparametr **`C`** (domyślnie 1.0). **Mniejsze `C` = silniejsza regularyzacja** (szersza ulica, więcej tolerancji — przy przeuczeniu zmniejsz `C`).
- **Skala cech ma znaczenie!** Zawsze skaluj (np. `StandardScaler`).

**Nieliniowość w SVM:**
- dodanie cech (np. `PolynomialFeatures`),
- **jądro wielomianowe** `kernel="poly"` — wydajniejsze niż jawne dodawanie cech; hiperparametr `coef0` (im większy, tym większy wpływ wielomianów wysokiego stopnia); wyższy stopień → przeuczenie, niższy → niedouczenie,
- inne jądra (RBF itd.).

**Regresja SVM:** odwrotny cel — zmieścić **jak najwięcej** instancji w „ulicy" o szerokości $\epsilon$, minimalizując naruszenia (`LinearSVR`, `SVR`).

- **Złożoność:** `LinearSVC` $O(m\cdot n)$; `SVC` od $O(m^2 n)$ do $O(m^3 n)$ — dla wielu instancji `LinearSVC` zwykle lepsze.
- **Wady:** brak natywnego prawdopodobieństwa (w przeciwieństwie do regresji logistycznej), słaba wytłumaczalność z jądrem, trzeba skalować.

## 6. Regresja logistyczna (Logistic Regression)
**Uwaga: to KLASYFIKACJA, nie regresja!** Liczy **prawdopodobieństwo** przynależności instancji do klasy (funkcja sigmoidalna na wyjściu liniowym). Binarnie: jeśli $P > 50\%$ → klasa pozytywna.
- **Parametryczna**, wytłumaczalna, daje prawdopodobieństwa (`predict_proba`).
- **Wiele klas:** softmax (multinomial) lub strategia one-vs-rest.
- **Regularyzacja:** hiperparametr `C` — **im mniejszy, tym silniejsza** regularyzacja.

## 7. Drzewa decyzyjne (Decision Trees)
**Zasada:** seria pytań typu „czy cecha $k$ < próg $t_k$?" dzielących dane na coraz „czystsze" grupy. Liść podaje wynik (klasę większościową lub średnią dla regresji).
- **NIE wymagają skalowania cech.**
- **Nieparametryczne** — liczba węzłów (parametrów) **nie jest** znana z góry; stąd **skłonność do przeuczenia**.
- **Wytłumaczalne** — czytelne reguły, można narysować.
- **Wada — niestabilność:** mała zmiana w danych (np. usunięcie jednej instancji, „obrót" zbioru) potrafi mocno zmienić drzewo.

**Nieczystość Giniego:** $G_i = 1 - \sum_{k} p_{i,k}^2$, gdzie $p_{i,k}$ = odsetek instancji klasy $k$ w węźle $i$. $G=0$ → węzeł czysty (jedna klasa).

**Algorytm CART** (Classification And Regression Tree):
1. Podziel zbiór na dwa wg pojedynczej cechy $k$ i progu $t_k$ tak, by powstałe podzbiory były **najczystsze** (ważone licznością).
2. Powtarzaj rekurencyjnie aż do `max_depth` lub gdy nie da się poprawić.

Minimalizowana funkcja kosztu: $J(k,t_k) = \dfrac{m_{lewa}}{m}G_{lewa} + \dfrac{m_{prawa}}{m}G_{prawa}$. Dla regresji minimalizuje się **MSE**.
- CART: drzewo **binarne**, algorytm **zachłanny** (wynik nie jest optymalny, ale „wystarczająco dobry").
- **Złożoność:** uczenie $O(n\cdot m\cdot\log_2 m)$, predykcja $O(\log_2 m)$.
- Inne algorytmy: **ID3** (podział wg **entropii**; `criterion='entropy'`), **C4.5** (zysk informacyjny, ulepszenie ID3).

**Hiperparametry / regularyzacja drzew:**
- `max_depth` — mniejsza → model bardziej regularny, mniejsze ryzyko przeuczenia.
- `min_samples_split` — min. liczba instancji, by podzielić węzeł.
- `min_samples_leaf` — min. liczba instancji w liściu.
- również `max_leaf_nodes`, `max_features`, `min_weight_fraction_leaf`.
- Reguła: **zwiększanie `min_*` i zmniejszanie `max_*` = regularyzacja.**

## 8. K-Means (klasteryzacja, nienadzorowana)
**Cel:** znaleźć środki (**centroidy**) $k$ skupisk; `k` to parametr algorytmu (musisz go podać).
**Algorytm:**
1. Wylosuj położenia $k$ centroidów.
2. Przypisz każdą instancję do **najbliższego** centroidu.
3. Przesuń każdy centroid do **średniej** położeń przypisanych mu instancji.
4. Jeśli któryś centroid się przesunął → wróć do kroku 2.

- **Zbieżny**, ale **nie gwarantuje optimum** — wynik zależy od losowego startu (krok 1). Dlatego domyślnie uruchamiany jest **`n_init=10`** razy i wybierany model o najmniejszej **inercji** (suma kwadratów odległości instancji od ich centroidów).
- **Soft clustering:** zamiast przynależności można zwrócić odległości do wszystkich centroidów (`transform`).
- Granice tworzą **diagram Woronoja (Voronoi)**.

**Ile klastrów?**
- Sama inercja nie wystarczy (zawsze maleje z liczbą klastrów) — szuka się „łokcia" na wykresie inercji.
- **Wskaźnik sylwetkowy (silhouette):** $s=\dfrac{b-a}{\max(a,b)}$, gdzie $a$ = śr. odległość wewnątrz grupy, $b$ = śr. odległość do najbliższej obcej grupy; uśredniony po zbiorze. Bliżej 1 = lepiej.

## 9. DBSCAN (klasteryzacja gęstościowa)
**Zasada — szuka „gęstych" obszarów:**
1. Dla każdej instancji policz, ile instancji jest w promieniu $\epsilon$ (sąsiedztwo-$\epsilon$, wliczając ją samą).
2. Jeśli ma co najmniej `min_samples` w sąsiedztwie → jest **rdzeniem (core)**.
3. Wszystkie instancje w sąsiedztwie rdzenia należą do jego klastra; sąsiadujące rdzenie łączą się w jeden klaster.
4. Instancja, która nie jest rdzeniem i nie należy do żadnego rdzenia → **anomalia / outlier** (etykieta ujemna, np. `-1`).

- **Zalety:** sam wykrywa liczbę klastrów, radzi sobie z dowolnym kształtem skupisk, wykrywa wartości odstające.
- **Hiperparametry:** `eps` ($\epsilon$) i `min_samples`.

## 10. Kategorie uczenia (przekrojowo)
**Ze względu na nadzór:** nadzorowane (etykiety), nienadzorowane (bez etykiet — klasteryzacja, redukcja wymiarów, detekcja anomalii, estymacja gęstości), częściowo nadzorowane, uczenie przez wzmacnianie (kara/nagroda).
**Ze względu na dostęp do danych:** batch (cały zbiór naraz) vs online/mini-batch (przyrostowe, out-of-core).
**Ze względu na uogólnienie:** oparte o instancje (nieparametryczne) vs oparte o model (parametryczne).
