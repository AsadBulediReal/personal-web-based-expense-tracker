import { Mail, PiggyBank, Send, ShieldCheck, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import Button from "../components/Button.jsx";
import { api } from "../services/api.js";
import { useAuthStore } from "../store/authStore.js";

export default function SettingsPage() {
  const user = useAuthStore((state) => state.user);
  const [emailSettings, setEmailSettings] = useState({ enabled: false, recipients: [], smtpConfigured: false });
  const [newEmail, setNewEmail] = useState("");
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function loadEmailSettings() {
      const { data } = await api.get("/reports/email-settings");
      setEmailSettings(data);
    }

    loadEmailSettings().catch(() => setStatus("Unable to load email report settings."));
  }, []);

  function addRecipient() {
    const email = newEmail.trim().toLowerCase();
    if (!email) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setStatus("Enter a valid email address.");
      return;
    }

    setEmailSettings({
      ...emailSettings,
      recipients: [...new Set([...emailSettings.recipients, email])]
    });
    setNewEmail("");
    setStatus("");
  }

  function removeRecipient(email) {
    setEmailSettings({
      ...emailSettings,
      recipients: emailSettings.recipients.filter((recipient) => recipient !== email)
    });
  }

  async function saveEmailSettings() {
    setSaving(true);
    setStatus("");

    try {
      const { data } = await api.put("/reports/email-settings", emailSettings);
      setEmailSettings(data);
      setStatus("Email report settings saved.");
    } catch (error) {
      setStatus(error.response?.data?.message || "Unable to save email settings.");
    } finally {
      setSaving(false);
    }
  }

  async function sendNow() {
    setSaving(true);
    setStatus("");

    try {
      await saveEmailSettings();
      const { data } = await api.post("/reports/send-yesterday-email");
      setStatus(`${data.message} to ${data.result.recipients.length} recipient(s).`);
    } catch (error) {
      setStatus(error.response?.data?.message || "Unable to send yesterday report.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-normal">Settings</h1>
        <p className="text-sm text-slate-500">Account and security basics</p>
      </div>
      <section className="rounded border border-slate-200 bg-white p-5 shadow-soft">
        <div className="mb-5 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded bg-emerald-50 text-mint">
            <ShieldCheck size={20} />
          </div>
          <div>
            <h2 className="font-bold">Profile</h2>
            <p className="text-sm text-slate-500">Single-user account details</p>
          </div>
        </div>
        <dl className="grid gap-4 sm:grid-cols-3">
          <div>
            <dt className="text-xs uppercase text-slate-500">Name</dt>
            <dd className="font-semibold">{user?.name}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-slate-500">Email</dt>
            <dd className="font-semibold">{user?.email}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-slate-500">Currency</dt>
            <dd className="font-semibold">{user?.currency}</dd>
          </div>
        </dl>
      </section>
      <section className="rounded border border-slate-200 bg-white p-5 shadow-soft">
        <div className="mb-5 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded bg-emerald-50 text-mint">
            <Mail size={20} />
          </div>
          <div>
            <h2 className="font-bold">Daily expense email</h2>
            <p className="text-sm text-slate-500">Send yesterday's expense summary and details to selected emails.</p>
          </div>
        </div>

        <div className="space-y-4">
          <label className="flex items-center justify-between gap-4 rounded border border-slate-200 p-3">
            <span>
              <span className="block text-sm font-semibold">Enable daily report</span>
              <span className="text-xs text-slate-500">Runs every day at 8:00 AM Asia/Karachi by default.</span>
            </span>
            <input
              className="h-5 w-5 accent-mint"
              type="checkbox"
              checked={emailSettings.enabled}
              onChange={(event) => setEmailSettings({ ...emailSettings, enabled: event.target.checked })}
            />
          </label>

          <div>
            <label className="text-sm font-medium text-slate-600">Recipient emails</label>
            <div className="mt-1 flex gap-2">
              <input
                className="focus-ring w-full rounded border border-slate-200 px-3 py-2"
                type="email"
                placeholder="name@example.com"
                value={newEmail}
                onChange={(event) => setNewEmail(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    addRecipient();
                  }
                }}
              />
              <Button type="button" variant="secondary" onClick={addRecipient}>
                Add
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            {emailSettings.recipients.length ? (
              emailSettings.recipients.map((email) => (
                <div key={email} className="flex items-center justify-between gap-3 rounded border border-slate-200 px-3 py-2 text-sm">
                  <span>{email}</span>
                  <button className="focus-ring rounded p-2 text-slate-500 hover:bg-red-50 hover:text-coral" type="button" onClick={() => removeRecipient(email)} aria-label="Remove email">
                    <Trash2 size={16} />
                  </button>
                </div>
              ))
            ) : (
              <p className="rounded border border-dashed border-slate-300 p-3 text-sm text-slate-500">No recipient emails added yet.</p>
            )}
          </div>

          <div className="rounded border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">
            SMTP status: <span className={emailSettings.smtpConfigured ? "font-semibold text-mint" : "font-semibold text-coral"}>{emailSettings.smtpConfigured ? "Configured" : "Not configured"}</span>
          </div>

          {status ? <p className="rounded bg-slate-50 px-3 py-2 text-sm text-slate-600">{status}</p> : null}

          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={saveEmailSettings} disabled={saving}>
              Save email settings
            </Button>
            <Button type="button" variant="secondary" onClick={sendNow} disabled={saving || !emailSettings.recipients.length}>
              <Send size={16} />
              Send yesterday now
            </Button>
          </div>
        </div>
      </section>
      <section className="rounded border border-slate-200 bg-white p-5 shadow-soft">
        <div className="mb-5 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded bg-emerald-50 text-mint">
            <PiggyBank size={20} />
          </div>
          <div>
            <h2 className="font-bold">Initial Balances</h2>
            <p className="text-sm text-slate-500">Set your starting amounts for each account.</p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {["bank", "cash", "card", "wallet", "other"].map((mode) => (
            <div key={mode}>
              <label className="text-xs uppercase text-slate-500">{mode}</label>
              <input
                className="focus-ring mt-1 w-full rounded border border-slate-200 px-3 py-2 text-sm font-semibold"
                type="number"
                value={user?.initialBalances?.[mode] || 0}
                onChange={async (e) => {
                  const val = parseFloat(e.target.value) || 0;
                  try {
                    await useAuthStore.getState().updateProfile({
                      initialBalances: { ...user.initialBalances, [mode]: val }
                    });
                  } catch (err) {
                    setStatus(`Failed to update ${mode} balance.`);
                  }
                }}
              />
            </div>
          ))}
        </div>
      </section>
      <section className="rounded border border-slate-200 bg-white p-5 shadow-soft">
        <h2 className="font-bold">Security checklist</h2>
        <ul className="mt-3 space-y-2 text-sm text-slate-600">
          <li>Password hashing is handled by bcrypt on the API.</li>
          <li>JWT auth is sent with bearer tokens.</li>
          <li>Helmet, CORS, rate limiting, and request validation are enabled.</li>
          <li>Use HTTPS and encrypted deployment secrets in production.</li>
        </ul>
      </section>
    </div>
  );
}
