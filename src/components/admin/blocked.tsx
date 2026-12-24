import { blockStats } from "@/server/blocks";
import { formatDuration, formatTime } from "./format";
import { Panel } from "./parts";

/** Addresses that fail2ban has shut out of the server. */
export function BlockedPanel({ now }: { now: number }) {
  const { jails, log } = blockStats();
  return (
    <Panel title="Blocked addresses">
      {!jails && log.length === 0 && <p className="empty">The last report had nothing from fail2ban.</p>}
      {jails && jails.length > 0 && (
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Service</th>
                <th className="number">Blocked now</th>
                <th className="number">Blocked in total</th>
                <th className="number">Failed attempts</th>
              </tr>
            </thead>
            <tbody>
              {jails.map((jail) => (
                <tr key={jail.name}>
                  <th scope="row">
                    {jail.name}
                    {jail.name === "recidive" && <small>Repeat offenders, blocked for longer</small>}
                  </th>
                  <td className="number">{jail.now.toLocaleString("en")}</td>
                  <td className="number">{jail.blocked.toLocaleString("en")}</td>
                  <td className="number">{jail.failed.toLocaleString("en")}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="table-note">Totals count from the last start of fail2ban.</p>
        </div>
      )}
      {!jails && log.length > 0 && <p className="notice">The last report had nothing from fail2ban. This is the log so far.</p>}
      {jails && log.length === 0 && <p className="empty">No address has been blocked since the log began.</p>}
      {log.length > 0 && (
        <div className="scroll tall">
          <table aria-label="Log of blocked addresses">
            <thead>
              <tr>
                <th>Address</th>
                <th>Service</th>
                <th>Blocked</th>
                <th>Lasted</th>
                <th className="number">Times</th>
              </tr>
            </thead>
            <tbody>
              {log.map((block) => (
                <tr key={block.id}>
                  <th scope="row" className="address">{block.address}</th>
                  <td>{block.jail}</td>
                  <td>{formatTime(block.started_at)}</td>
                  <td>{block.ended_at ? formatDuration(block.ended_at - block.started_at) : `${formatDuration(now - block.started_at)}, still blocked`}</td>
                  <td className="number">{block.times}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}
