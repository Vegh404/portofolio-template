import type { Metadata } from "next";
import { PasswordForm, TokenForm } from "@/components/admin/forms";
import { formatDuration } from "@/components/admin/format";
import { Panel } from "@/components/admin/parts";
import { MIN_PASSWORD } from "@/server/accounts";
import { hasAgentToken, serverStats } from "@/server/samples";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireUser();
  const { last } = serverStats("24h");
  const active = hasAgentToken();
  return (
    <>
      <header className="admin-head">
        <h1>Settings</h1>
      </header>
      <div className="app-cards">
        <Panel title="Server agent">
          <div className="box-text">
            <p>
              The agent sends CPU, memory, disk, network, container status and blocked addresses once a minute. It takes no commands, and its
              token can only deliver measurements.
            </p>
            <p>
              <strong>{active ? "A token is active." : "No token yet."}</strong>{" "}
              {last ? `Last report ${formatDuration(Date.now() - last.at)} ago.` : "No report received so far."}
            </p>
            <TokenForm active={active} />
          </div>
        </Panel>
        <Panel title="Password">
          <div className="box-text">
            <PasswordForm username={user.username} minLength={MIN_PASSWORD} />
          </div>
        </Panel>
      </div>
    </>
  );
}
