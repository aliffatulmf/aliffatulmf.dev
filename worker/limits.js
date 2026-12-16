const day = 86_400_000;

export const initialize = (sql) => {
  sql.exec(
    "CREATE TABLE IF NOT EXISTS sends (id TEXT PRIMARY KEY, email TEXT, ip TEXT, expires INTEGER)"
  );
  for (const column of ["email", "ip", "expires"]) {
    sql.exec(`CREATE INDEX IF NOT EXISTS by_${column} ON sends(${column})`);
  }
};

export const purge = (sql, now) => {
  sql.exec("DELETE FROM sends WHERE expires <= ?", now);
};

// All queries run synchronously on one Durable Object, before any network I/O.
export const reserve = (sql, id, email, ip, now) => {
  purge(sql, now);
  const [row] = sql.exec(
    `SELECT max(
 coalesce((SELECT min(expires) FROM sends WHERE email = ? HAVING count(*) >= 2),0),
 coalesce((SELECT min(expires) FROM sends WHERE ip = ? HAVING count(*) >= 5),0)
 ) AS blocked`,
    email,
    ip
  );
  if (row.blocked) {
    return Math.ceil((row.blocked - now) / 1000);
  }
  sql.exec("INSERT INTO sends VALUES (?, ?, ?, ?)", id, email, ip, now + day);
  return 0;
};
