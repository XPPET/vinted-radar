![VintedRadar — a local price history for Vinted Greece](docs/cover.svg)

# VintedRadar

Was that jacket actually cheaper last week? Open the listing again and check. VintedRadar pairs a Chrome extension with an n8n workflow to remember the EUR prices you see on **Vinted Greece**.

![From a listing visit to a Chrome price drop alert](docs/flow.svg)

**Every 30 minutes while Chrome and n8n run**, the extension checks saved listings in the background. Open **Watchlist & Telegram** to add a Vinted Greece link or numeric ID without visiting the listing. Pause individual background checks from the same screen. Recorded visits also join the watchlist automatically.

### Telegram alerts

1. Create a dedicated bot with [BotFather](https://t.me/BotFather) using `/newbot`.
2. Open **Watchlist & Telegram** and privately message the displayed pairing code to your new bot.
3. Enter its token in the extension and click **Σύνδεση και δοκιμή**. Wait for the confirmation message.

The token stays in local Chrome storage without additional encryption and is used only with the Telegram Bot API. Use a dedicated bot without a webhook. Alerts contain the old and new prices and listing URL. Failed sends retry on subsequent scans. Disconnecting clears pending alerts.

**On each visit** the extension looks for a structured EUR price. It sends the listing ID and integer cents to your local n8n instance. Repeated prices leave the history unchanged. A lower price than the previous observation triggers a Chrome notification.

**In the popup** you can see the first price, lowest price, percentage change and a chart of the last 100 price changes. Open the popup on another site to browse saved listings.

## Run locally

You'll need Chrome, Node.js 20+ and a running n8n instance at `http://localhost:5678`. Tested with n8n 3.7.6.

```sh
git clone https://github.com/XPPET/vinted-radar.git
cd vinted-radar
node test.mjs
node build.mjs
```

1. In n8n create a workflow, select **Import from File**, choose `private.json`, then save and **Publish**.
2. Open `chrome://extensions`, enable **Developer mode**, choose **Load unpacked** and select the **extension** directory. Keep this folder in place.
3. Open a listing on [vinted.gr](https://www.vinted.gr/). Pin VintedRadar and click its icon. If the page lacks supported metadata, enter the item price manually and click **Save price**.
4. Revisit or reload the listing later. Keep n8n running and allow Chrome notifications to receive alerts.

> **Example** · €85 → €45 → €45 produces two history points, one alert and a 47.1% decrease. The chart spaces observations equally. Shipping and buyer fees are excluded when entering the item price.

## What's included

| File | Role |
| --- | --- |
| [build.mjs](build.mjs) | Generates a matched workflow and extension config with a random local webhook path |
| [validate.js](validate.js) | Checks listing IDs and integer cents |
| [track.js](track.js) | Persists changes in n8n workflow static data |
| [extension](extension/) | Chrome Manifest V3 reader, notification worker and popup |
| [test.mjs](test.mjs) | Dependency-free checks using synthetic listings |

## Limits and privacy

- Background checks use public listing pages without cookies. They can miss changes between checks, during sleep, or if Vinted blocks access. They do not discover new listings. Reload after navigating within the site. Background extraction uses JSON-LD or the displayed item price. Verify the amount before relying on it.
- A manual observation is part of the same history. A later automatic reading can replace it as the latest price.
- Intended for one local user and occasional visits. Concurrent executions may race. Failed saves are not queued for retry. Chrome caches synced histories locally. Removing the extension clears its cache. Deleting the workflow separately removes its stored history.
- Keep n8n on a trusted network. The random webhook path is a bearer secret, without separate authentication. Keep both generated files private. Anyone with the URL and network access can submit observations and read the history for a supplied ID.
- No Vinted login credentials, cookies or email access are required by the workflow. Independent project, unaffiliated with Vinted.

[MIT license](LICENSE)
