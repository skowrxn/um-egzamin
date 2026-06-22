# 03 — Metody zespołowe (Ensemble)

**Idea (wisdom of the crowd):** połącz wiele modeli, by uzyskać lepszy wynik niż pojedynczy. Ciekawa własność: **zespół ze słabych klasyfikatorów może działać całkiem dobrze** — pod warunkiem, że są **niezależne**. W praktyce nigdy nie są w pełni niezależne (uczone na tych samych danych), ale i tak zwykle pomaga.

Zakres egzaminu: **rodzaje, zasady uczenia i odpytywania**.

## 1. Głosowanie (Voting)
Kilka **różnych** modeli uczy się na **tych samych** danych, a potem głosują.

### Hard Voting (głosowanie większościowe)
Każdy model zwraca etykietę; wygrywa **dominanta** (najczęstsza etykieta). Problem przy remisie.

### Soft Voting
Każdy model musi zwracać **prawdopodobieństwa** (`predict_proba`). Prawdopodobieństwa dla każdej klasy są **uśredniane**, a wygrywa klasa z najwyższą średnią.
- Często **lepsze** niż hard voting, bo uwzględnia *pewność* modeli.
- Wymaga, by modele dawały prawdopodobieństwa (np. `SVC(probability=True)`).

> **Zapamiętaj:** hard = dominanta etykiet; soft = średnia prawdopodobieństw.

## 2. Bagging i Pasting
Ten **sam** algorytm uczony wielokrotnie na **różnych losowych podpróbkach** danych:
- **Bagging** (bootstrap aggregating): losowanie **z powtórzeniami** (`bootstrap=True`).
- **Pasting:** losowanie **bez powtórzeń** (`bootstrap=False`).

Odpytywanie: wynik = **dominanta** (klasyfikacja) lub średnia (regresja). Dobrze się skaluje (modele uczone równolegle), działa z dowolnym klasyfikatorem.

**Ewaluacja out-of-bag (OOB):** przy baggingu część instancji nigdy nie trafia do danego modelu (~**37%**). Można ich użyć jako „darmowy" zbiór testowy (`oob_score=True`).

**Losowanie cech** (nie tylko instancji): `bootstrap_features`, `max_features`.
- **Random Patches:** losujemy i instancje, i cechy.
- **Random Subspaces:** wszystkie instancje, ale losowy podzbiór cech.

## 3. Random Forest (Las losowy)
**Skrót na:** Bagging + Drzewa decyzyjne (`max_samples=1.0`). Dodatkowo: przy podziale węzła drzewo szuka najlepszej cechy **nie wśród wszystkich**, lecz wśród **losowego podzbioru cech** → większa różnorodność drzew → lepsza generalizacja.
- Hiperparametry łączą te z `BaggingClassifier` i `DecisionTreeClassifier`.
- **Ważność cech (`feature_importances_`):** las potrafi ocenić, które cechy są istotne (sumują się do 1.0, na podstawie spadku nieczystości).

## 4. Boosting — modele sekwencyjne
W przeciwieństwie do baggingu (równoległy), boosting jest **sekwencyjny**: każdy kolejny model poprawia błędy poprzednich. „Kilka kiepskich modeli → jeden dobry".

### AdaBoost (Adaptive Boosting)
Wagi przypisywane są **instancjom** i **predyktorom**:
1. Początkowa waga każdej instancji: $1/m$.
2. Naucz predyktor.
3. Oceń go i nadaj **wagę predyktorowi** (lepszy → większa waga).
4. **Zwiększ wagi błędnie sklasyfikowanych** instancji (będą częściej używane przez następny model).
5. Jeśli jest jeszcze predyktor → wróć do 2.
6. Odpytywanie: głosowanie większościowe **ważone** ocenami predyktorów.

Domyślny klasyfikator: `DecisionTreeClassifier(max_depth=1)` (pień, „decision stump").

### Gradient Boosting
Też sekwencyjny, ale kolejny predyktor uczy się na **błędzie rezydualnym** (różnicy między prawdą a dotychczasową predykcją):
1. Policz błąd rezydualny $e_1 = y_{true} - \hat{y}_1$.
2. Wytrenuj model na tym błędzie → $\hat{e}_1$.
3. Nowa predykcja $\hat{y}_2 = \hat{y}_1 + \hat{e}_1$.
4. Powtarzaj na kolejnych resztach.

- Hiperparametr **`learning_rate`** (domyślnie 0.1) — udział kolejnego estymatora. Niska prędkość uczenia → potrzeba **więcej** estymatorów, ale lepsza generalizacja.
- Klasyfikacja: zastępuje „klasyfikację" przez „regresję" na prawdopodobieństwach; funkcja straty logarytmiczna lub wykładnicza (wtedy działa jak AdaBoost).

## 5. Stacking
Zamiast prostego głosowania, **osobny model (blender / meta-model)** uczy się, jak **najlepiej połączyć** predykcje modeli bazowych.
1. Naucz modele bazowe.
2. Ich predykcje stają się wejściem dla blendera, który uczy się je agregować (z użyciem walidacji krzyżowej, by uniknąć przeuczenia).
3. Można mieć wiele blenderów (warstwy).
- W scikit-learn: `StackingClassifier`, `StackingRegressor`.

## 6. Powiązanie z bias–variance
- **Bagging / Random Forest** głównie **redukują wariancję** (uśredniają wiele „roztrzęsionych" modeli) — pomagają na przeuczenie.
- **Boosting** głównie **redukuje obciążenie** (kolejno poprawia błędy) — buduje silny model ze słabych, ale może przeuczać, jeśli za dużo estymatorów.

## 7. Szybkie zestawienie

| Metoda | Sposób łączenia | Równoległe/sekwencyjne | Kluczowy mechanizm |
| --- | --- | --- | --- |
| Hard Voting | dominanta etykiet | równoległe | różne modele |
| Soft Voting | średnia prawdopodobieństw | równoległe | różne modele + pewność |
| Bagging | dominanta/średnia | równoległe | losowanie instancji **z** powtórzeniami |
| Pasting | dominanta/średnia | równoległe | losowanie instancji **bez** powtórzeń |
| Random Forest | dominanta/średnia | równoległe | bagging drzew + losowy podzbiór cech |
| AdaBoost | ważone głosowanie | sekwencyjne | wagi instancji i predyktorów |
| Gradient Boosting | suma predykcji | sekwencyjne | uczenie na resztach |
| Stacking | meta-model (blender) | dwuetapowe | model uczy się agregacji |
