const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { after, before, test } = require("node:test");
const { createApiServer } = require("../api_server");

const apiKey = "test-api-key-for-banner-updates";
const payload = {
  units: { hero: { id: "hero", name: "Hero" } },
  banner: { ssr: "hero", endsIn: 1200 },
  eventBanner: null,
};

let dataPath;
let server;
let baseUrl;

before(async () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "banner-api-test-"));
  dataPath = path.join(directory, "units_for_discord.json");
  fs.writeFileSync(dataPath, JSON.stringify({ units: {}, banner: null, eventBanner: null }));

  server = createApiServer({ dataPath, apiKey });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
  fs.rmSync(path.dirname(dataPath), { recursive: true, force: true });
});

test("rejects requests without the API key without changing the saved data", async () => {
  const before = fs.readFileSync(dataPath, "utf8");
  const response = await fetch(`${baseUrl}/api/banner`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });

  assert.equal(response.status, 401);
  assert.equal(fs.readFileSync(dataPath, "utf8"), before);
});

test("saves a complete banner payload when the API key is valid", async () => {
  const response = await fetch(`${baseUrl}/api/banner`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey,
    },
    body: JSON.stringify(payload),
  });

  assert.equal(response.status, 200);
  assert.deepEqual(JSON.parse(fs.readFileSync(dataPath, "utf8")), payload);
});

test("rejects payloads missing a required field", async () => {
  const response = await fetch(`${baseUrl}/api/banner`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey,
    },
    body: JSON.stringify({ units: {}, banner: null }),
  });

  assert.equal(response.status, 400);
});

test("rejects payloads larger than the request limit", async () => {
  const response = await fetch(`${baseUrl}/api/banner`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey,
    },
    body: `${JSON.stringify(payload)}${" ".repeat(2 * 1024 * 1024)}`,
  });

  assert.equal(response.status, 413);
});
