ALTER TABLE habit
    ADD COLUMN carried_run     INT NOT NULL DEFAULT 0,
    ADD COLUMN carried_yellows INT NOT NULL DEFAULT 0;
