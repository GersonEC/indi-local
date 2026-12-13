import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { REGION_LABEL, REGION_ORDER, destinationById, localById } from "@/components/destinations/catalog";
import { trips } from "@/components/destinations/trips";
import { eventStats, recentOrders, type EventStats, type OrderRequest } from "@/lib/events";

export const metadata: Metadata = { title: "Admin · INDI", robots: { index: false, follow: false } };

const COLUMNS: { key: keyof Omit<EventStats, "key">; label: string }[] = [
  { key: "chose", label: "L’hanno scelta" },
  { key: "questionnaires", label: "Hanno finito il questionario" },
  { key: "itineraryViews", label: "Hanno visto l’itinerario" },
  { key: "downloads", label: "Hanno cliccato “Scarica itinerario”" },
  { key: "pays", label: "Hanno cliccato “Paga”" },
  { key: "meetings", label: "Hanno cliccato “Organizza un incontro”" },
  { key: "meetingPays", label: "Hanno cliccato “Conferma e paga”" },
];

export default function AdminPage() {
  return (
    <div className="mx-auto w-full max-w-[72rem] px-5 pt-10 pb-20">
      <span className="block text-[11px] font-medium tracking-[0.06em] text-muted-foreground uppercase">Admin</span>
      <h1 className="mt-2 text-4xl leading-[1.05] font-semibold tracking-[-0.03em]">Le mete, passo per passo</h1>
      <p className="mt-3 max-w-[60ch] text-base leading-snug text-pretty text-muted-foreground">
        Ogni evento salva la meta e la sua regione. Sono persone, non click: chi ricarica la pagina o clicca due volte conta una volta sola.
      </p>
      <Suspense fallback={<div className="mt-10 h-96 animate-pulse rounded-3xl bg-muted" />}>
        <Stats />
      </Suspense>
    </div>
  );
}

async function Stats() {
  await connection();
  const [stats, orders] = await Promise.all([eventStats(), recentOrders()]);
  if (!stats) {
    return <p className="mt-10 rounded-2xl bg-muted px-5 py-4 text-sm">Manca DATABASE_URL: senza database non ci sono numeri da mostrare.</p>;
  }
  const byId = new Map(stats.byDestination.map((row) => [row.key, row]));
  const byRegion = new Map(stats.byRegion.map((row) => [row.key, row]));
  const destinationRows = trips
    .map((trip) => ({ label: trip.name, sub: REGION_LABEL[trip.region], stats: byId.get(trip.id) }))
    .sort((a, b) => (b.stats?.chose ?? 0) - (a.stats?.chose ?? 0));
  const regionRows = REGION_ORDER.filter((region) => trips.some((trip) => trip.region === region)).map((region) => ({
    label: REGION_LABEL[region],
    stats: byRegion.get(region),
  }));

  return (
    <>
      <StatsTable title="Per meta" rows={destinationRows} />
      <StatsTable title="Per regione" rows={regionRows} />
      <Orders orders={orders ?? []} />
    </>
  );
}

function StatsTable({ title, rows }: { title: string; rows: { label: string; sub?: string; stats?: EventStats }[] }) {
  return (
    <section className="mt-12">
      <h2 className="text-xl font-semibold tracking-[-0.01em]">{title}</h2>
      <div className="mt-4 overflow-x-auto rounded-3xl border border-border">
        <table className="w-full min-w-[56rem] text-sm">
          <thead className="bg-muted text-left">
            <tr>
              <th scope="col" className="px-4 py-3 font-semibold">
                {title === "Per meta" ? "Meta" : "Regione"}
              </th>
              {COLUMNS.map((column) => (
                <th key={column.key} scope="col" className="px-4 py-3 text-right font-semibold">
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((row) => (
              <tr key={row.label}>
                <th scope="row" className="px-4 py-3 text-left font-semibold">
                  {row.label}
                  {row.sub ? <span className="block text-xs font-normal text-muted-foreground">{row.sub}</span> : null}
                </th>
                {COLUMNS.map((column) => (
                  <td key={column.key} className="px-4 py-3 text-right tabular-nums">
                    {row.stats?.[column.key] ?? 0}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

const when = new Intl.DateTimeFormat("it-IT", { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Rome" });
const meetingDay = new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

function dayLabel(value: unknown): string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return "data da fissare";
  return meetingDay.format(new Date(`${value}T00:00:00Z`));
}

function Orders({ orders }: { orders: OrderRequest[] }) {
  return (
    <section className="mt-12">
      <h2 className="text-xl font-semibold tracking-[-0.01em]">Ultime richieste di pagamento</h2>
      <p className="mt-1 text-sm text-muted-foreground">Nessun addebito: sono le persone a cui abbiamo promesso di scrivere.</p>
      {orders.length ? (
        <div className="mt-4 overflow-x-auto rounded-3xl border border-border">
          <table className="w-full min-w-[44rem] text-sm">
            <thead className="bg-muted text-left">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">Quando</th>
                <th scope="col" className="px-4 py-3 font-semibold">Cosa</th>
                <th scope="col" className="px-4 py-3 font-semibold">Meta</th>
                <th scope="col" className="px-4 py-3 font-semibold">Email</th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">Importo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {orders.map((order, i) => {
                const local = typeof order.props.localId === "string" ? localById(order.props.localId) : null;
                return (
                  <tr key={i}>
                    <td className="px-4 py-3 whitespace-nowrap tabular-nums">{when.format(order.at)}</td>
                    <td className="px-4 py-3">
                      {order.event === "itinerary_pay_clicked"
                        ? `Itinerario · ${order.props.days ?? "?"} giorni`
                        : `Incontro con ${local?.name ?? order.props.localId} · ${dayLabel(order.props.date)} · ${order.props.people ?? "?"} pers.`}
                    </td>
                    <td className="px-4 py-3">{destinationById(order.destinationId)?.name ?? order.destinationId}</td>
                    <td className="px-4 py-3">{String(order.props.email ?? "")}</td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {typeof order.props.amount === "number" ? `${order.props.amount.toFixed(2).replace(".", ",")}\u00a0€` : ""}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="mt-4 rounded-2xl bg-muted px-5 py-4 text-sm">Ancora nessuna.</p>
      )}
    </section>
  );
}
