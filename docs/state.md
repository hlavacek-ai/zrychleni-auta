# Stav projektu

## Aktuální stav
- Aplikace je implementována ve Vite + React (`src/App.jsx`, `src/index.css`, `index.html`).
- Používá vyčištěný PNG obrázek červeného Mini Cooperu s bílou střechou (`public/car.png`).
- Fyzikální model umožňuje v kartě Ovládání přepínat mezi rozjezdem z klidu (`v = 0`) a rozjetým autem (`v > 0`, `INITIAL_SPEED_MPS = 2.5` m/s), s mírnou fluktuací zrychlení (±10 %) pro náhodně zvolenou dobu jízdy 14, 16, 18 nebo 20 s a normalizací na přesných `100 m`.
- Fáze odměřování obsahuje informační dialog s hodnotou dráhy a potvrzovacím tlačítkem `Zapsat`; tabulka dole zobrazuje kromě času, celkové dráhy a rychlosti (`0.0` nebo `-` v čase `0 s` dle zvoleného režimu) také řádky `Přírůstek dráhy [m]` a `Přírůstek rychlosti [m/s]`.
- Grafy v Recharts zobrazují lomené čáry se samostatnými pravými osami pro rychlost a zrychlení a skrytím neaktivních os; rychlost i zrychlení jsou výchozím stavem (včetně po `Reset`) nezaškrtnuté.
- **Nasazení na GitHub Pages:**
  - `vite.config.js` používá relativní `base: './'`, obrázek auta a ikona používají `BASE_URL`/relativní cestu.
  - Přidán workflow `.github/workflows/deploy.yml` pro automatické nasazení větve `main` na `https://hlavacek-ai.github.io/zrychleni-auta/`.
- **Podpora tabletů:**
  - `MeasurementOverlay` vyčleněna mimo `App` a převedena na `PointerEvents` s `touch-action: none`, poměrovými souřadnicemi a kalibrací na rozsah `width - carWidth`.
  - Přidáno sledování změny velikosti kontejneru (`ResizeObserver`) a dynamický výpočet šířky auta při změně orientace obrazovky.
  - Responzivní layout v `src/index.css` pro tablety na šířku i na výšku, bezpečné dotykové cíle (min. 44 px pro tlačítka, záložky i checkboxy na hrubém ukazateli) a zachované `safe-area-inset-*` v `index.html` a `src/index.css`.

## Další kroky
- Opakovaná kontrola agentem kontrolorem a ověření v prohlížeči v tabletovém rozlišení.
