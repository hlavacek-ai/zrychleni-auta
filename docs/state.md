# Stav projektu

## Aktuální stav
- Aplikace je implementována ve Vite + React (`src/App.jsx`, `src/index.css`, `index.html`).
- Používá vyčištěný PNG obrázek červeného Mini Cooperu s bílou střechou (`public/car.png`).
- Fyzikální model generuje zrychlený pohyb s nenulovou počáteční rychlostí (`INITIAL_SPEED_MPS = 2.5` m/s) a mírnou fluktuací (±10 %) pro náhodně zvolenou celkovou dobu jízdy 14, 16, 18 nebo 20 s a je normalizován na přesných `100 m` (1. krok má cca 5,5–6,3 m).
- Fáze odměřování obsahuje informační dialog s hodnotou dráhy a potvrzovacím tlačítkem `Zapsat`; tabulka dole zobrazuje kromě času, celkové dráhy a rychlosti (`-` v čase `0 s`) také řádky `Přírůstek dráhy [m]` a `Přírůstek rychlosti [m/s]` (od `4 s`).
- Grafy v Recharts zobrazují lomené čáry se samostatnými pravými osami pro rychlost (od `2 s`) a zrychlení (od `4 s`) a skrytím neaktivních os; rychlost i zrychlení jsou výchozím stavem (včetně po `Reset`) nezaškrtnuté.
- **Nasazení na GitHub Pages:**
  - `vite.config.js` používá relativní `base: './'`, obrázek auta a ikona používají `BASE_URL`/relativní cestu.
  - Přidán workflow `.github/workflows/deploy.yml` pro automatické nasazení větve `main` na `https://hlavacek-ai.github.io/zrychleni-auta/`.
- **Podpora tabletů:**
  - `MeasurementOverlay` vyčleněna mimo `App` a převedena na `PointerEvents` s `touch-action: none`, poměrovými souřadnicemi a kalibrací na rozsah `width - carWidth`.
  - Přidáno sledování změny velikosti kontejneru (`ResizeObserver`) a dynamický výpočet šířky auta při změně orientace obrazovky.
  - Responzivní layout v `src/index.css` pro tablety na šířku i na výšku, bezpečné dotykové cíle (min. 44 px pro tlačítka, záložky i checkboxy na hrubém ukazateli) a zachované `safe-area-inset-*` v `index.html` a `src/index.css`.

## Další kroky
- Opakovaná kontrola agentem kontrolorem a ověření v prohlížeči v tabletovém rozlišení.
