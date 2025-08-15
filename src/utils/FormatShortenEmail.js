export const shortenEmail = (email) => {
  const s = (email ?? '').toString().trim();
  if (!s) return '—';

  const at = s.indexOf('@');
  if (at === -1) {
    // Sin dominio: recorta seguro
    return s.length > 20 ? `${s.slice(0, 17)}…` : s;
  }

  const local = s.slice(0, at);
  const domain = s.slice(at + 1);

  const shortLocal = local.length > 7 ? `${local.slice(0, 7)}…` : local;
  return `${shortLocal}@${domain}`;
};
