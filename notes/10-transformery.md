# 10 — Architektura transformerów i czatboty

Zakres: **koncepcja architektury, różnice względem modeli rekurencyjnych (+wady/zalety), zastosowania modeli encoder-only i decoder-only, problemy budowy czatbotów, warianty modeli (tradycyjne + konwersacyjne/zadaniowe).**

## 1. Koncepcja — "Attention Is All You Need" (2017)
Transformer to model **encoder-decoder**, który działa jak wcześniejszy model rekurencyjny z uwagą, **ale bez warstw rekurencyjnych**. Zaproponowany do tłumaczenia (NMT), szybko okazał się uniwersalny.

**Encoder:** stopniowo **przekształca** reprezentacje tokenów, aż każdy token „nasiąknie" znaczeniem **w kontekście całego zdania** („I'm like a cat" vs „I like my cat"). Każda warstwa przyjmuje i zwraca tensor o kształcie `[wsad, max_długość, wymiar_osadzenia]`.

**Decoder:** korzysta z bogatych, kontekstowych danych enkodera **oraz** z dotychczas wygenerowanego wyjścia. Wyjście dekodera ma kształt `[wsad, max_długość, wielkość_słownika]` (logity dla każdego tokenu).

## 2. Co nowego względem RNN?
- **Brak rekurencji i konwolucji** — tylko warstwy gęste i uwaga. Mniej problemów z treningiem, łatwiej **zrównoleglić** (cała sekwencja przetwarzana naraz, nie krok po kroku).
- **Multi-head attention (MHA)** — nowy mechanizm uwagi.
- **Self-attention** w enkoderze: aktualizuje reprezentację tokenu patrząc na **wszystkie** tokeny tego samego zdania.
- **Masked MHA** w dekoderze: to samo, ale **nie patrzy na tokeny „przyszłe"** — warstwa **przyczynowa (causal)**; inaczej decoder „oszukiwałby", podglądając odpowiedź.
- **Cross-attention** (wyższa MHA w dekoderze): „spojrzenie" na wyjście enkodera (*soccer + el → fútbol*).
- **Kodowania pozycyjne (positional encodings):** ponieważ warstwy gęste/uwaga nie znają kolejności, dodaje się informację o **pozycji tokenu** w zdaniu.

### Wady i zalety vs RNN
**Zalety:** równoległość (szybki trening), brak problemu znikających gradientów w czasie, lepiej radzi sobie z **długimi zależnościami** (każdy token „widzi" każdy inny od razu), świetna skalowalność.
**Wady:** koszt uwagi rośnie **kwadratowo** z długością sekwencji ($L^2$); duże zapotrzebowanie na pamięć i dane; brak wbudowanego pojęcia kolejności (stąd kodowania pozycyjne); mniejsza wytłumaczalność.

## 3. Scaled dot-product attention
$$\text{Attention}(\mathbf{Q},\mathbf{K},\mathbf{V}) = \text{softmax}\!\left(\frac{\mathbf{Q}\mathbf{K}^\top}{\sqrt{d_k}}\right)\mathbf{V}$$
- $\mathbf{Q}$ (query), $\mathbf{K}$ (key) — $d_k=d_q$; $\mathbf{V}$ (value) — $L_v=L_k$.
- $\mathbf{Q}\mathbf{K}^\top$ ma kształt $[L_q, L_k]$ i zawiera **oceny podobieństwa** każdej pary query/key; do każdego wiersza stosujemy softmax.
- $\frac{1}{\sqrt{d_k}}$ — współczynnik **skalujący**, by softmax się nie nasycił.
- **Maskowanie:** niechciane pary (np. przyszłe tokeny w dekoderze, padding) maskujemy, dodając bardzo dużą liczbę ujemną (`-inf`) → softmax daje tam 0.

## 4. Multi-Head Attention (MHA)
Zbiór równoległych warstw dot-product attention (**głowy / heads**); ich wyjścia są **konkatenowane**.
**Motywacja:** przy jednej warstwie uwagi model musiałby „w jednym strzale" uchwycić wszystko (znaczenie słowa, że to czasownik, czas, pozycję). Przy MHA **każda głowa skupia się na innym aspekcie**.
- W PyTorch: `nn.MultiheadAttention` (z opcjami `batch_first`, `need_weights`, `is_causal`).
- `embed_dim` dzielony jest między głowy: wymiar na głowę $d = \text{embed\_dim}/h$.

## 5. Ewolucja modeli — i podział na encoder-only / decoder-only
- **2018 — GPT (OpenAI):** sam **dekoder** → świetny do **generowania** tekstu.
- **2018 — BERT (Google):** sam **enkoder** → świetny do **analizy** języka.

### Modele encoder-only (BERT)
**BERT = Bidirectional Encoder Representations from Transformers.**
- Dobry do: **klasyfikacji zdań, klasyfikacji tokenów (NER), odpowiadania na pytania**.
- **Architektura:** BERT-base — 12 bloków enkodera, 12 głów, osadzenia 768-wymiarowe; BERT-large — 24 bloki, 16 głów, 1024 wymiary; wejście do 512 tokenów.
- **Wstępny trening (self-supervised pretraining)** na dużym korpusie, dwa zadania:
  - **MLM (Masked Language Model):** ~15% tokenów zastępowanych `[MASK]` (z tego część losowymi tokenami / pozostawiana) — model uczy się przewidywać zamaskowane słowa,
  - **NSP (Next Sentence Prediction):** czy zdanie jest naturalną kontynuacją poprzedniego (token klasy `[CLS]` na początku → klasyfikator binarny).
- Po pretreningu **transfer learning** — wystarczy mały zbiór danych i krótki fine-tuning, by przystosować BERT do konkretnego zadania (sentyment, NER, MCQA, podobieństwo zdań — SBERT).

### Modele decoder-only (GPT)
**GPT = Generative Pre-Training.** Przewiduje **kolejny token** (jak zwykły dekoder). Świetny do generowania tekstu/kodu, odpowiadania na pytania, czatbotów.
- **GPT-1 (2018):** 12 warstw dekodera, osadzenia 768-wym., 12 głów, **117 mln** parametrów; fine-tuning do wielu zadań.
- **GPT-2 (2019):** do **1,5 mld** parametrów; trenowany na *WebText*; **zero-shot learning** — radzi sobie bez fine-tuningu (np. streszcza po „TL;DR", odpowiada po „A:"). Podwajanie parametrów daje stałą poprawę (zależność logarytmiczno-liniowa).
- **GPT-3 (2020):** ~**40 mld** parametrów (wykład), zbiór 570 GB; mocne **few-shot / one-shot learning** — uczy się z kilku przykładów podanych **w samym prompcie**.

## 6. Czatboty
- **Listopad 2022:** OpenAI publikuje **ChatGPT** (na GPT-3.5-turbo). Potem Perplexity, Google Gemini, **Anthropic Claude**, Mistral AI, DeepSeek itd.
- Modele **frontier** są często zamknięte (dostęp przez UI/API); istnieją też modele **open weights** (np. DeepSeek R1, Mistral-7B).

### Problemy budowy czatbotów
Zwykły model językowy (sam dekoder) **przewiduje kolejny token**, ale nie umie z natury prowadzić rozmowy, wykonywać poleceń ani odmawiać — stąd potrzeba **fine-tuningu konwersacyjnego/zadaniowego**.

### Fine-tuning do konwersacji (procedura InstructGPT, OpenAI 2022)
1. **SFT (Supervised Fine-Tuning):** dostrajanie danymi z zapisami rozmów, parami pytanie-odpowiedź, przykładami kodu, scenariuszami role-playing, **odmowami**. Zwykłe uczenie nadzorowane, ale stratę często liczymy **tylko dla tokenów odpowiedzi** (*loss masking*).
2. **Fine-tuning na preferencjach użytkowników:**
   - **RLHF (Reinforcement Learning from Human Feedback)** — techniki uczenia przez wzmacnianie,
   - **DPO (Direct Preference Optimization)** — użytkownik dostaje dwie odpowiedzi i wybiera lepszą; model uczy się bezpośrednio na preferencjach.

**DPO — funkcja straty:**
$$J(\theta) = -\log\sigma\big[\beta(\delta(y_c)-\delta(y_r))\big],\quad \delta(y)=\log p_\theta(y\mid x)-\log p_{\text{ref}}(y\mid x)$$
gdzie $y_c$ — odpowiedź wybrana, $y_r$ — odrzucona; hiperparametr $\beta$ (~0,1–0,5) pilnuje, by model nie oddalił się za bardzo od modelu referencyjnego. Biblioteka **TRL (Transformer Reinforcement Learning)** implementuje SFT i DPO.

### Warianty modeli
- **Tradycyjne (base):** tylko przewidują kolejny token (do generowania/uzupełniania).
- **Konwersacyjne/zadaniowe (`instruct` / `chat`):** dostrojone (SFT + RLHF/DPO) do prowadzenia rozmowy i wykonywania poleceń.

## 7. Inne argumenty generowania (przypomnienie)
W `generate()` modeli HF: `do_sample`, `temperature`, `top_k`, `top_p`, `num_beams` — sterują kreatywnością i jakością generowanego tekstu (szczegóły w `09-przetwarzanie-tekstu.md`).
