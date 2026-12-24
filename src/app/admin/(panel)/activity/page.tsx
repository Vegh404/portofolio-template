import type { Metadata } from "next";
import { formatTime } from "@/components/admin/format";
import { Panel } from "@/components/admin/parts";
import { recentActivity } from "@/server/accounts";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Activity" };

const alarming = ["Sign-in failed", "Sign-in blocked"];

export default async function ActivityPage() {
  await requireUser();
  return (
    <>
      <header className="admin-head">
        <h1>Activity</h1>
        <p>Who signed in and what they changed. Entries are kept for 90 days.</p>
      </header>
      <Panel title="Latest 100 entries">
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Time</th>
                <th>Action</th>
                <th>Username</th>
                <th>Address</th>
              </tr>
            </thead>
            <tbody>
              {recentActivity().map((entry) => (
                <tr key={entry.id}>
                  <td>{formatTime(entry.at)}</td>
                  <th scope="row" data-alert={alarming.includes(entry.action)}>
                    {entry.action}
                  </th>
                  <td>{entry.username}</td>
                  <td>{entry.client}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  );
}
