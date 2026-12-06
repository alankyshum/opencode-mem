import { describe, expect, it } from "bun:test";
import { createServer } from "node:http";
import { WebServer, nextFallbackPort, startWebServer } from "../../src/server/web-server.js";

describe("web server health check", () => {
  it("authenticates the stats probe when an API token is configured", async () => {
    const originalFetch = globalThis.fetch;
    let requestUrl: string | undefined;
    let requestHeaders: Headers | undefined;
    globalThis.fetch = async (input, init) => {
      requestUrl = String(input);
      requestHeaders = new Headers(init?.headers);
      return new Response(JSON.stringify({ success: true }), { status: 200 });
    };

    try {
      const server = new WebServer({
        enabled: true,
        host: "0.0.0.0",
        port: 4747,
        apiToken: "health-token",
      });

      expect(await server.checkServerAvailable()).toBe(true);
      expect(requestUrl).toBe("http://0.0.0.0:4747/api/v2/stats?probe=1");
      expect(requestHeaders?.get("Authorization")).toBe("Bearer health-token");
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("does not treat a 2xx from an unrelated service as an opencode-mem owner", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () =>
      new Response(JSON.stringify({ success: false, status: "degraded" }), { status: 200 });

    try {
      const server = new WebServer({ enabled: true, host: "127.0.0.1", port: 4747 });
      expect(await server.checkServerAvailable()).toBe(false);

      globalThis.fetch = async () =>
        new Response("<!doctype html><h1>elsewhere</h1>", { status: 200 });
      expect(await server.checkServerAvailable()).toBe(false);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("keeps the configured port stable", () => {
    expect(nextFallbackPort(4747, 0, 4757)).toBe(4747);
    expect(nextFallbackPort(4747, 3, 4757)).toBe(4747);
  });

  it("shares one process-wide server until the last lease stops", async () => {
    const config = { enabled: true, host: "127.0.0.1", port: 28749 };
    const first = await startWebServer(config);
    const second = await startWebServer(config);

    try {
      expect(first.getUrl()).toBe(second.getUrl());
      expect(first.isRunning()).toBe(true);
      expect(second.isServerOwner()).toBe(false);

      await first.stop();
      expect(second.isRunning()).toBe(true);
      expect(second.isServerOwner()).toBe(true);
    } finally {
      await first.stop();
      await second.stop();
    }

    expect(first.isRunning()).toBe(false);
    expect(second.isRunning()).toBe(false);
  });

  it("does not bind after an in-flight takeover is stopped", async () => {
    const occupy = createServer((_req, res) => {
      res.writeHead(200);
      res.end("occupied");
    });
    await new Promise<void>((resolve) => occupy.listen(28746, "127.0.0.1", resolve));

    const originalRandom = Math.random;
    Math.random = () => 0;
    const server = new WebServer({ enabled: true, host: "127.0.0.1", port: 28746 });
    server.checkServerAvailable = async () => false;
    await server.start();

    const attemptTakeover = (
      server as unknown as { attemptTakeover(): Promise<void> }
    ).attemptTakeover.bind(server);
    try {
      const takingOver = attemptTakeover();
      await server.stop();
      await takingOver;
      expect(server.isServerOwner()).toBe(false);
      expect(server.isRunning()).toBe(false);
    } finally {
      Math.random = originalRandom;
      await new Promise<void>((resolve) => occupy.close(() => resolve()));
    }
  });

  it("remains on the configured port while it is occupied", async () => {
    // Fixed ports below Linux's default ephemeral range (32768–60999) so a
    // busy full-suite run cannot transiently hold the neighbor via outbound
    // connections and flake the takeover bind (see #436).
    const occupy = createServer((_req, res) => {
      res.writeHead(200);
      res.end("occupied");
    });
    await new Promise<void>((resolve) => occupy.listen(28747, "127.0.0.1", resolve));

    const originalRandom = Math.random;
    Math.random = () => 0;

    try {
      const server = new WebServer({ enabled: true, host: "127.0.0.1", port: 28747 });
      let takeoverCallbacks = 0;
      server.setOnTakeoverCallback(async () => {
        takeoverCallbacks += 1;
      });
      // The port is held and non-responsive from the health checker's view,
      // so every takeover cycle must conclude the port is unavailable.
      server.checkServerAvailable = async () => false;

      const attemptTakeover = (
        server as unknown as { attemptTakeover(): Promise<void> }
      ).attemptTakeover.bind(server);

      await attemptTakeover();
      expect(server.isServerOwner()).toBe(false);
      expect(server.getUrl()).toBe("http://127.0.0.1:28747");

      await attemptTakeover();
      expect(server.isServerOwner()).toBe(false);
      expect(server.getUrl()).toBe("http://127.0.0.1:28747");

      await attemptTakeover();
      expect(server.isServerOwner()).toBe(false);
      expect(server.getUrl()).toBe("http://127.0.0.1:28747");
      expect(takeoverCallbacks).toBe(0);

      await server.stop();
    } finally {
      Math.random = originalRandom;
      await new Promise<void>((resolve) => occupy.close(() => resolve()));
    }
  });

  it("resets the takeover failure counter when the owner recovers", async () => {
    // Port held by a non-responsive listener so every bind fails.
    const occupy = createServer((_req, res) => {
      res.writeHead(200);
      res.end("occupied");
    });
    await new Promise<void>((resolve) => occupy.listen(28747, "127.0.0.1", resolve));

    const originalRandom = Math.random;
    Math.random = () => 0;

    try {
      const server = new WebServer({ enabled: true, host: "127.0.0.1", port: 28747 });
      // fail, fail, owner recovers, owner dies again
      const availability = [false, false, true, false];
      server.checkServerAvailable = async () => availability.shift() ?? false;

      const attemptTakeover = (
        server as unknown as { attemptTakeover(): Promise<void> }
      ).attemptTakeover.bind(server);

      await attemptTakeover();
      await attemptTakeover();
      expect(server.getUrl()).toBe("http://127.0.0.1:28747");

      // Owner recovers: counter resets, we stay a passive non-owner.
      await attemptTakeover();
      expect(server.isServerOwner()).toBe(false);

      // Owner dies again: the next single failure must NOT bump the port,
      // because the stale count (2) was reset on recovery.
      await attemptTakeover();
      expect(server.isServerOwner()).toBe(false);
      expect(server.getUrl()).toBe("http://127.0.0.1:28747");

      await server.stop();
    } finally {
      Math.random = originalRandom;
      await new Promise<void>((resolve) => occupy.close(() => resolve()));
    }
  });

  it("keeps monitoring when every candidate port is unavailable", async () => {
    const occupy = createServer((_req, res) => {
      res.writeHead(200);
      res.end("occupied");
    });
    await new Promise<void>((resolve) => occupy.listen(28747, "127.0.0.1", resolve));

    const originalRandom = Math.random;
    Math.random = () => 0;

    try {
      const server = new WebServer({ enabled: true, host: "127.0.0.1", port: 28747 });
      let exhaustedSignals = 0;
      server.setOnPortsExhaustedCallback(() => {
        exhaustedSignals += 1;
      });
      server.checkServerAvailable = async () => false;
      // Collapse the candidate range to the original port so one attempt exhausts it.
      (server as unknown as { maxFallbackPort: number }).maxFallbackPort = 28747;

      const attemptTakeover = (
        server as unknown as { attemptTakeover(): Promise<void> }
      ).attemptTakeover.bind(server);

      // First failure hits EADDRINUSE and arms the health loop.
      await attemptTakeover();
      expect(server.isServerOwner()).toBe(false);
      expect(
        (server as unknown as { healthCheckInterval: NodeJS.Timeout | null }).healthCheckInterval
      ).not.toBe(null);

      await attemptTakeover();

      // The pinned port remains monitored instead of entering a terminal fallback state.
      await attemptTakeover();
      expect(server.isServerOwner()).toBe(false);
      expect(exhaustedSignals).toBe(0);
      expect(
        (server as unknown as { healthCheckInterval: NodeJS.Timeout | null }).healthCheckInterval
      ).not.toBe(null);

      await attemptTakeover();
      expect(exhaustedSignals).toBe(0);

      await server.stop();
    } finally {
      Math.random = originalRandom;
      await new Promise<void>((resolve) => occupy.close(() => resolve()));
    }
  });
});
