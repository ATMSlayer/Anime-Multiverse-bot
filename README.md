# Anime-Multiverse-bot

Tracks summon banners for Discord.

## Setup

1. Install Node.js 18 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env` and set `DISCORD_TOKEN`.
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
