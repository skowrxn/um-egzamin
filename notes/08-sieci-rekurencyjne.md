# 08 — Sieci rekurencyjne (RNN)

Zakres: **warstwy rekurencyjne i zasada działania, trening i jego problemy, sposoby wykorzystania (seq2seq, seq2vec, vec2seq, encoder-decoder), przygotowanie danych przy predykcji szeregów czasowych.**

## 1. Po co RNN?
Do przetwarzania **sekwencji** (dane uporządkowane w czasie/kolejności): szeregi czasowe (giełda, sterowanie, wykrywanie usterek), tekst, mowa. Najczęściej cel — **przewidywanie przyszłości** lub przetwarzanie sekwencji o zmiennej długości.

## 2. Neuron rekurencyjny — zasada działania
- Neuron otrzymuje sygnał nie tylko z wejścia, ale też ze **swojego poprzedniego wyjścia**.
- Krok czasowy $t$ = **ramka**.
- „Rozwinięcie w czasie" (**unrolling**) — pokazujemy ten sam neuron w kolejnych krokach jako łańcuch.

**Warstwa rekurencyjna:** w chwili $t$ przyjmuje wektor wejściowy $\mathbf{x}_{(t)}$ **oraz** wektor wyjściowy z poprzedniego kroku $\mathbf{h}_{(t-1)}$. Każdy neuron ma więc **dwa zestawy wag**: dla wejścia ($W_x$) i dla poprzedniego stanu ($W_h$).

**Komórka pamięci:** wyjście w chwili $t$ zależy od poprzednich wejść → neuron ma rodzaj **pamięci**. Zwykle krótka (~10 kroków). Wyjście komórki może różnić się od jej wewnętrznego stanu.

## 3. Liczba parametrów prostej warstwy RNN (zadanie egzaminacyjne)
Dla `SimpleRNN` z $n_h$ neuronami i wejściem o $n_x$ cechach:
$$\text{params} = \underbrace{n_h\cdot n_x}_{\text{wagi wejścia}} + \underbrace{n_h\cdot n_h}_{\text{wagi stanu}} + \underbrace{n_h}_{\text{biasy}}$$
(Liczba **kroków czasowych nie wpływa** na liczbę parametrów — wagi są współdzielone w czasie!) Rozpisany przykład w `11-zadania-przykladowe.md`.

## 4. Trening RNN i jego problemy
- **BPTT (backpropagation through time):** unrolling sieci + zwykła propagacja wsteczna przez wszystkie kroki czasowe.
- **Problem długich sekwencji:** sieć rozwinięta w czasie staje się **bardzo głęboka** → wraca problem **niestabilności gradientów** (znikanie/eksplozja). Po wielu krokach sieć **„zapomina"** początek sekwencji (pamięć krótkoterminowa).
- Rozwiązanie: komórki z **pamięcią długoterminową** (LSTM, GRU).

## 5. Komórki LSTM (Long Short-Term Memory)
Rozdzielają stan na dwa wektory: **$\mathbf{h}_{(t)}$** (krótkoterminowy) i **$\mathbf{c}_{(t)}$** (długoterminowy).
- Główna warstwa produkuje $\mathbf{g}_{(t)}$ z aktualnego wejścia i poprzedniego stanu ukrytego.
- Trzy **bramki** (gates) sterują przepływem informacji:
  - **forget gate $\mathbf{f}_{(t)}$** — co zapomnieć ze stanu długoterminowego,
  - **input gate $\mathbf{i}_{(t)}$** — co zapisać,
  - **output gate $\mathbf{o}_{(t)}$** — co wypuścić na wyjście.
- Dzięki bramkom LSTM uczy się, co warto pamiętać długo → radzi sobie z długimi zależnościami.
- W PyTorch: `nn.LSTM(input_size, hidden_size, batch_first=True)`.

## 6. Komórki GRU (Gated Recurrent Unit)
**Uproszczona** wersja LSTM:
- stan długo- i krótkoterminowy **połączone w jeden** wektor $\mathbf{h}_{(t)}$,
- jedna bramka $\mathbf{z}_{(t)}$ jednocześnie dla zapominania i wejścia (kasuje miejsce przed zapisem nowej wartości),
- bramka $\mathbf{r}_{(t)}$ decyduje, jaka część stanu trafia do warstwy głównej.
- Mniej parametrów niż LSTM, często podobna skuteczność.

## 7. Głębokie i dwukierunkowe RNN
- **Głębokie RNN:** kilka warstw rekurencyjnych jedna nad drugą — `nn.RNN(..., num_layers=3)`.
- **Dwukierunkowe RNN (bidirectional):** dwie warstwy — jedna czyta sekwencję od lewej do prawej, druga od prawej do lewej. Pomaga, gdy kontekst „z przodu" jest istotny (np. „the right arm" vs „the right to speak"). Ustawiamy `bidirectional=True`. Uwaga: zmienia rozmiar wejścia kolejnej warstwy gęstej (×2).

## 8. Sposoby wykorzystania RNN (typy zadań)
To częsty temat — **cztery schematy**:

| Typ | Wejście → wyjście | Przykład |
| --- | --- | --- |
| **sequence-to-sequence** | sekwencja → sekwencja | predykcja szeregu czasowego (na każdym kroku przewiduje następny) |
| **sequence-to-vector** | sekwencja → jeden wektor | analiza sentymentu (cała recenzja → ocena) |
| **vector-to-sequence** | jeden wektor → sekwencja | opis obrazu słowami (obraz → zdanie) |
| **encoder-decoder** | sekwencja → wektor → sekwencja | tłumaczenie maszynowe (całe zdanie → wektor → tłumaczenie) |

> **Czemu nie zawsze seq2seq przy tłumaczeniu?** Bo kolejność słów w językach się różni — lepiej najpierw „przeczytać" całe zdanie (encoder → wektor kontekstu), a potem generować tłumaczenie (decoder).

## 9. Przygotowanie danych przy predykcji szeregów czasowych
Kluczowa technika — **okna (windows)**:
- Dzielimy długi szereg na **okna** o stałej długości (`window_length`). Każde okno to wejście, a **kolejna wartość po oknie** to etykieta (cel).
- W PyTorch robi się to własną klasą `Dataset`, której `__getitem__` zwraca `(okno, następna_wartość)`, a `__len__` = `len(series) - window_length`.
- Dla seq2seq etykiety to fragment przesunięty o 1 krok.
- Dane zwykle **normalizujemy** (np. dzielimy przez stałą / standaryzujemy).

**Metryki i baseline'y (z wykładu CTA):**
- **MAE** (średni błąd bezwzględny), **MAPE** (średni procentowy błąd — dobrze oddaje poziom błędu w %).
- Naiwny baseline: przewidź wartość sprzed tygodnia (`diff(7)`).
- Mniej naiwny: model statystyczny **ARMA/ARIMA** (z sezonowością).
- Potem porównujemy z RNN/LSTM/GRU.

**Schemat modelu RNN do predykcji (PyTorch):**
```python
class SimpleRnnModel(nn.Module):
    def __init__(self, input_size, hidden_size, output_size):
        super().__init__()
        self.rnn = nn.RNN(input_size, hidden_size, batch_first=True)
        self.output = nn.Linear(hidden_size, output_size)
    def forward(self, X):
        outputs, last_state = self.rnn(X)
        return self.output(outputs[:, -1])  # bierzemy wyjście z ostatniego kroku
```
