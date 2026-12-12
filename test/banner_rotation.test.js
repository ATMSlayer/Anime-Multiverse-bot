const assert = require("node:assert/strict");
const { test } = require("node:test");
const {
  banner,
  upcoming,
  bannerMessage,
  millisecondsUntilNextBanner,
} = require("../banner_rotation");

test("uses the ordered rotation lists and advances at each 30-minute boundary", () => {
  assert.deepEqual(banner(0), {
    number: 0,
    ssr: "Tashiko",
    ssrPlus: "Katakura",
    endsIn: 1800,
    endsAt: 1800,
  });

  assert.deepEqual(banner(1799), {
    number: 0,
    ssr: "Tashiko",
    ssrPlus: "Katakura",
    endsIn: 1,
    endsAt: 1800,
  });
  assert.equal(banner(1800).number, 1);
  assert.equal(banner(1800).ssr, "Rukio");
  assert.equal(banner(1800).ssrPlus, "Big Mama");
});

test("returns the next five banners and Discord-relative end time", () => {
  const next = upcoming(2, 1);
  assert.deepEqual(next.map(({ number, endsAt }) => ({ number, endsAt })), [
    { number: 1, endsAt: 3600 },
    { number: 2, endsAt: 5400 },
  ]);
  assert.match(bannerMessage(0), /Next banner <t:1800:R>/);
});

test("schedules notifications at each 30-minute UTC boundary", () => {
  assert.equal(millisecondsUntilNextBanner(0), 1800000);
  assert.equal(millisecondsUntilNextBanner(1799999), 1);
  assert.equal(millisecondsUntilNextBanner(1800000), 1800000);
});
