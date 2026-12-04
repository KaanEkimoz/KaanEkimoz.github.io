-- GPS samples of buses approaching a Huzur Mahallesi stop (kept 2 days).
-- rem: metres along the route still to go (negative once past the stop);
-- term: the bus was waiting at the start of its route.
CREATE TABLE pos (
  kapino TEXT NOT NULL, stop TEXT NOT NULL, line TEXT NOT NULL,
  t INTEGER NOT NULL, rem INTEGER NOT NULL, term INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (kapino, stop, t)
) WITHOUT ROWID;
CREATE INDEX pos_t ON pos (t);

-- İETT's predictions, one per bus per minute (kept 2 days).
CREATE TABLE pred (
  stop TEXT NOT NULL, line TEXT NOT NULL, kapino TEXT NOT NULL,
  t INTEGER NOT NULL, eta INTEGER NOT NULL,
  PRIMARY KEY (kapino, stop, t)
) WITHOUT ROWID;
CREATE INDEX pred_t ON pred (t);

-- When a bus reached a stop.
CREATE TABLE pass (
  kapino TEXT NOT NULL, stop TEXT NOT NULL, line TEXT NOT NULL, t INTEGER NOT NULL,
  PRIMARY KEY (stop, t, kapino)
) WITHOUT ROWID;
CREATE INDEX pass_t ON pass (t);

-- From rem metres away, the bus then took mins minutes to reach the stop.
-- dg/hour: Istanbul day type (H, C, P) and hour of that sample.
CREATE TABLE leg (
  stop TEXT NOT NULL, line TEXT NOT NULL, dg TEXT NOT NULL, hour INTEGER NOT NULL,
  rembin INTEGER NOT NULL, rem INTEGER NOT NULL, mins REAL NOT NULL, pass_t INTEGER NOT NULL
);
CREATE INDEX leg_bucket ON leg (dg, hour, pass_t);
CREATE INDEX leg_hour ON leg (hour, pass_t);
CREATE INDEX leg_pass ON leg (pass_t);

-- Sarıyer side: minutes from the timetable departure at Hacıosman to Huzur.
CREATE TABLE lag (
  line TEXT NOT NULL, dg TEXT NOT NULL, hour INTEGER NOT NULL,
  dep TEXT NOT NULL, lag REAL NOT NULL, pass_t INTEGER NOT NULL
);
CREATE INDEX lag_bucket ON lag (dg, hour, pass_t);
CREATE INDEX lag_hour ON lag (hour, pass_t);
CREATE INDEX lag_pass ON lag (pass_t);

-- What İETT said (eta) against what happened (actual), in minutes.
CREATE TABLE iett_err (
  stop TEXT NOT NULL, line TEXT NOT NULL, dg TEXT NOT NULL, hour INTEGER NOT NULL,
  eta INTEGER NOT NULL, actual REAL NOT NULL, t INTEGER NOT NULL
);
CREATE INDEX err_t ON iett_err (t);

-- Timetable, current statistics and the latest estimates.
CREATE TABLE meta (k TEXT PRIMARY KEY, v TEXT NOT NULL, at INTEGER NOT NULL);
