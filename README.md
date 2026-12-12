# Anime-Multiverse-bot

Tracks summon banners for Discord.

## Setup

1. Install Node.js 18 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env` and set `DISCORD_TOKEN` and `DISCORD_CHANNEL_ID`.
4. Update `units_for_discord.json` with released unit data and any event banner data.
5. Run `npm start`.

## Commands

- `!banner` shows the current 30-minute standard banner.
- `!banner next` shows the next five standard banners.
- `!banner event` shows the configured Release Event banner.
- `!units` lists released heroes.
- `!units <name or id>` shows one released hero.

## Data format

`units_for_discord.json` contains only released heroes. Heroes are keyed by ID:

```json
{
  "units": {
    "hero-id": {
      "id": "hero-id",
      "name": "Goki",
      "title": "Example title",
      "rarity": "SP",
      "element": "Element",
      "role": "Role",
      "standardBannerFeatured": true
    }
  },
  "banner": null,
  "eventBanner": null
}
```

The standard rate-up banner is calculated locally in `banner_rotation.js` from the ordered SSR and SSR+ lists. It changes every 30 minutes at `:00` and `:30` UTC; the bot does not connect to Roblox. Keep the lists in sync with the game's summon pool and seasonal banner rules. The event banner remains configured in `units_for_discord.json`. The bot displays rarity `SP` as `SSR+` in unit listings. It does not include portrait image IDs.

Set `COMMAND_PREFIX` in `.env` to change the command prefix.
Set `DISCORD_CHANNEL_ID` to a text channel ID where the bot can send messages. On startup, the bot posts a connection-test message there. Configure the same variable in Railway.

## Optional banner data API

The bot accepts data updates at `POST /api/banner`. Send a complete JSON object containing `units`, `banner` (which may be `null`), and `eventBanner` (which may be `null`), with an `X-Api-Key` header. The standard rate-up banner is calculated locally and is not taken from the `banner` field. Keep the API key secret.

For Railway, add a Volume mounted at `/data`, then set these service variables:

- `DISCORD_TOKEN`: your newly reset Discord bot token.
- `DISCORD_CHANNEL_ID`: the Discord text channel ID for the startup test message.
- `ROBLOX_API_KEY`: a separate long random secret.
- `UNITS_FILE`: `/data/units_for_discord.json`

The API listens on Railway's `PORT`. Enable a Railway public domain and send updates to `https://<your-domain>/api/banner`. The Volume keeps updates after service restarts; if the data file is not present on first startup, it is initialized from the bundled `units_for_discord.json`.

The API returns `200` after saving an update, `401` for an invalid key, and `400` for invalid JSON or a payload missing the required fields. `GET /health` is available for service health checks.

