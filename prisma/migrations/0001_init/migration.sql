CREATE TABLE IF NOT EXISTS venues (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name varchar(120) NOT NULL,
  address varchar(240) NOT NULL,
  description text NOT NULL
);

CREATE TABLE IF NOT EXISTS organizers (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name varchar(120) NOT NULL,
  description text NOT NULL
);

CREATE TABLE IF NOT EXISTS events (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title varchar(120) NOT NULL,
  description text NOT NULL,
  category text NOT NULL CHECK (category IN ('music', 'art', 'cinema', 'other')),
  starts_at timestamptz NOT NULL,
  venue_id integer NOT NULL REFERENCES venues(id),
  organizer_id integer NOT NULL REFERENCES organizers(id)
);

CREATE TABLE IF NOT EXISTS demo_seed (
  id integer PRIMARY KEY
);
