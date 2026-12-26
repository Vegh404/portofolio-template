import type { Metadata } from "next";
import Link from "next/link";
import { formatBytes, formatDuration } from "@/components/admin/format";
import { Meter, Panel } from "@/components/admin/parts";
import { CopyButton } from "@/components/copy-button";
import { serverStats } from "@/server/samples";
import { requireUser } from "@/server/session";
import { sortStorage, storageStats, type Item } from "@/server/storage";

export const metadata: Metadata = { title: "Storage" };

/** Measured once an hour, so after three something is wrong. */
const STALE_AFTER = 3 * 60 * 60_000;

/** Version tags hold a full commit hash. Seven characters tell them apart; the command keeps all of it. */
const shorten = (name: string) => name.replace(/([0-9a-f]{7})[0-9a-f]{5,}$/, "$1");

function Items({ items, empty }: { items: Item[]; empty: string }) {
  if (items.length === 0) return <p className="empty">{empty}</p>;
  return (
    <table className="storage-table">
      <thead>
        <tr>
          <th>Name</th>
          <th className="number">Size, about</th>
        </tr>
      </thead>
      <tbody>
        {items.map((item, i) => (
          <tr key={`${item.name} ${i}`}>
            <th scope="row" title={item.name}>
              {shorten(item.name)}
              <small>{item.reason}</small>
              {item.command && <CopyButton value={item.command} />}
            </th>
            <td className="number">{formatBytes(item.size)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default async function StoragePage() {
  await requireUser();
  const now = Date.now();
  const storage = storageStats();
  const { last } = serverStats("24h", now);

  if (!storage || !last) {
    return (
      <>
        <header className="admin-head">
          <h1>Storage</h1>
        </header>
        <div className="box empty">
          <h2>Not measured yet</h2>
          <p>The server agent measures what fills the disk once an hour. It may need an update before it can do that.</p>
          <Link className="btn" href="/admin/settings">
            Check the agent
          </Link>
        </div>
      </>
    );
  }

  const { safe, check, keep } = sortStorage(storage, last.disk_used);
  const free = safe.reduce((sum, item) => sum + item.size, 0);
  const age = now - storage.at;
  return (
    <>
      <header className="admin-head" data-alert={age > STALE_AFTER}>
        <h1>{age > STALE_AFTER ? "These sizes are old" : "Storage"}</h1>
        <p>Measured {formatDuration(age)} ago, once an hour.</p>
      </header>

      <section className="box">
        <div className="meters">
          <Meter name="Disk" percent={(100 * last.disk_used) / last.disk_total} note={`${formatBytes(last.disk_used)} of ${formatBytes(last.disk_total)}`} />
          <div className="meter">
            <h3>Safe to delete, about</h3>
            <p>
              <strong>{formatBytes(free)}</strong>
            </p>
            <small>Images share parts, so the real number can be higher.</small>
          </div>
        </div>
      </section>

      <Panel title="Safe to delete">
        <p className="notice">This page only looks. To delete something, copy its command and run it on the server.</p>
        <Items items={safe} empty="Nothing to clean up." />
      </Panel>
      <Panel title="Check first">
        <Items items={check} empty="Nothing here." />
      </Panel>
      <Panel title="Do not delete">
        <Items items={keep} empty="Nothing here." />
      </Panel>
    </>
  );
}
