-- One grading sheet per section. Each score component is entered out of its own weight, so the
-- weights always add up to the full 100 points.
CREATE TABLE evaluations (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    section_id INT NOT NULL UNIQUE REFERENCES sections(id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL DEFAULT 'not_started'
      CHECK (status IN ('not_started', 'draft', 'submitted', 'approved', 'returned')),
    attendance_weight SMALLINT NOT NULL DEFAULT 10 CHECK (attendance_weight BETWEEN 0 AND 100),
    assignment_weight SMALLINT NOT NULL DEFAULT 20 CHECK (assignment_weight BETWEEN 0 AND 100),
    midterm_weight SMALLINT NOT NULL DEFAULT 30 CHECK (midterm_weight BETWEEN 0 AND 100),
    final_weight SMALLINT NOT NULL DEFAULT 40 CHECK (final_weight BETWEEN 0 AND 100),
    review_comment VARCHAR(1000),
    submitted_at TIMESTAMPTZ,
    submitted_by INT REFERENCES users(id) ON DELETE SET NULL,
    reviewed_at TIMESTAMPTZ,
    reviewed_by INT REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT evaluations_weights_total
      CHECK (attendance_weight + assignment_weight + midterm_weight + final_weight = 100)
);

CREATE INDEX idx_evaluations_status ON evaluations(status);

CREATE TABLE enrollments (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    section_id INT NOT NULL REFERENCES sections(id) ON DELETE CASCADE,
    student_id INT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    attendance_score NUMERIC(5, 2) CHECK (attendance_score BETWEEN 0 AND 100),
    assignment_score NUMERIC(5, 2) CHECK (assignment_score BETWEEN 0 AND 100),
    midterm_score NUMERIC(5, 2) CHECK (midterm_score BETWEEN 0 AND 100),
    final_score NUMERIC(5, 2) CHECK (final_score BETWEEN 0 AND 100),
    grade VARCHAR(2) CHECK (grade IN ('A', 'B+', 'B', 'C+', 'C', 'D+', 'D', 'F')),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT enrollments_section_student_key UNIQUE (section_id, student_id)
);

CREATE INDEX idx_enrollments_student_id ON enrollments(student_id);

-- History is append-only; the actor's name is copied so the timeline survives a renamed account
CREATE TABLE evaluation_history (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    evaluation_id INT NOT NULL REFERENCES evaluations(id) ON DELETE CASCADE,
    action VARCHAR(20) NOT NULL
      CHECK (action IN ('saved', 'submitted', 'approved', 'returned', 'file_added', 'file_removed')),
    actor_id INT,
    actor_name VARCHAR(200) NOT NULL DEFAULT '',
    comment VARCHAR(1000),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_evaluation_history_evaluation_id ON evaluation_history(evaluation_id, created_at DESC);

CREATE TABLE evaluation_attachments (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    evaluation_id INT NOT NULL REFERENCES evaluations(id) ON DELETE CASCADE,
    storage_key VARCHAR(600) NOT NULL UNIQUE,
    file_name VARCHAR(200) NOT NULL,
    content_type VARCHAR(120) NOT NULL,
    size_bytes INT NOT NULL CHECK (size_bytes >= 0),
    uploaded_by INT REFERENCES users(id) ON DELETE SET NULL,
    uploaded_by_name VARCHAR(200) NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_evaluation_attachments_evaluation_id ON evaluation_attachments(evaluation_id);
