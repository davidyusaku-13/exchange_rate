import { serve } from "bun";
import index from "./index.html";

const FRANKFURTER_BASE = "https://api.frankfurter.app";

const server = serve({
  routes: {
    // Serve index.html for all unmatched routes.
    "/*": index,

    "/api/latest": {
      async GET(req) {
        const url = new URL(req.url);
        const from = url.searchParams.get("from") ?? "USD";
        const proxyUrl = `${FRANKFURTER_BASE}/latest?from=${encodeURIComponent(from)}`;

        try {
          const res = await fetch(proxyUrl);
          if (!res.ok) {
            return Response.json({ error: `Frankfurter API error: ${res.status}` }, { status: res.status });
          }
          const data = await res.json();
          return Response.json(data, {
            headers: {
              "Access-Control-Allow-Origin": "*",
              "Cache-Control": "public, max-age=3600",
            },
          });
        } catch (err) {
          return Response.json({ error: "Failed to fetch exchange rates" }, { status: 502 });
        }
      },
    },

    "/api/convert": {
      async GET(req) {
        const url = new URL(req.url);
        const from = url.searchParams.get("from") ?? "USD";
        const to = url.searchParams.get("to") ?? "IDR";
        const amount = url.searchParams.get("amount") ?? "1";
        const proxyUrl = `${FRANKFURTER_BASE}/latest?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;

        try {
          const res = await fetch(proxyUrl);
          if (!res.ok) {
            return Response.json({ error: `Frankfurter API error: ${res.status}` }, { status: res.status });
          }
          const data = await res.json();
          const rate = data.rates[to];
          if (rate == null) {
            return Response.json({ error: `Currency "${to}" not found` }, { status: 400 });
          }
          const result = parseFloat(amount) * rate;
          return Response.json(
            { amount: parseFloat(amount), base: from, date: data.date, rate, result },
            {
              headers: {
                "Access-Control-Allow-Origin": "*",
                "Cache-Control": "public, max-age=3600",
              },
            },
          );
        } catch (err) {
          return Response.json({ error: "Failed to fetch exchange rates" }, { status: 502 });
        }
      },
    },
  },

  development: process.env.NODE_ENV !== "production" && {
    // Enable browser hot reloading in development
    hmr: true,

    // Echo console logs from the browser to the server
    console: true,
  },
});

console.log(`🚀 Server running at ${server.url}`);
