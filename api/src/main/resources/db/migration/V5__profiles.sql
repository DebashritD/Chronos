-- Personal (position 1) and an optional Work (position 2) per account; habits and tasks belong to one of them.
CREATE TABLE profile (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id     BIGINT      NOT NULL REFERENCES app_user (id) ON DELETE CASCADE,
    position    SMALLINT    NOT NULL CHECK (position IN (1, 2)),
    name        VARCHAR(24) NOT NULL,
    max_yellows INT         NOT NULL DEFAULT 2 CHECK (max_yellows BETWEEN 1 AND 7),
    enabled     BOOLEAN     NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT profile_user_position_uq UNIQUE (user_id, position)
);
INSERT INTO profile (user_id, position, name, max_yellows) SELECT id, 1, 'Personal', max_yellows FROM app_user;

ALTER TABLE habit ADD COLUMN profile_id BIGINT REFERENCES profile (id) ON DELETE CASCADE;
UPDATE habit h SET profile_id = p.id FROM profile p WHERE p.user_id = h.user_id AND p.position = 1;
ALTER TABLE habit ALTER COLUMN profile_id SET NOT NULL;
CREATE INDEX habit_profile_ix ON habit (profile_id);

ALTER TABLE task ADD COLUMN profile_id BIGINT REFERENCES profile (id) ON DELETE CASCADE;
UPDATE task t SET profile_id = p.id FROM profile p WHERE p.user_id = t.user_id AND p.position = 1;
ALTER TABLE task ALTER COLUMN profile_id SET NOT NULL;
CREATE INDEX task_profile_ix ON task (profile_id);

ALTER TABLE app_user DROP COLUMN max_yellows;
