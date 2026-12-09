# Architektura: Simulace zrychlení auta

## Komponenty a struktura (`src/App.jsx`)
- **App**: Hlavní komponenta řídící stav simulace (`setup`, `simulation`, `measurement`, `results`), volbu režimu počáteční rychlosti (`initialSpeedMode`: `'zero'` pro $v = 0$ nebo `'nonzero'` pro $v > 0$ s `INITIAL_SPEED_MPS = 2.5` m/s), náhodně volenou délku jízdy (`maxTime` z `[14, 16, 18, 20]` s), normalizovaný fyzikální model nerovnoměrně zrychleného pohybu (`generatePhysics`, celková dráha přesně `100 m`) a responsivní šířku plátna přes `ResizeObserver` (`containerWidth`, dynamická šířka auta `carWidth`).
- **Levý panel (`.left-panel`)**: Obsahuje hlavičku, kartu ovládání (stav, aktuální čas, přepínač počáteční rychlosti `v = 0` / `v > 0`, tlačítka `Start simulace` a `Reset`) a kontextovou nápovědu. Na tabletech na výšku (`<= 960px`) se skládá nad hlavní plochu do dvousloupcové mřížky.
- **Simulační plocha (`.simulation-area`)**: Milimetrový papír s autem (`public/car.png`), šedým „ghost“ autem předchozí pozice, šedou čarou již ujeté dráhy a plovoucím informačním dialogem (`.measurement-info-box`) s tlačítkem `Zapsat`.
- **MeasurementOverlay** (modulová komponenta v `src/App.jsx`): Interaktivní vrstva nad plátnem využívající `PointerEvents` (`onPointerDown`, `onPointerMove`, `onPointerUp`, `onPointerCancel` + `setPointerCapture` a `touch-action: none`). Souřadnice ukládá v poměru k šířce plátna (`startRatio`, `endRatio`) a dráhu přepočítává vůči efektivní dráze pohybu auta (`width - carWidth`), takže naměřená vzdálenost mezi auty přesně odpovídá fyzikální dráze a zůstává zachována i po zvednutí prstu.
- **Tabulka naměřených hodnot (`.data-table-container`)**: Zobrazuje čas, celkovou naměřenou dráhu, přírůstek dráhy v každém 2s kroku (`Přírůstek dráhy [m]`), průměrnou rychlost (`Rychlost [m/s]`, pro `t = 0` je `0.0` při `v = 0` nebo `-` při `v > 0`) a přírůstek rychlosti mezi kroky (`Přírůstek rychlosti [m/s]`, od `t = 2 s` při `v = 0`, resp. od `t = 4 s` při `v > 0`); na tabletech podporuje plynulý horizontální posun.
- **Grafy (`.charts-area`)**: Recharts `LineChart` s lineárními (lomenými) čarami, levou osou pro dráhu $s(t)$ a dvěma pravými osami pro rychlost $v(t)$ a zrychlení $a(t)$ (od $t = 2\text{ s}$ při `v = 0`, resp. od $t = 4\text{ s}$ při `v > 0`); neaktivní osy se skrývají (`hide`).

## Datové modely
- `phase`: `'setup' | 'simulation' | 'measurement' | 'results'`
- `physicsData`: Pole `{ t, x, v, a }` v krocích po `2 s` do `maxTime`, škálované tak, aby $x(\text{maxTime}) = 100\text{ m}$.
- `measurements`: Pole `{ step, time, stepDistance, measuredDistance, speed, speedIncrement }`.
- `pendingMeasurement`: Průběžně odměřená délka aktuálního kroku čekající na potvrzení tlačítkem `Zapsat`.
