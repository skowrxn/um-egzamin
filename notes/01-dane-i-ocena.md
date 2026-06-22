# 01 — Zbiory danych i metody oceny

## 1. Zbiory danych — podstawowe pojęcia

**Cecha (feature, atrybut)** — pojedyncza, mierzalna właściwość danych. W tabeli to *kolumna* (np. `metraż`, `liczba pokoi`, `długość płatka`).

**Instancja (próbka, przykład)** — pojedynczy obiekt opisany zestawem cech. W tabeli to *wiersz*. Zbiór instancji to macierz $X$ o wymiarach `liczba_instancji × liczba_cech`.

**Etykieta (label, target, $y$)** — to, czego chcemy się nauczyć przewidywać. Przy uczeniu *nadzorowanym* każda instancja ma etykietę; przy *nienadzorowanym* — nie.

### Podział danych
- **Zbiór uczący (training set)** — na nim model się uczy. Daje *oszacowanie błędu uczenia*.
- **Zbiór testujący (test set)** — sprawdzamy na nim, jak model radzi sobie z danymi, których nie widział. Daje *oszacowanie błędu generalizacji* (out-of-sample error).
- **Zbiór walidacyjny (validation set)** — używany w trakcie uczenia do strojenia hiperparametrów i decyzji (np. early stopping), żeby nie „podglądać" zbioru testującego.

Typowa proporcja ucz./test: **80% / 20%**. Często z części uczącej wydziela się jeszcze walidacyjny (np. 60/20/20).

> **Intuicja:** zbiór testujący to „prawdziwy egzamin". Jeśli używasz go do strojenia, model „uczy się na egzaminie" i ocena przestaje być uczciwa. Dlatego potrzebny jest osobny zbiór walidacyjny.

### Walidacja krzyżowa (k-fold cross-validation)
Dzielimy dane na **k** podzbiorów (folds). Po kolei każdy z nich gra rolę zbioru testowego, a pozostałe — uczącego. Powtarzamy $k$ razy i uśredniamy wyniki. Zaleta: lepsze, stabilniejsze oszacowanie jakości, mniej zależne od przypadkowego podziału.

### Entropia krzyżowa (cross-entropy)
Funkcja straty dla **klasyfikacji**. Mierzy, jak bardzo przewidywany rozkład prawdopodobieństw różni się od prawdziwego.
- Im pewniejsza i trafna predykcja, tym strata bliższa 0.
- Im pewniejsza, ale błędna predykcja — tym strata większa (model jest „karany" za pewną pomyłkę).
- W praktyce: dla wielu klas używamy *categorical / sparse categorical crossentropy*; w PyTorch `nn.CrossEntropyLoss` liczy ją wprost z logitów (surowych wyników), bez jawnego softmaxa — mniej obliczeń.

---

## 2. Metody oceny

### Macierz pomyłek (confusion matrix)
Dla klasyfikacji binarnej (klasa pozytywna vs negatywna):

|                     | Predykcja: negatywna | Predykcja: pozytywna |
| ------------------- | -------------------- | -------------------- |
| **Rzeczywista: neg.** | TN (true negative)   | FP (false positive)  |
| **Rzeczywista: poz.** | FN (false negative)  | TP (true positive)   |

- **TP** — pozytywna trafiona jako pozytywna.
- **TN** — negatywna trafiona jako negatywna.
- **FP** — negatywna błędnie uznana za pozytywną („fałszywy alarm").
- **FN** — pozytywna przeoczona („nie wykryto").

Idealny klasyfikator ma tylko TP i TN (zera poza przekątną).

### Dokładność (accuracy)
$$\text{accuracy} = \frac{TP+TN}{TP+TN+FP+FN} = \frac{\text{poprawne}}{\text{wszystkie}}$$

> **Pułapka:** dla niezbalansowanych zbiorów dokładność myli. Jeśli „5" stanowi 10% danych, to klasyfikator zawsze mówiący „to nie 5" ma 90% accuracy, a jest bezużyteczny. Dlatego patrzymy też na precyzję i czułość.

### Precyzja (precision) i czułość (recall)
- **Precyzja** $= \dfrac{TP}{TP+FP}$ — z tych, które oznaczyłem jako pozytywne, ile *naprawdę* jest pozytywnych. (Jak bardzo można ufać alarmom.)
- **Czułość / recall / sensitivity** $= \dfrac{TP}{TP+FN}$ — z wszystkich rzeczywiście pozytywnych, ile *wykryłem*. (Jak mało przeoczam.)

> **Kompromis:** zwykle podnosząc precyzję, obniżasz czułość i odwrotnie. Przykład: wykrywanie raka — wolimy wysoką czułość (nie przeoczyć chorego), nawet kosztem precyzji. Filtr spamu — wolimy wysoką precyzję (nie wrzucić ważnego maila do spamu).

### F1
$$F_1 = \frac{2}{\frac{1}{precision}+\frac{1}{recall}} = \frac{2\cdot precision\cdot recall}{precision+recall}$$
Jedna liczba łącząca precyzję i czułość (średnia harmoniczna). **Faworyzuje** klasyfikatory o *podobnej* precyzji i czułości — jeśli jedna jest bardzo niska, F1 też jest niskie.

### MSE i RMSE (regresja)
- **Błąd średniokwadratowy** $MSE = \dfrac{1}{m}\sum_{i=1}^{m}(\hat{y}_i - y_i)^2$ — średnia z kwadratów różnic między predykcją a prawdą. Kwadrat mocno karze duże błędy.
- **Pierwiastek błędu średniokwadratowego** $RMSE = \sqrt{MSE}$ — ta sama miara, ale w jednostkach etykiety (łatwiej interpretować).
- Pokrewne: MAE (średni błąd bezwzględny), MAPE (średni procentowy błąd — dobry, gdy chcemy błąd „w procentach", np. w szeregach czasowych).

---

## 3. Przeuczenie i niedouczenie

### Przeuczenie (overfitting)
Model działa **świetnie na danych uczących**, ale **słabo na testujących**. Nauczył się szczegółów i szumu zamiast ogólnej prawidłowości. Objaw: niski błąd uczenia, wysoki błąd generalizacji. Przyczyna: model zbyt złożony względem ilości/jakości danych.

**Jak walczyć:**
- uprościć model (mniej parametrów, np. liniowy zamiast wielomianu wysokiego stopnia),
- zmniejszyć liczbę cech,
- ograniczyć model przez **regularyzację** (zwykle przez hiperparametr),
- zebrać więcej danych,
- zmniejszyć szum (naprawić błędy, usunąć wartości odstające).

### Niedouczenie (underfitting)
Model jest **zbyt prosty** dla danych (np. liniowy do danych wyraźnie nieliniowych). Słabo działa zarówno na uczących, jak i testujących. Lekarstwo: bardziej złożony model, więcej/lepsze cechy, mniej regularyzacji.

### Kompromis obciążenie–wariancja (bias–variance tradeoff)
Błąd generalizacji rozkłada się na trzy składniki:
- **Obciążenie (bias)** — błąd ze zbyt prostych założeń modelu. Wysokie obciążenie → **niedouczenie**.
- **Wariancja (variance)** — nadmierna wrażliwość na drobne zmiany w danych uczących (uczenie się szumu). Wysoka wariancja → **przeuczenie**.
- **Błąd nieredukowalny (irreducible error)** — wynika z zaszumienia danych; nie da się go usunąć modelem, tylko czyszczeniem danych.

Zależność:
- **Zwiększenie złożoności** modelu → ↑ wariancja, ↓ obciążenie.
- **Zmniejszenie złożoności** → ↑ obciążenie, ↓ wariancja.

Cel: znaleźć punkt równowagi. **Regularyzacja** = celowe ograniczenie modelu, by zmniejszyć przeuczenie (np. redukcja stopnia wielomianu, ograniczenie wartości parametrów, ograniczenie głębokości drzewa).

### No Free Lunch Theorem (Wolpert, 1996)
Bez żadnych założeń o danych **nie da się z góry powiedzieć**, który model będzie najlepszy — trzeba je przetestować. W praktyce: poczyń rozsądne założenia o danych i sprawdź zawężony zbiór modeli. Aby porównać dwa modele — naucz oba i porównaj wyniki.
