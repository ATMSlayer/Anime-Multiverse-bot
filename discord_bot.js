require("dotenv").config();

const fs = require("node:fs");
const path = require("node:path");
const { Client, GatewayIntentBits, Partials } = require("discord.js");
const { createApiServer } = require("./api_server");

const defaultUnitsPath = path.join(__dirname, "units_for_discord.json");
const unitsPath = process.env.UNITS_FILE
  ? path.resolve(process.env.UNITS_FILE)
  : defaultUnitsPath;

if (!fs.existsSync(unitsPath)) {
  fs.mkdirSync(path.dirname(unitsPath), { recursive: true });
  fs.copyFileSync(defaultUnitsPath, unitsPath);
}

function loadUnits() {
  try {
    return JSON.parse(fs.readFileSync(unitsPath, "utf8"));
  } catch (error) {
    console.error(`Could not load units data from ${unitsPath}:`, error);
    return { units: {}, banner: null, eventBanner: null };
  }
}

function displayRarity(rarity) {
  return rarity === "SP" ? "SSR+" : rarity;
}

function unitList(data) {
  if (Array.isArray(data.units)) {
    return data.units;
  }

  if (data.units && typeof data.units === "object") {
    return Object.entries(data.units).map(([id, unit]) => ({ id, ...unit }));
  }

  return [];
}

function findUnit(data, id) {
  if (!id) return null;

  const normalizedId = String(id).toLowerCase();
  return unitList(data).find((unit) => {
    const unitId = String(unit.id || "").toLowerCase();
    const name = String(unit.name || "").toLowerCase();
    return unitId === normalizedId || name === normalizedId;
  }) || null;
}

function formatUnit(unit) {
  const details = [displayRarity(unit.rarityCode || unit.rarity), unit.element, unit.role]
    .filter(Boolean)
    .join(" | ");

  return `**${unit.name}**${unit.title ? ` - ${unit.title}` : ""}${details ? `\n${details}` : ""}`;
}

function formatTimer(seconds) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  const minutes = Math.floor(total / 60);
  const remainingSeconds = total % 60;
  return `${minutes}m ${remainingSeconds}s`;
}

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent],
  partials: [Partials.Channel],
});

client.once("clientReady", async () => {
  console.log(`Logged in as ${client.user.tag}`);

  if (!process.env.DISCORD_CHANNEL_ID) {
    console.error("ERROR: DISCORD_CHANNEL_ID is not set; startup test message not sent.");
    return;
  }

  try {
    const channel = await client.channels.fetch(process.env.DISCORD_CHANNEL_ID);
    if (!channel || !channel.isTextBased() || !("send" in channel)) {
      console.error("ERROR: Banner channel not found or is not a text channel!");
      return;
    }

    await channel.send("🧪 ATM BOT connection test successful!");
    console.log("Test message sent successfully!");
  } catch (error) {
    console.error("Failed to send startup connection test message:", error);
  }
});

client.on("messageCreate", (message) => {
  if (message.author.bot) return;

  const prefix = process.env.COMMAND_PREFIX || "!";
  if (!message.content.startsWith(prefix)) return;

  const [command, ...args] = message.content
    .slice(prefix.length)
    .trim()
    .split(/\s+/);

  if (command?.toLowerCase() === "banner") {
    const data = loadUnits();
    const query = args.join(" ").toLowerCase();
    const banner = data.banner;

    if (query === "event") {
      if (!data.eventBanner) {
        return message.reply("There is no active event banner.");
      }

      const lines = ["**Release Event Banner**"];
      for (const rarity of ["UR", "SP"]) {
        const ids = data.eventBanner.featured?.[rarity] || [];
        const heroes = ids.map((id) => findUnit(data, id)).filter(Boolean);
        if (heroes.length) {
          lines.push(`**${rarity === "SP" ? "SSR+" : rarity} featured:** ${heroes.map((unit) => unit.name).join(", ")}`);
        }
      }

      const rates = data.eventBanner.rates || [];
      if (rates.length) {
        lines.push("**Rates:**");
        lines.push(...rates.map((rate) => {
          const hero = findUnit(data, rate.id);
          return `- ${hero ? hero.name : rate.label || "Unknown"}: ${rate.pct}%`;
        }));
      }

      if (data.eventBanner.pity) {
        lines.push(`Featured SSR+ pity: ${data.eventBanner.pity} summons`);
      }

      return message.reply(lines.join("\n"));
    }

    if (!banner) {
      return message.reply("There is no active standard banner configured.");
    }

    const ssr = findUnit(data, banner.ssr);
    const sp = findUnit(data, banner.sp);
    const lines = ["**30-Minute Standard Banner**"];

    if (ssr) lines.push(`**SSR:** ${formatUnit(ssr)}`);
    if (sp) lines.push(`**Featured SSR+:** ${formatUnit(sp)}`);
    lines.push(`**Time remaining:** ${formatTimer(banner.endsIn)}`);

    if (banner.event) lines.push(`**Event:** ${banner.event}`);
    return message.reply(lines.join("\n"));
  }

  if (command?.toLowerCase() === "units") {
    const data = loadUnits();
    const units = unitList(data);
    const query = args.join(" ").toLower();

    if (query) {
      const unit = findUnit(data, query);
      if (!unit) return message.reply("No matching released hero was found.");
      return message.reply(formatUnit(unit));
    }

    const unitNames = units.map((unit) => unit.name).filter(Boolean);
    return message.reply(
      unitNames.length ? `Available units:\n${unitNames.join(", ")}` : "No units are configured.",
    );
  }
});

if (!process.env.DISCORD_TOKEN) {
  console.error("DISCORD_TOKEN is required. Copy .env.example to .env and add it.");
  process.exit(1);
}

if (!process.env.ROBLOX_API_KEY) {
  console.warn("ROBLOX_API_KEY is not set; Roblox banner updates will be rejected.");
}

const port = Number(process.env.PORT || 3000);
const apiServer = createApiServer({
  dataPath: unitsPath,
  apiKey: process.env.ROBLOX_API_KEY,
});
apiServer.listen(port, "0.0.0.0", () => {
  console.log(`Roblox banner API listening on port ${port}`);
});

client.login(process.env.DISCORD_TOKEN);
