CREATE EXTENSION IF NOT EXISTS btree_gist;

-- A section is one class group of a subject in a term. Its weekly meeting is optional until the
-- timetable is planned; time_slot places that meeting on a fixed reference week so overlaps can
-- be compared with a range operator.
CREATE TABLE sections (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    term_id INT NOT NULL REFERENCES terms(id),
    subject_id INT NOT NULL REFERENCES subjects(id),
    subject_group_id INT NOT NULL REFERENCES subject_groups(id),
    class_group SMALLINT NOT NULL CHECK (class_group BETWEEN 1 AND 99),
    grade_levels SMALLINT[] NOT NULL
      CHECK (cardinality(grade_levels) > 0 AND grade_levels <@ ARRAY[1, 2, 3, 4, 5, 6]::SMALLINT[]),
    students_count SMALLINT NOT NULL CHECK (students_count BETWEEN 1 AND 999),
    classroom_id INT REFERENCES classrooms(id),
    teacher_id INT NOT NULL REFERENCES teachers(id),
    weekly_hours NUMERIC(4, 1) NOT NULL CHECK (weekly_hours > 0 AND weekly_hours <= 40),
    note VARCHAR(500),
    day_of_week SMALLINT CHECK (day_of_week BETWEEN 1 AND 7),
    start_time TIME,
    end_time TIME,
    time_slot TSRANGE GENERATED ALWAYS AS (
      CASE
        WHEN day_of_week IS NULL OR start_time IS NULL OR end_time IS NULL THEN NULL
        ELSE tsrange(DATE '2000-01-02' + day_of_week + start_time, DATE '2000-01-02' + day_of_week + end_time, '[)')
      END
    ) STORED,
    created_by INT REFERENCES users(id) ON DELETE SET NULL,
    updated_by INT REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT sections_term_subject_class_group_key UNIQUE (term_id, subject_id, class_group),
    CONSTRAINT sections_schedule_complete CHECK (
      (day_of_week IS NULL AND start_time IS NULL AND end_time IS NULL)
      OR (day_of_week IS NOT NULL AND start_time IS NOT NULL AND end_time IS NOT NULL AND end_time > start_time)
    ),
    -- The database itself refuses a double-booked instructor or room, whatever the application checks
    CONSTRAINT sections_teacher_time_excl
      EXCLUDE USING gist (term_id WITH =, teacher_id WITH =, time_slot WITH &&) WHERE (time_slot IS NOT NULL),
    CONSTRAINT sections_classroom_time_excl
      EXCLUDE USING gist (term_id WITH =, classroom_id WITH =, time_slot WITH &&)
      WHERE (time_slot IS NOT NULL AND classroom_id IS NOT NULL)
);

CREATE INDEX idx_sections_term_id ON sections(term_id);
CREATE INDEX idx_sections_subject_id ON sections(subject_id);
CREATE INDEX idx_sections_teacher_id ON sections(teacher_id);
CREATE INDEX idx_sections_classroom_id ON sections(classroom_id);
CREATE INDEX idx_sections_grade_levels ON sections USING gin (grade_levels);
