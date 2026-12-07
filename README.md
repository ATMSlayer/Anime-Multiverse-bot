# Anime-Multiverse-bot

Tracks summon banners for Discord.

## Setup

1. Install Node.js 18 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env` and set `DISCORD_TOKEN` and `DISCORD_CHANNEL_ID`.
4. Update `units_for_discord.json` with banner and unit data.
5. Run `npm start`.

## Commands

- `!banner` shows the current 30-minute standard banner.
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
  "banner": {
    "week": 1,
    "ssr": "hero-id",
    "sp": "hero-id",
    "endsIn": 1800,
    "event": null
  },
  "eventBanner": null
}
```

The bot displays rarity `SP` as `SSR+`. It does not include portrait image IDs.

Set `COMMAND_PREFIX` in `.env` to change the command prefix.
Set `DISCORD_CHANNEL_ID` to a text channel ID where the bot can send messages. On startup, the bot posts a connection-test message there. Configure the same variable in Railway.

## Roblox banner API

The bot also accepts banner updates at `POST /api/banner`. Send the complete data object from the format above, including `units`, `banner`, and `eventBanner`, as JSON with an `X-Api-Key` header. The API key must match `ROBLOX_API_KEY`; keep it secret and do not put it in a Roblox script.

For Railway, add a Volume mounted at `/data`, then set these service variables:

- `DISCORD_TOKEN`: your newly reset Discord bot token.
- `DISCORD_CHANNEL_ID`: the Discord text channel ID for the startup test message.
- `ROBLOX_API_KEY`: a separate long random secret.
- `UNITS_FILE`: `/data/units_for_discord.json`

The API listens on Railway's `PORT`. Enable a Railway public domain and use `https://<your-domain>/api/banner` in Roblox. Store the same API key in Roblox Secrets and send it as the `X-Api-Key` request header. The Volume keeps updates after service restarts; if the data file is not present on first startup, it is initialized from the bundled `units_for_discord.json`.

The API returns `200` after saving an update, `401` for an invalid key, and `400` for invalid JSON or a payload missing the required fields. `GET /health` is available for service health checks.
