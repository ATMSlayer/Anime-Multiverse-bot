// Lists and rotation rule match ReplicatedStorage.Shared.Banner as of Dec 12 2026.
// Keep both lists in exactly this order; update them when the summon pool or seasonal banner changes.
const PERIOD = 1800;

const SSR = [
  "Tashiko", "Sakuro", "Li", "Kilua", "Yuuji", "Megumo", "Mako", "Rukio", "Tsunada", "Pikkolo",
  "Enol", "Kakashe", "Aze", "Gaaro", "Hisuka", "Esdeth", "Hancok", "Kiro", "Ichiko", "Golden Frezzo",
];

const SSR_PLUS = [
  "Katakura", "Toja", "Loky", "Jotaru", "Itachu", "Mihoku", "Kaidu", "Big Mama",
  "Naroto (Nine-Tails)", "Vejeta", "Ulkiorra", "Frieryn", "Goju", "Madaro", "Kaguyo", "Goki", "Broli", "Sid", "Meruam",
];

function stepFor(n) {
  const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));
  let step = 7;
  while (n > 1 && gcd(step, n) !== 1) step++;
  return step;
}

function banner(now = Math.floor(Date.now() / 1000)) {
  const number = Math.floor(now / PERIOD);
  return {
    number,
    ssr: SSR[(number * stepFor(SSR.length)) % SSR.length],
    ssrPlus: SSR_PLUS[(number * stepFor(SSR_PLUS.length)) % SSR_PLUS.length],
    endsIn: (number + 1) * PERIOD - now,
    endsAt: (number + 1) * PERIOD,
  };
}

function upcoming(count = 5, now = Math.floor(Date.now() / 1000)) {
  const banners = [];
  for (let offset = 1; offset <= count; offset++) {
    const nextStart = (Math.floor(now / PERIOD) + offset) * PERIOD;
    banners.push(banner(nextStart));
  }
  return banners;
}

function bannerMessage(now) {
  const current = banner(now);
  return `**Rate-up banner right now**\nSSR+: **${current.ssrPlus}**\nSSR: **${current.ssr}**\nNext banner <t:${current.endsAt}:R>`;
}

function millisecondsUntilNextBanner(now = Date.now()) {
  const periodMs = PERIOD * 1000;
  return periodMs - (now % periodMs);
}

module.exports = { banner, upcoming, bannerMessage, millisecondsUntilNextBanner };
