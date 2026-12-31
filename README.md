# iSense

Mobile app prototype for broiler farms. Sensor kits report ammonia, CO₂, CO, temperature and humidity, and every reading belongs to the flock in that farm.

## Run it

Open `index.html` in a browser, or serve the folder (`npx serve .`). There is no build step.

- On a phone it fills the screen, with a switch at the top for the three setups.
- On a wide desktop window it shows all three setups side by side.
- Link straight to one setup with `#one`, `#many` or `#pair`.

| Setup | Demo data |
|---|---|
| `one` | 1 farm, 1 kit |
| `many` | 4 farms, 1 kit each, one farm empty |
| `pair` | 3 farms, 2 kits each, one kit offline |

## Screens

- **Live**: farm overview, then five live readings per farm, with a 24-hour chart
- **History**: any flock, past or active, over 24 hours, 7 days or the whole flock
- **Flocks**: start, edit, close, reopen and delete flocks; log deaths and weights
- **Alerts**: open and ended alerts with what to do
- **Kits**: battery, signal and position; the button at the top right of the app sets alert limits

## Files

| File | What it holds |
|---|---|
| `data.js` | Demo farms and flocks, default limits, and the sensor simulator |
| `chart.js` | SVG charts |
| `app.js` | App logic and screens |
| `style.css` | Styling |

All readings are simulated. `sample()` in `data.js` stands in for a sensor reading and is the place to connect real kits. Flocks and settings are saved in the browser only (`localStorage`).

## Default limits

Gas watch levels, the humidity range floor and the temperature-by-age curve (60% humidity column) follow the [Ross Broiler Pocket Guide 2020](https://aa-intl.aviagen.com/assets/Tech_Center/Ross_Broiler/Ross-Broiler-Pocket-Guide-2020-EN.pdf). The temperature tolerance (±1.5 °C watch, ±3 °C act) and the outer humidity limits are prototype defaults. Have a vet or farm manager confirm all limits before real use.
