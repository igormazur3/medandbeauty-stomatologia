# MED&BEAUTY: landing page'e (3 branże, 9 stron)

Czysty HTML, CSS i JavaScript, bez zależności. Do podglądu wystarczy GitHub Pages, docelowo strony trafiają do szablonu WordPress/WooCommerce.

```
index.html                 lista stron do podglądu (nie wdrażać)
pielegniarstwo/            advertorial.html, produkt.html, kolekcja.html
fizjoterapia/              jw.
beauty/                    jw.
assets/css/mb.css          wspólne style
assets/js/mb.js            koszyk, szybki zakup, filtry, karta produktu, formularz
assets/fonts, assets/img   Rational (webfonty ze sklepu), logo, favicon
```

## Przed publikacją w sklepie

1. Usuń `<meta name="robots" content="noindex">` i dodaj `canonical` z docelowym adresem.
2. Podmień ramki `.ph` na zdjęcia z sesji. Lista jest niżej.
3. Zasil ceny, warianty i stany z WooCommerce. W HTML i w `#mb-data` jest stan sklepu z 29.12.2026, który sam się nie odświeża.
4. Wpisz adres odbiorcy w `data-endpoint` formularza `#crew-form` (strony `kolekcja.html`).
5. Podepnij GTM i Pixel. Na stronach nie ma żadnych tagów.
6. Sprawdź dodanie do koszyka na środowisku testowym: jeden produkt, komplet i wariant bez stanu.

## Koszyk

Na domenie `medandbeauty.com` przycisk wysyła `POST /?wc-ajax=add_to_cart` z ID wariantu w `product_id` i ilością 1. Komplet to dwa zapytania, jedno po drugim. Po sukcesie skrypt wywołuje zdarzenie `added_to_cart` (jQuery), więc licznik koszyka w motywie powinien się odświeżyć. Jeśli WooCommerce zwróci błąd, użytkownik zobaczy, którego wariantu nie dodano, i link do karty w sklepie.

Poza tą domeną działa tryb podglądu: nic nie trafia do koszyka. Domenę testową dopisz w stałej `LIVE` na początku `mb.js`.

Test był robiony na zamockowanej odpowiedzi WooCommerce, nie na żywym koszyku.

## Dane produktów (`#mb-data`)

`models.{klucz}.colors[].v` to lista wariantów: `[ID wariantu, rozmiar, wzrost, dostępny 1/0]`. Dodatkowo `n` nazwa koloru, `h` hex ze sklepu, `f` grupa kolorów w selektorze, `u` adres karty, `i` i `g` zdjęcia. `sizes` to tabele rozmiarów z kart produktów.

Zdjęcia ładują się z `medandbeauty.com/wp-content/uploads`, w miniaturach generowanych przez WordPress.

## Zdarzenia

Każdy przycisk ma `data-event` i `data-location`. Skrypt sam wysyła do `dataLayer`:

| event | kiedy |
| --- | --- |
| `add_to_cart` | po udanym dodaniu do koszyka, format GA4 `ecommerce` |
| `selector_filter` | po zmianie wyboru w selektorze |
| `generate_lead` | po udanym wysłaniu formularza CREW |

Kliknięcie przycisku zakupu ma `data-event="add_to_cart_click"`, żeby nie liczyć go jako dodania. Jeśli sklep wysyła już własne `add_to_cart`, zostaw jedno źródło.

## Linki z reklam z gotowym wyborem

`kolekcja.html?rola=...&typ=...&kolor=...`

- rola: pielęgniarstwo `oddzial`, `gabinet`, `polozna`; fizjoterapia `damska`, `meska`; beauty `kosmetologia`, `stylizacja`, `makijaz`, `podologia`, `salon`
- typ: `gora`, `spodnie`, `fartuch` (tylko beauty), `warstwy`
- kolor: `jasne`, `brazy`, `niebieskie`, `zielenie`, `roze`, `czarny`

Przykład dla linii męskiej: `fizjoterapia/kolekcja.html?rola=meska`

## Zdjęcia do uzupełnienia

Kody odpowiadają arkuszowi materiałów. Podpis pod zdjęciem: imię, zawód, wzrost, rozmiar.

| strona | kod | kadr |
| --- | --- | --- |
| pielegniarstwo/advertorial | S1.1 | Pielęgniarka na zmianie, w ruchu: kadr 4:5, prawdziwa osoba z zawodu, widoczne kieszenie; podpis: imię, zawód, wzrost, rozmiar |
| pielegniarstwo/advertorial | W.2 | Iga Hoffman w szwalni: portret 4:5 |
| pielegniarstwo/produkt | S1.1 | Bluzka Flex na oddziale: kadr 4:5, pielęgniarka przy pracy, widoczne kieszenie; podpis: imię, zawód, wzrost, rozmiar |
| pielegniarstwo/produkt | W.6 | Zespół w jednym kolorze: kadr 3:2, kobiety i mężczyzna w tym samym granacie, wnętrze przychodni |
| pielegniarstwo/kolekcja | W.6 | Zespół w jednym kolorze: kadr 3:2, kobiety i mężczyzna w tym samym granacie, wnętrze przychodni |
| fizjoterapia/advertorial | S2.1 | Test w ruchu: przysiad przy macie: kadr 4:5, fizjoterapeutka z pacjentem; docelowo kadr z wideo „Test w ruchu”; podpis: imię, zawód, wzrost, rozmiar |
| fizjoterapia/advertorial | S2.3 | Fizjoterapeuta przy pracy z pacjentem: kadr 4:5, męska sylwetka w ruchu; podpis: imię, zawód, wzrost, rozmiar |
| fizjoterapia/advertorial | W.2 | Iga Hoffman w szwalni: portret 4:5 |
| fizjoterapia/produkt | S2.1 | Bluzka Flex w pracy z pacjentem: kadr 4:5, skłon nad leżanką albo przysiad; podpis: imię, zawód, wzrost, rozmiar |
| fizjoterapia/produkt | W.6 | Fizjoterapeutka i fizjoterapeuta w jednym kolorze: kadr 3:2, granat lub czerń, gabinet rehabilitacji |
| fizjoterapia/kolekcja | W.6 | Fizjoterapeutka i fizjoterapeuta w jednym kolorze: kadr 3:2, granat lub czerń, gabinet rehabilitacji |
| beauty/advertorial | S3.2 | Kosmetolożka przygotowuje zabieg: kadr 4:5, wnętrze gabinetu, tunika w kolorze pasującym do wystroju; podpis: imię, zawód, wzrost, rozmiar |
| beauty/advertorial | W.2 | Iga Hoffman w szwalni: portret 4:5 |
| beauty/produkt | S3.1 | Jeden kolor, trzy sylwetki: kadr 4:5, trzy kosmetolożki w tym samym kolorze; podpis: imię, zawód, wzrost, rozmiar |
| beauty/produkt | S3.3 | Zespół salonu w jednym kolorze: kadr 3:2, trzy do sześciu osób, haft logo na piersi, wnętrze salonu |
| beauty/kolekcja | S3.3 | Zespół salonu w jednym kolorze: kadr 3:2, trzy do sześciu osób, haft logo na piersi, wnętrze salonu |
