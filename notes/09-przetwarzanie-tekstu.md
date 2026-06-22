# 09 — Przetwarzanie tekstu (NLP)

Zakres: **tokenizacja, osadzenia (rola, charakterystyka, wykorzystanie), generowanie tekstu, analiza tekstu (m.in. sentyment), biblioteki Hugging Face (`datasets`, `tokenizers`, `transformers`), maski uwagi i padding/packing, architektura encoder-decoder przy tłumaczeniu, zasada działania mechanizmu uwagi.**

## 1. Dlaczego tekst jest trudny?
Posługiwanie się językiem to jedna z najwyższych umiejętności poznawczych — Test Turinga dotyczy właśnie **tekstu**. Do niedawna dominowały RNN; dziś wyprzedziły je **transformery** (ale bez zrozumienia RNN trudno zrozumieć transformery). Typowe zadania: **uzupełnianie/generowanie tekstu, klasyfikacja (np. analiza sentymentu), tłumaczenie maszynowe**.

## 2. Tokenizacja
**Tokenizacja** = dzielenie tekstu na mniejsze jednostki (**tokeny**), które model rozumie.
- **Znak po znaku** — proste, ale same znaki niewiele znaczą (ograniczone zastosowanie, np. `char-rnn` generujący tekst znak po znaku).
- **Słowa** — duży słownik, problem z rzadkimi/nieznanymi słowami.
- **Subword (podsłowa)** — kompromis. Model mógł nie widzieć „smartest", ale zna „smart" + „est".

**Metody subword:**
- **BPE (Byte Pair Encoding):** scala najczęściej występujące **pary** znaków, aż słownik osiągnie żądany rozmiar.
- **BBPE (Byte-level BPE):** pracuje na **bajtach** (nie znakach) — nigdy nie zwróci tokenu `<unk>`, jeśli ma w słowniku wszystkie 256 wartości bajtu (emoji = 4 bajty!). Spacje zastępuje znakiem specjalnym (zachowuje informację o spacjach — w odróżnieniu od pre-tokenizera `WhiteSpace`, który spacje gubi).
- **WordPiece:** dodaje parę o najwyższym **wyniku** (nie najczęstszą): $\text{score}(AB)=\frac{\text{freq}(AB)}{\text{freq}(A)\cdot\text{freq}(B)}\cdot\text{len(vocab)}$.
- **Unigram LM:** startuje od **dużego** słownika i usuwa najmniej użyteczne tokeny, aż osiągnie żądany rozmiar.

**Biblioteka `tokenizers` (Hugging Face)** pozwala trenować własne tokenizery; można też „wyjąć" gotowy tokenizer z modelu (np. GPT-2, BERT) i użyć go.

## 3. Osadzenia (embeddings)
**Problem:** nie podajemy modelowi surowych ID tokenów, bo modele zakładają, że **bliskość wartości = podobieństwo** (jak przy kodowaniu kolorów liczbami: czerwony < niebieski < zielony nie ma sensu).
**Rozwiązanie tradycyjne:** *one-hot encoding* — ale ma problem **skali** (słownik 50 000 → wektor 50 000-elementowy).
**Osadzenia (embeddings):** **zwarte** (gęste) reprezentacje wektorowe — np. **300** zamiast 50 000 wymiarów.

**Rola i charakterystyka:**
- Można je **trenować** (*representation learning*) — wtedy podobne koncepcje **zbliżają się** do siebie w przestrzeni.
- **Osadzenia słów (word embeddings)** mają wymiary zbliżające się do **osi semantycznych**:
  - *King − Man + Woman ≈ Queen*, *Madrid − Spain + France ≈ Paris*,
  - **uwaga na uprzedzenia (bias):** *Doctor − Man + Woman ≈ Nurse* — modele dziedziczą stereotypy z danych.
- W PyTorch: warstwa `nn.Embedding` (matematycznie ≈ one-hot + warstwa gęsta).
- **Problem braku kontekstu (klasyczne osadzenia):** słowo „right" ma to samo osadzenie w „left and right" i „right and wrong". Rozwiązanie — osadzenia **kontekstowe** (np. z modelu BERT, gdzie reprezentacja zależy od całego zdania).

## 4. Generowanie tekstu
Model generuje token po tokenie:
- **Greedy decoding (zachłannie):** zawsze wybiera najbardziej prawdopodobny token i dokleja. Problem: **częste powtórzenia**.
- **Sampling:** losujemy token wg prawdopodobieństw (`torch.multinomial`) — bardziej zróżnicowane.
- **Temperatura:** logity dzielimy przez temperaturę; **wyższa** = większa szansa na mniej prawdopodobne tokeny (bardziej „kreatywnie"/chaotycznie), niższa = bardziej zachowawczo.
- Inne (w `generate()`): `top_k` (tylko $k$ najlepszych tokenów), `top_p` (najmniejszy zbiór tokenów o łącznym prawdopodobieństwie $p$), `num_beams` (beam search).

## 5. Analiza tekstu — sentyment
**Analiza sentymentu** = klasyfikacja, czy tekst jest pozytywny/negatywny (typ **sequence-to-vector**). Przykład: zbiór **IMDb** (50 000 recenzji filmów z etykietą). Model: osadzenia → RNN/GRU → warstwa gęsta → klasa.

**Biblioteki Hugging Face:**
- **`datasets`** — dostęp do setek tysięcy zbiorów (m.in. IMDb).
- **`tokenizers`** — tokenizacja (trenowanie, gotowe tokenizery).
- **`transformers`** — mnóstwo gotowych modeli (NLP, obraz, dźwięk); można wyjąć tokenizer lub użyć całego modelu; `Trainer API` (łatwy fine-tuning: checkpointy, GPU, logowanie), `pipeline` (gotowe zadania).

## 6. Maski uwagi, padding i packing
- **Padding:** w jednym wsadzie sekwencje mają różną długość → krótsze **dopełniamy** specjalnym tokenem paddingu, by miały równą długość (wymóg tensorów).
- **Problem:** model nie powinien „zwracać uwagi" na padding; jeśli dostanie dużo tokenów paddingu, może „zapomnieć" treść.
- **Maska uwagi (attention mask):** wektor 0/1 wskazujący, które tokeny są prawdziwe (1), a które to padding (0) — model je ignoruje. (Suma jedynek w masce = rzeczywista długość próbki.)
- **Packing (packed sequences):** specjalna struktura danych dla wsadów o różnych długościach — RNN pomija padding. Funkcje `pack_padded_sequence` i `pad_packed_sequence`.

## 7. Tłumaczenie maszynowe: architektura encoder-decoder
**Schemat (NMT — Neural Machine Translation):**
- **Encoder** czyta zdanie źródłowe i koduje je w wektor(y) kontekstu.
- **Decoder** generuje tłumaczenie token po tokenie.
- Pierwszy token wejścia dekodera to **SoS (start-of-sequence)**, koniec sygnalizuje **EoS (end-of-sequence)**.
- Na każdym kroku warstwa gęsta dekodera emituje **logity dla każdego tokenu** w słowniku docelowym.

**Teacher forcing (przy treningu):** na wejście dekodera podajemy to, co **powinien był** wygenerować (prawdziwe tłumaczenie przesunięte) — przyspiesza trening. Przy **inferencji** (gdy nie znamy odpowiedzi) karmimy model tym, co sam wyemitował.

**Beam search:** zamiast wybierać zachłannie 1 token, utrzymujemy $k$ najlepszych „ścieżek" (wstęg) i rozwijamy je równolegle — lepsze tłumaczenia niż greedy.

## 8. Mechanizm uwagi (attention) — zasada działania
**Problem prostego encoder-decoder:** całe zdanie ściśnięte w jeden wektor — przy długich zdaniach decoder „gubi" początek.
**Pomysł (Bahdanau, Cho, Bengio, 2014):** pozwól dekoderowi **na każdym kroku skupić się na odpowiednich słowach** zdania źródłowego. Skraca ścieżkę np. od „soccer" do „fútbol".

**Jak działa:**
- Do dekodera trafia nie tylko ostatni stan enkodera, ale **wszystkie jego wyjścia**.
- Liczona jest **ważona suma** tych wyjść; wagi $\alpha_{(t,i)}$ pochodzą z małej sieci (**warstwa uwagi / model wyrównujący**).
- Terminologia **query / key / value**:
  - **query** = stan ukryty dekodera,
  - **key** = wyjścia enkodera,
  - **value** = również wyjścia enkodera.

**Warianty:**
- **Uwaga Bahdanau (additive / concatenative):** warstwa uwagi łączy stan dekodera i wyjścia enkodera.
- **Uwaga Luonga (multiplicative):** używa **iloczynu skalarnego** wyjść enkodera i stanu dekodera — dobra miara podobieństwa, szybka na nowoczesnym sprzęcie; wektory muszą mieć ten sam wymiar. Luong użył też bieżącego stanu $\mathbf{h}_{(t)}$ zamiast poprzedniego — upraszcza proces.

> To właśnie mechanizm uwagi stał się fundamentem **transformerów** (patrz `10-transformery.md`).
