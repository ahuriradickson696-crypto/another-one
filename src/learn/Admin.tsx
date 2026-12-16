import { useState, type FormEvent } from 'react';
import { call, fmtDate, type Role, type User } from './api';
import { useSession } from './session';
import { LearnShell } from './shell';
import { Field, Loading, Notice, useAction, useApi, ScrollRegion } from './ui';

const ROLE_LABEL: Record<Role, string> = { student: 'Student', lecturer: 'Lecturer', admin: 'Administrator' };

export function AdminPage() {
  const { user } = useSession();
  const { data, error, loading, reload } = useApi<{ users: User[] }>('adminUsers', {}, user?.role === 'admin');
  const action = useAction();
  const [q, setQ] = useState('');
  const [saved, setSaved] = useState('');

  if (user?.role !== 'admin') {
    return <LearnShell title="Users"><Notice kind="error">Only administrators can manage users.</Notice></LearnShell>;
  }
  const list = (data?.users || []).filter((u) => `${u.name} ${u.email}`.toLowerCase().includes(q.trim().toLowerCase()));
  const setRole = async (u: User, role: Role) => {
    setSaved('');
    const r = await action.run(() => call('adminSetRole', { userId: u.id, role }));
    if (r) { setSaved(`${u.name} is now ${ROLE_LABEL[role].toLowerCase()}.`); reload(); }
  };

  return (
    <LearnShell title={<>Manage <em>users</em></>} subtitle="Give lecturer or administrator access to AVIU Learn accounts." crumbs={[{ label: 'Users', path: '/learn/admin' }]}>
      <div className="lx-toolbar">
        <Field label="Search users" type="search" value={q} onChange={(e: { target: HTMLInputElement }) => setQ(e.target.value)} placeholder="Name or email" />
      </div>
      <Notice kind="error">{action.error}</Notice>
      <Notice kind="success">{saved}</Notice>
      {loading ? <Loading /> : error ? <Notice kind="error">{error}</Notice> : (
        <ScrollRegion label="Users">
          <table className="lx-table">
            <caption className="sr-only">AVIU Learn users ({list.length})</caption>
            <thead><tr><th scope="col">Name</th><th scope="col">Email</th><th scope="col">Joined</th><th scope="col">Role</th></tr></thead>
            <tbody>
              {list.map((u) => (
                <tr key={u.id}>
                  <th scope="row">{u.name}</th>
                  <td>{u.email}</td>
                  <td>{fmtDate(u.created, false)}</td>
                  <td>
                    <select className="lx-input" aria-label={`Role for ${u.name}`} value={u.role} disabled={action.busy || u.id === user.id}
                      onChange={(e) => setRole(u, e.target.value as Role)}>
                      {(Object.keys(ROLE_LABEL) as Role[]).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollRegion>
      )}
    </LearnShell>
  );
}

function EmailPreference({ optOut }: { optOut: boolean }) {
  const [on, setOn] = useState(!optOut);
  const { busy, error, run } = useAction();
  const [saved, setSaved] = useState(false);
  const change = async (next: boolean) => {
    setSaved(false);
    if (await run(() => call('setPreferences', { emailOptOut: !next }))) { setOn(next); setSaved(true); }
  };
  return (
    <section className="lx-card" aria-labelledby="lx-notify">
      <h2 id="lx-notify">Email notifications</h2>
      <label className="lx-check">
        <input type="checkbox" checked={on} disabled={busy} onChange={(e) => change(e.target.checked)} /> Email me about new announcements, new assignments and marked work
      </label>
      <Notice kind="error">{error}</Notice>
      {saved && <Notice kind="success">Saved.</Notice>}
    </section>
  );
}

export function AccountPage() {
  const { user } = useSession();
  const { busy, error, run } = useAction();
  const [done, setDone] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const d = Object.fromEntries(new FormData(form).entries());
    setDone(false);
    if (d.password !== d.confirm) { await run(() => Promise.reject(new Error('The two new passwords do not match.'))); return; }
    const r = await run(() => call('changePassword', d));
    if (r) { setDone(true); form.reset(); }
  };
  return (
    <LearnShell title={<>My <em>account</em></>} crumbs={[{ label: 'My account', path: '/learn/account' }]}>
      <div className="lx-narrow">
        <section className="lx-card" aria-labelledby="lx-profile">
          <h2 id="lx-profile">Profile</h2>
          <dl className="lx-dl">
            <dt>Name</dt><dd>{user?.name}</dd>
            <dt>Email</dt><dd>{user?.email}</dd>
            <dt>Role</dt><dd>{user && ROLE_LABEL[user.role]}</dd>
          </dl>
        </section>
        <EmailPreference optOut={Boolean(user?.emailOptOut)} />
        <form className="lx-card lx-form" onSubmit={submit} aria-labelledby="lx-pw">
          <h2 id="lx-pw">Change password</h2>
          <Field label="Current password" name="current" type="password" autoComplete="current-password" required />
          <Field label="New password" name="password" type="password" autoComplete="new-password" required minLength={8} hint="At least 8 characters, with letters and a number." />
          <Field label="Confirm new password" name="confirm" type="password" autoComplete="new-password" required minLength={8} />
          <Notice kind="error">{error}</Notice>
          {done && <Notice kind="success">Your password has been changed.</Notice>}
          <button type="submit" className="lx-btn lx-btn--primary" disabled={busy}>{busy ? 'Saving…' : 'Change password'}</button>
        </form>
      </div>
    </LearnShell>
  );
}
