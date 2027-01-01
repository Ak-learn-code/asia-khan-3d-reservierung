CREATE TABLE IF NOT EXISTS bookings (
 id TEXT PRIMARY KEY, token TEXT UNIQUE, day TEXT, start INTEGER, end INTEGER,
 ids TEXT, state TEXT, expires INTEGER, details TEXT
);
CREATE INDEX IF NOT EXISTS by_day ON bookings(day,start,end);
CREATE TABLE IF NOT EXISTS settings (id INTEGER PRIMARY KEY, config TEXT);
