"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { formatUsd } from "@mensualia/shared";
import { MONTHS } from "@/lib/format";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";

const config = {
  cents: { label: "Ingresos", color: "var(--chart-1)" },
} satisfies ChartConfig;

// Nombres fijos: Intl abrevia distinto en Node y en el navegador ("sept" / "sep") y rompe la hidratación.

function monthLabel(month: string) {
  const [year, value] = month.split("-").map(Number);
  if (!year || !value) return month;
  return MONTHS[value - 1] ?? month;
}

/** Una sola serie: sin leyenda, barras finas con punta redondeada y tooltip al pasar el mouse. */
export function RevenueChart({ data }: { data: { month: string; cents: number }[] }) {
  return (
    <>
    <ChartContainer config={config} className="aspect-auto h-64 w-full" aria-hidden>
      <BarChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 0 }} barCategoryGap="30%">
        <CartesianGrid vertical={false} strokeDasharray="3 3" />
        <XAxis
          dataKey="month"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          tickFormatter={monthLabel}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={56}
          tickFormatter={(value: number) => `$${Math.round(value / 100)}`}
        />
        <ChartTooltip
          cursor={{ fill: "var(--muted)" }}
          content={
            <ChartTooltipContent
              labelFormatter={(_, payload) =>
                monthLabel(String(payload?.[0]?.payload?.month ?? ""))
              }
              formatter={(value) => (
                <span className="font-medium tabular-nums">{formatUsd(Number(value))}</span>
              )}
            />
          }
        />
        <Bar dataKey="cents" fill="var(--color-cents)" radius={[4, 4, 0, 0]} maxBarSize={48} />
      </BarChart>
    </ChartContainer>
    {/* Alternativa de texto para lectores de pantalla. */}
    <table className="sr-only">
      <caption>Ingresos por mes</caption>
      <tbody>
        {data.map((row) => (
          <tr key={row.month}>
            <th scope="row">{monthLabel(row.month)}</th>
            <td>{formatUsd(row.cents)}</td>
          </tr>
        ))}
      </tbody>
    </table>
    </>
  );
}
