import { useState, useEffect, useRef, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeftRight, AlertCircle } from "lucide-react";
const CURRENCIES = [
  { code: "USD", name: "US Dollar" },
  { code: "IDR", name: "Indonesian Rupiah" },
  { code: "EUR", name: "Euro" },
  { code: "GBP", name: "British Pound" },
  { code: "JPY", name: "Japanese Yen" },
  { code: "AUD", name: "Australian Dollar" },
  { code: "CAD", name: "Canadian Dollar" },
  { code: "CHF", name: "Swiss Franc" },
  { code: "CNY", name: "Chinese Yuan" },
  { code: "SGD", name: "Singapore Dollar" },
  { code: "MYR", name: "Malaysian Ringgit" },
  { code: "KRW", name: "South Korean Won" },
  { code: "INR", name: "Indian Rupee" },
  { code: "HKD", name: "Hong Kong Dollar" },
  { code: "PHP", name: "Philippine Peso" },
] as const;

const numberFormat = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const rateFormat = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 4,
  maximumFractionDigits: 4,
});

export function Converter() {
  const [amount, setAmount] = useState("1");
  const [debouncedAmount, setDebouncedAmount] = useState("1");
  const [from, setFrom] = useState("USD");
  const [to, setTo] = useState("IDR");
  const [rates, setRates] = useState<Record<string, number> | null>(null);
  const [date, setDate] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const debounceRef = useRef<Timer>(null);

  // Debounce amount input for conversion display
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setDebouncedAmount(amount);
    }, 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [amount]);

  // Fetch rates when `from` changes
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch(`/api/latest?from=${encodeURIComponent(from)}`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<{ rates: Record<string, number>; date: string; base: string }>;
      })
      .then((data) => {
        if (cancelled) return;
        setRates(data.rates);
        setDate(data.date);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message);
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [from]);

  const rate = rates ? (rates[to] ?? 0) : 0;
  const numericAmount = parseFloat(debouncedAmount || "0");
  const convertedAmount = isNaN(numericAmount) ? 0 : numericAmount * rate;
  const formattedAmount = numberFormat.format(convertedAmount);
  const formattedRate = rateFormat.format(rate);

  const handleSwap = useCallback(() => {
    setFrom(to);
    setTo(from);
  }, [from, to]);

  const handleAmountChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value;
      // Allow empty, digits, and one decimal point
      if (value === "" || /^\d*\.?\d*$/.test(value)) {
        setAmount(value);
      }
    },
    [],
  );

  return (
    <Card className="w-full sm:max-w-md mx-auto">
      <CardHeader>
        <CardTitle className="text-2xl text-center">Currency Converter</CardTitle>
        <p className="text-muted-foreground text-sm text-center">Real-time exchange rates</p>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Amount input */}
        <div className="space-y-2">
          <Label htmlFor="amount">
            Amount
          </Label>
          <Input
            id="amount"
            type="text"
            inputMode="decimal"
            value={amount}
            onChange={handleAmountChange}
            placeholder="Enter amount"
            className="text-sm md:text-sm h-10"
            autoComplete="off"
          />
        </div>

        {/* Currency selectors */}
        <div className="flex items-end gap-2 flex-wrap">
          <div className="flex-1 min-w-0 space-y-2">
            <Label htmlFor="from-currency">
              From
            </Label>
            <Select value={from} onValueChange={setFrom}>
              <SelectTrigger id="from-currency" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CURRENCIES.map((c) => (
                  <SelectItem key={c.code} value={c.code}>
                    {c.code} — {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Button
            variant="outline"
            size="icon"
            onClick={handleSwap}
            className="shrink-0 mb-0.5"
            aria-label="Swap currencies"
          >
            <ArrowLeftRight className="size-4" />
          </Button>

          <div className="flex-1 min-w-0 space-y-2">
            <Label htmlFor="to-currency">
              To
            </Label>
            <Select value={to} onValueChange={setTo}>
              <SelectTrigger id="to-currency" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CURRENCIES.map((c) => (
                  <SelectItem key={c.code} value={c.code}>
                    {c.code} — {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Result area */}
        <div className="rounded-none border bg-muted/30 p-4 space-y-3">
          {loading ? (
            <div className="flex items-center justify-center gap-2 text-muted-foreground py-4">
              <div className="size-5 rounded-full border-2 border-muted-foreground/30 border-t-muted-foreground animate-spin" />
              <span>Loading rates...</span>
            </div>
          ) : error ? (
            <div className="flex items-center gap-2 text-destructive py-2">
              <AlertCircle className="size-5 shrink-0" />
              <span className="text-sm">{error}</span>
            </div>
          ) : rate === 0 ? (
            <div className="flex items-center gap-2 text-muted-foreground py-2">
              <AlertCircle className="size-5 shrink-0" />
              <span className="text-sm">Rate unavailable for this pair</span>
            </div>
          ) : (
            <>
              <div className="text-center">
                <p className="text-3xl font-semibold tabular-nums">
                  {numericAmount > 0 ? formattedAmount : "0.00"}
                </p>
                <p className="text-muted-foreground text-sm mt-1">
                  {debouncedAmount || "0"} {from} = {formattedAmount} {to}
                </p>
              </div>

              <div className="border-t pt-3 text-center">
                <p className="text-sm text-muted-foreground">
                  1 {from} = {formattedRate} {to}
                </p>
                {date && (
                  <p className="text-xs text-muted-foreground/60 mt-1">
                    Last updated: {new Date(date + "T00:00:00").toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </p>
                )}
              </div>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
