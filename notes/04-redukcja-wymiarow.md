# 04 — Redukcja wymiarów

Zakres egzaminu: **cele, metody, wpływ na proces uczenia, ograniczenia.**

## 1. Po co redukować wymiary? (cele)
Przejście z przestrzeni **wysokowymiarowej** (dużo cech) do **niskowymiarowej**:
- **zmniejszenie liczby cech** → przyspieszenie uczenia i predykcji,
- walka z **„klątwą wymiarowości"** — im więcej cech, tym **znacznie** więcej instancji potrzeba, by dobrze pokryć przestrzeń (dane stają się rzadkie),
- **wizualizacja** danych (redukcja do 2D/3D),
- **kompresja** (efekt uboczny),
- usunięcie cech nieistotnych i silnie skorelowanych.

## 2. Projekcja
Rzutowanie danych na podprzestrzeń o niższej wymiarowości. Działa dobrze, gdy:
- dane leżą blisko jakiejś hiperpłaszczyzny,
- niektóre cechy są nieistotne,
- niektóre cechy są silnie skorelowane (niosą tę samą informację).

**Problem:** czysta projekcja może „spłaszczyć" dane, które mają **zakręcony** kształt (np. zwinięte) — wtedy różne punkty nałożą się na siebie. Stąd potrzeba metod rozmaitościowych.

## 3. Rozmaitość (Manifold)
**Rozmaitość** to kształt o niższej wymiarowości „zanurzony" w przestrzeni o wyższej wymiarowości (np. zwinięta 2-wymiarowa kartka w przestrzeni 3D — „zawijana bułeczka", swiss roll). Założenie rozmaitościowe: realne dane wysokowymiarowe często leżą blisko takiej niskowymiarowej rozmaitości — chcemy ją „rozwinąć".

## 4. PCA — Analiza głównych składowych (Principal Component Analysis)
**Zasada:**
1. Znajdź hiperpłaszczyznę **najbliżej** instancji.
2. Zrzutuj na nią instancje, **zachowując jak najwięcej zmienności (wariancji)** danych.
3. Równoważnie: minimalizuj średniokwadratową odległość między danymi oryginalnymi a projekcją.
- **Uwaga:** dane muszą być **wycentrowane** (scikit-learn robi to automatycznie).

**Jak liczone (SVD):** standaryzacja (średnia każdej cechy = 0) → macierz kowariancji → wartości i wektory własne → sortowanie malejąco wg wartości własnych. Wektor własny o **największej** wartości to **pierwsza składowa główna**, kolejne — następne składowe.

**Ile wymiarów zostawić?**
- `explained_variance_ratio_` — ile zmienności wyjaśnia każda składowa.
- Można podać liczbę składowych (`n_components=2`) albo **procent zachowanej zmienności** (`n_components=0.95` → tyle składowych, by zachować 95% wariancji).

**Transformacja odwrotna** (`inverse_transform`) — przybliżona rekonstrukcja oryginału (część informacji bezpowrotnie utracona).

**Które stare cechy są ważne dla nowej składowej?** Patrzymy na `components_` (największa wartość bezwzględna wskazuje cechę). Podejście naiwne — problem, gdy kilka starych wymiarów jest istotnych dla jednego nowego.

**Wpływ na uczenie i kompresja:**
- mniej wymiarów → szybsze uczenie i mniej pamięci (np. MNIST 784 → 154 wymiary przy zachowaniu 95% wariancji),
- **Złożoność zwykłego PCA jest wysoka:** $O(m n^2) + O(n^3)$ ($m$ — instancje, $n$ — wymiary) — bywa wolne.

**Warianty szybsze:**
- **Randomized PCA** — szybsze przybliżenie ($O(m d^2)+O(d^3)$); trzeba podać liczbę wymiarów `d`.
- **Incremental PCA** — działa na mini-batchach, **out-of-core**, na strumieniach; trzeba podać liczbę wymiarów.

## 5. LLE — Locally Linear Embedding (metoda rozmaitościowa)
**Zasada:**
1. Dla każdej instancji $x^{(i)}$ znajdź $k$ najbliższych sąsiadów.
2. Wyraź $x^{(i)}$ jako liniową kombinację (regresję liniową) sąsiadów.
3. Zmapuj na przestrzeń $d$-wymiarową, zachowując te lokalne zależności liniowe.

- Dobrze **rozwija** rozmaitości (np. swiss roll → płaska wstęga).
- **Ograniczenie:** zachowuje odległości **lokalne**, ale **nie globalne**; transformacja odwrotna nie jest trywialna.

## 6. Ograniczenia redukcji wymiarów (podsumowanie)
- Zawsze **tracimy część informacji** — wynik to przybliżenie.
- Niektóre metody (LLE, t-SNE) nie mają prostej transformacji odwrotnej.
- Nowe wymiary bywają **trudne do interpretacji** (kombinacje starych cech) — spadek wytłumaczalności.
- PCA łapie tylko **liniowe** zależności i wymaga centrowania; metody rozmaitościowe radzą sobie z nieliniowymi, ale są wolniejsze i wrażliwe na hiperparametry (np. liczbę sąsiadów).
- Redukcja **przed** uczeniem może przyspieszyć i odszumić, ale może też usunąć użyteczny sygnał — zawsze warto porównać wyniki z/bez redukcji.
