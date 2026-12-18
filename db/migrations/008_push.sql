-- Device capabilities are private. The runtime can enumerate owners only through
-- push_owners(), and can unlink a previous account with proof of the full subscription.
CREATE TABLE remindme.push_devices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id text NOT NULL REFERENCES remindme.workspaces(owner_id),
  endpoint_hash text UNIQUE NOT NULL,
  proof text UNIQUE NOT NULL,
  subscription jsonb NOT NULL,
  active_on date NOT NULL,
  UNIQUE(owner_id,id)
);
CREATE TABLE remindme.push_events (
  owner_id text NOT NULL,
  device_id uuid NOT NULL,
  event_key text NOT NULL,
  token uuid UNIQUE NOT NULL DEFAULT gen_random_uuid(),
  commitment_id uuid,
  attempts integer NOT NULL DEFAULT 1,
  retry_at timestamptz NOT NULL,
  expires_at timestamptz NOT NULL,
  sent boolean NOT NULL DEFAULT false,
  PRIMARY KEY(owner_id,device_id,event_key),
  FOREIGN KEY(owner_id,device_id) REFERENCES remindme.push_devices(owner_id,id) ON DELETE CASCADE
);

ALTER TABLE remindme.push_devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE remindme.push_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE remindme.push_events FORCE ROW LEVEL SECURITY;
CREATE POLICY owner_only ON remindme.push_devices USING (owner_id=current_setting('app.user_id',true));
CREATE POLICY owner_only ON remindme.push_events USING (owner_id=current_setting('app.user_id',true));
GRANT SELECT,INSERT,UPDATE,DELETE ON remindme.push_devices,remindme.push_events TO remindme_runtime;

CREATE FUNCTION remindme.push_owners() RETURNS SETOF text
LANGUAGE sql SECURITY DEFINER SET search_path = pg_catalog AS $$
 SELECT DISTINCT owner_id FROM remindme.push_devices
$$;
CREATE FUNCTION remindme.unlink_previous(text) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = pg_catalog AS $$
 DELETE FROM remindme.push_devices WHERE proof=$1 AND owner_id<>nullif(current_setting('app.user_id',true),'')
$$;
REVOKE ALL ON FUNCTION remindme.push_owners(),remindme.unlink_previous(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION remindme.push_owners(),remindme.unlink_previous(text) TO remindme_runtime;
