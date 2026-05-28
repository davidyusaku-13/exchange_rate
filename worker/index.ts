const FRANKFURTER_BASE = "https://api.frankfurter.app";

export default {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    // Proxy /api/* requests to Frankfurter
    if (path === "/api/latest") {
      const from = url.searchParams.get("from") ?? "USD";
      const proxyUrl = `${FRANKFURTER_BASE}/latest?from=${encodeURIComponent(from)}`;

      try {
        const res = await fetch(proxyUrl);
        if (!res.ok) {
          return Response.json({ error: `Frankfurter API error: ${res.status}` }, { status: res.status });
        }
        const data = await res.json() as { rates: Record<string, number>; date: string; base: string };
        return Response.json(data, {
          headers: {
            "Access-Control-Allow-Origin": "*",
            "Cache-Control": "public, max-age=3600",
          },
        });
      } catch {
        return Response.json({ error: "Failed to fetch exchange rates" }, { status: 502 });
      }
    }

    if (path === "/api/convert") {
      const from = url.searchParams.get("from") ?? "USD";
      const to = url.searchParams.get("to") ?? "IDR";
      const amount = url.searchParams.get("amount") ?? "1";
      const proxyUrl = `${FRANKFURTER_BASE}/latest?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;

      try {
        const res = await fetch(proxyUrl);
        if (!res.ok) {
          return Response.json({ error: `Frankfurter API error: ${res.status}` }, { status: res.status });
        }
        const data = await res.json() as { rates: Record<string, number>; date: string };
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
      } catch {
        return Response.json({ error: "Failed to fetch exchange rates" }, { status: 502 });
      }
    }

    // Let Workers Assets handle all other requests
    return new Response("Not Found", { status: 404 });
  },
};
