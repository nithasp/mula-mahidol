-- Academic years use the Thai Buddhist calendar (2569 = 2026). Only one term can be the current one.
CREATE TABLE terms (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    academic_year SMALLINT NOT NULL CHECK (academic_year BETWEEN 2500 AND 2700),
    semester SMALLINT NOT NULL CHECK (semester IN (1, 2, 3)),
    start_date DATE,
    end_date DATE,
    is_current BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT terms_year_semester_key UNIQUE (academic_year, semester)
);

CREATE UNIQUE INDEX terms_single_current_key ON terms (is_current) WHERE is_current;

CREATE TABLE curricula (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code VARCHAR(20) NOT NULL UNIQUE,
    name_th VARCHAR(200) NOT NULL,
    name_en VARCHAR(200) NOT NULL
);

CREATE TABLE branches (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code VARCHAR(20) NOT NULL UNIQUE,
    name_th VARCHAR(200) NOT NULL,
    name_en VARCHAR(200) NOT NULL
);

CREATE TABLE subject_groups (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code VARCHAR(20) NOT NULL UNIQUE,
    name_th VARCHAR(200) NOT NULL,
    name_en VARCHAR(200) NOT NULL,
    color VARCHAR(7) NOT NULL DEFAULT '#1D4F91' CHECK (color ~ '^#[0-9A-Fa-f]{6}$')
);

CREATE TABLE teachers (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code VARCHAR(20) NOT NULL UNIQUE,
    title_th VARCHAR(30) NOT NULL DEFAULT '',
    title_en VARCHAR(40) NOT NULL DEFAULT '',
    first_name_th VARCHAR(100) NOT NULL,
    last_name_th VARCHAR(100) NOT NULL,
    first_name_en VARCHAR(100) NOT NULL,
    last_name_en VARCHAR(100) NOT NULL,
    email VARCHAR(150),
    max_weekly_hours SMALLINT NOT NULL DEFAULT 15 CHECK (max_weekly_hours BETWEEN 1 AND 60),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE classrooms (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code VARCHAR(20) NOT NULL UNIQUE,
    name_th VARCHAR(150) NOT NULL,
    name_en VARCHAR(150) NOT NULL,
    building_th VARCHAR(150) NOT NULL DEFAULT '',
    building_en VARCHAR(150) NOT NULL DEFAULT '',
    capacity SMALLINT NOT NULL CHECK (capacity > 0),
    room_type VARCHAR(20) NOT NULL DEFAULT 'lecture'
      CHECK (room_type IN ('lecture', 'computer', 'language_lab', 'meeting'))
);

CREATE TABLE subjects (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code_th VARCHAR(20) NOT NULL UNIQUE,
    code_en VARCHAR(20) NOT NULL UNIQUE,
    name_th VARCHAR(200) NOT NULL,
    name_en VARCHAR(200) NOT NULL,
    credits SMALLINT NOT NULL CHECK (credits BETWEEN 0 AND 12),
    credit_pattern VARCHAR(20) NOT NULL DEFAULT '',
    curriculum_id INT NOT NULL REFERENCES curricula(id),
    branch_id INT NOT NULL REFERENCES branches(id),
    subject_group_id INT NOT NULL REFERENCES subject_groups(id)
);

CREATE INDEX idx_subjects_curriculum_id ON subjects(curriculum_id);
CREATE INDEX idx_subjects_branch_id ON subjects(branch_id);

CREATE TABLE students (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    student_code VARCHAR(10) NOT NULL UNIQUE,
    title_th VARCHAR(20) NOT NULL DEFAULT '',
    title_en VARCHAR(20) NOT NULL DEFAULT '',
    first_name_th VARCHAR(100) NOT NULL,
    last_name_th VARCHAR(100) NOT NULL,
    first_name_en VARCHAR(100) NOT NULL,
    last_name_en VARCHAR(100) NOT NULL,
    curriculum_id INT REFERENCES curricula(id),
    grade_level SMALLINT NOT NULL CHECK (grade_level BETWEEN 1 AND 6),
    email VARCHAR(150)
);
