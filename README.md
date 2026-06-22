# 🎓 Notatki ML — interaktywny kurs na egzamin

Interaktywna strona internetowa, która pomaga zrozumieć cały materiał na egzamin
z **uczenia maszynowego (2025/2026)**. Powstała na podstawie notatek wykładowych
i oficjalnego zakresu egzaminu — szczególnie dla osób, które chcą szybko nadrobić
pominięte wykłady i „poczuć” pojęcia, a nie tylko je przeczytać.

## ✨ Co tu jest

- **Osobna podstrona pod każdy plik notatek** (działy 01–11), z pełną teorią,
  wzorami renderowanymi przez KaTeX, tabelami i kodem.
- **Interaktywne moduły** na każdej podstronie — suwaki, kalkulatory i wizualizacje,
  które liczą się na żywo:

| Dział | Wybrane narzędzia interaktywne |
|---|---|
| 01 Dane i ocena | Laboratorium macierzy pomyłek (accuracy/precyzja/czułość/F1), wykres bias–wariancja |
| 02 Modele | Eksplorator/filtr modeli, KNN i wpływ *k*, kalkulator Giniego |
| 03 Metody zespołowe | Kalkulator Hard/Soft Voting, porównanie bagging/boosting/stacking |
| 04 Redukcja wymiarów | PCA — ile składowych zachować, klątwa wymiarowości |
| 05 Sieci + PyTorch | Kalkulator parametrów warstw gęstych, neuron forward-pass |
| 06 Uczenie sieci | Eksplorator funkcji aktywacji (+pochodne), harmonogramy LR |
| 07 CNN | Kalkulator rozmiaru wyjścia (padding/stride), demo konwolucji 2D, IoU |
| 08 RNN | Kalkulator parametrów SimpleRNN, 4 typy seq2seq, okna szeregów czasowych |
| 09 NLP | Suwak temperatury (softmax), demo tokenizacji |
| 10 Transformery | Interaktywna macierz uwagi z maską przyczynową, oś czasu GPT/BERT |
| 11 Zadania | Quiz (15 pytań) + generator zadań obliczeniowych z rozwiązaniami |

- **Śledzenie postępu** — oznaczaj działy jako opanowane, pasek postępu zapamiętuje
  stan w przeglądarce (localStorage).
- **Tryb jasny/ciemny**, wyszukiwarka działów, responsywność (mobile), spis treści
  z podświetlaniem aktywnej sekcji.
- **Działa w 100% offline** — biblioteki (marked, KaTeX) są dołączone lokalnie,
  treść notatek jest wbudowana, nie ma zależności od internetu.

## 🚀 Jak uruchomić

Najprościej — otwórz `index.html` w przeglądarce.

Albo uruchom lokalny serwer (zalecane, by uniknąć ograniczeń `file://`):

```bash
python3 -m http.server 8000
# następnie otwórz http://localhost:8000
```

## 🗂️ Struktura

```
index.html              # strona główna (kafelki działów, ściąga ze wzorów, wyszukiwarka)
zakres.html             # zakres egzaminu z linkami do działów
NN-*.html               # 11 podstron tematycznych (po jednej na plik notatek)
assets/
  style.css             # style + motyw jasny/ciemny
  app.js                # nawigacja, motyw, render Markdown+KaTeX, spis treści, postęp
  widgets.js            # wszystkie interaktywne moduły
  content.js            # treść notatek (wbudowana, generowana z notes/)
  vendor/               # marked + KaTeX (lokalnie, offline)
notes/                  # oryginalne pliki .md (źródło treści)
```

## 🔧 Aktualizacja treści

Treść stron pochodzi z plików w `notes/`. Po edycji notatek przebuduj `content.js`:

```bash
node -e 'const fs=require("fs");const ids=fs.readdirSync("notes").filter(f=>/^\d\d-.*\.md$/.test(f));const o={};ids.forEach(f=>o[f.replace(/\.md$/,"")]=fs.readFileSync("notes/"+f,"utf8"));fs.writeFileSync("assets/content.js","window.MD_CONTENT="+JSON.stringify(o)+";\n")'
```

---
Powodzenia na egzaminie! 💪
