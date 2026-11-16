-- Branch is always null for Star Phy Inv locations.
-- Live/sandbox DBs that made branch NOT NULL will reject create location.
-- Run once on the target PostgreSQL database.

ALTER TABLE star.st_locations
  ALTER COLUMN branch DROP NOT NULL;
