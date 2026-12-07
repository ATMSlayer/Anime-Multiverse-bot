const crypto = require("node:crypto");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");

const MAX_BODY_BYTES = 2 * 1024 * 1024;
const API_PATH = "/api/banner";

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isBannerPayload(value) {
  return isRecord(value)
    && Object.hasOwn(value, "units")
    && (Array.isArray(value.units) || isRecord(value.units))
    && Object.hasOwn(value, "banner")
    && (value.banner === null || isRecord(value.banner))
    && Object.hasOwn(value, "eventBanner")
    && (value.eventBanner === null || isRecord(value.eventBanner));
}

function sendJson(response, statusCode, value) {
  response.writeHead(statusCode, { "content-type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(value));
}

function hasValidApiKey(request, expectedKey) {
  const providedKey = request.headers["x-api-key"];
  if (typeof providedKey !== "string" || !expectedKey) return false;

  const provided = Buffer.from(providedKey, "utf8");
  const expected = Buffer.from(expectedKey, "utf8");
  return provided.length === expected.length && crypto.timingSafeEqual(provided, expected);
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    let size = 0;
    let tooLarge = false;
    const chunks = [];

    request.on("data", (chunk) => {
      if (tooLarge) return;
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        tooLarge = true;
        chunks.length = 0;
        return;
      }
      chunks.push(chunk);
    });

    request.on("end", () => {
      if (tooLarge) {
        const error = new Error("Request body exceeds the allowed size.");
        error.code = "BODY_TOO_LARGE";
        reject(error);
        return;
      }
      resolve(Buffer.concat(chunks).toString("utf8"));
    });

    request.on("error", reject);
  });
}

function savePayload(filePath, payload) {
  const temporaryPath = path.join(
    path.dirname(filePath),
    `.${path.basename(filePath)}.${process.pid}.${crypto.randomUUID()}.tmp`,
  );

  try {
    fs.writeFileSync(temporaryPath, `${JSON.stringify(payload, null, 2)}\n`, {
      encoding: "utf8",
      mode: 0o600,
    });
    fs.renameSync(temporaryPath, filePath);
  } catch (error) {
    try {
      fs.unlinkSync(temporaryPath);
    } catch (cleanupError) {
      if (cleanupError.code !== "ENOENT") {
        console.error("Could not remove temporary banner data file:", cleanupError);
      }
    }
    throw error;
  }
}

async function handleRequest(request, response, { dataPath, apiKey }) {
  const requestPath = (request.url || "").split("?")[0];

  if (request.method === "GET" && requestPath === "/health") {
    sendJson(response, 200, { ok: true });
    return;
  }

  if (requestPath !== API_PATH) {
    sendJson(response, 404, { error: "not_found" });
    return;
  }

  if (request.method !== "POST") {
    response.setHeader("allow", "POST");
    sendJson(response, 405, { error: "method_not_allowed" });
    return;
  }

  if (!apiKey) {
    sendJson(response, 503, { error: "api_key_not_configured" });
    return;
  }

  if (!hasValidApiKey(request, apiKey)) {
    sendJson(response, 401, { error: "unauthorized" });
    return;
  }

  const contentType = request.headers["content-type"] || "";
  if (typeof contentType !== "string" || contentType.split(";")[0].trim().toLowerCase() !== "application/json") {
    sendJson(response, 415, { error: "content_type_must_be_json" });
    return;
  }

  const contentLength = Number(request.headers["content-length"]);
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    request.resume();
    sendJson(response, 413, { error: "payload_too_large" });
    return;
  }

  let body;
  try {
    body = await readBody(request);
  } catch (error) {
    if (error.code === "BODY_TOO_LARGE") {
      sendJson(response, 413, { error: "payload_too_large" });
      return;
    }
    throw error;
  }

  let payload;
  try {
    payload = JSON.parse(body);
  } catch {
    sendJson(response, 400, { error: "invalid_json" });
    return;
  }

  if (!isBannerPayload(payload)) {
    sendJson(response, 400, {
      error: "payload_must_include_units_banner_and_eventBanner",
    });
    return;
  }

  savePayload(dataPath, payload);
  sendJson(response, 200, { ok: true });
}

function createApiServer(options) {
  return http.createServer((request, response) => {
    handleRequest(request, response, options).catch((error) => {
      console.error("API request failed:", error);
      if (!response.headersSent) {
        sendJson(response, 500, { error: "internal_server_error" });
      }
    });
  });
}

module.exports = { createApiServer };
