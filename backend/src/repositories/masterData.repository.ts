import pool from '../database';
import { Queryable } from '../types/database.types';
import { Term } from '../types/lookup.types';
import { AnyMasterRecord, MasterDataKind, MasterDataQuery, MasterInput } from '../types/masterData.types';
import { offsetOf } from '../utils/paging';
import { likePattern } from '../utils/text';
import {
  SUBJECT_JOINS,
  SUBJECT_JSON,
  classroomJson,
  groupJson,
  namedJson,
  teacherJson,
  termJson,
  withTermNames,
} from './fragments';

interface TableDefinition {
  table: string;
  alias: string;
  joins?: string;
  json: string;
  search: string[];
  order: string;
  // Every row elsewhere that points at this one; a referenced row must stay
  usage: string;
  columns: Array<[field: string, column: string]>;
  toRecord?: (item: Record<string, unknown>) => Record<string, unknown>;
}

const references = (alias: string, refs: Array<[table: string, column: string]>): string =>
  refs
    .map(([table, column]) => `(SELECT COUNT(*) FROM ${table} x WHERE x.${column} = ${alias}.id)`)
    .join(' + ');

const NAMED_COLUMNS: TableDefinition['columns'] = [
  ['code', 'code'],
  ['nameTh', 'name_th'],
  ['nameEn', 'name_en'],
];

const named = (table: string, alias: string, refs: Array<[string, string]>): TableDefinition => ({
  table,
  alias,
  json: namedJson(alias),
  search: [`${alias}.code`, `${alias}.name_th`, `${alias}.name_en`],
  order: `${alias}.id`,
  usage: references(alias, refs),
  columns: NAMED_COLUMNS,
});

// Table and column names come from this fixed map only; user input reaches SQL as bound values
const TABLES: Record<MasterDataKind, TableDefinition> = {
  subjects: {
    table: 'subjects',
    alias: 'sub',
    joins: SUBJECT_JOINS,
    json: SUBJECT_JSON,
    search: ['sub.code_th', 'sub.code_en', 'sub.name_th', 'sub.name_en'],
    order: 'sub.code_en',
    usage: references('sub', [['sections', 'subject_id']]),
    columns: [
      ['codeTh', 'code_th'],
      ['codeEn', 'code_en'],
      ['nameTh', 'name_th'],
      ['nameEn', 'name_en'],
      ['credits', 'credits'],
      ['creditPattern', 'credit_pattern'],
      ['curriculumId', 'curriculum_id'],
      ['branchId', 'branch_id'],
      ['subjectGroupId', 'subject_group_id'],
    ],
  },
  'subject-groups': {
    ...named('subject_groups', 'g', [
      ['subjects', 'subject_group_id'],
      ['sections', 'subject_group_id'],
    ]),
    json: groupJson('g'),
    columns: [...NAMED_COLUMNS, ['color', 'color']],
  },
  curricula: named('curricula', 'c', [
    ['subjects', 'curriculum_id'],
    ['students', 'curriculum_id'],
  ]),
  branches: named('branches', 'b', [['subjects', 'branch_id']]),
  classrooms: {
    table: 'classrooms',
    alias: 'cr',
    json: classroomJson('cr'),
    search: ['cr.code', 'cr.name_th', 'cr.name_en', 'cr.building_th', 'cr.building_en'],
    order: 'cr.code',
    usage: references('cr', [['sections', 'classroom_id']]),
    columns: [
      ...NAMED_COLUMNS,
      ['buildingTh', 'building_th'],
      ['buildingEn', 'building_en'],
      ['capacity', 'capacity'],
      ['roomType', 'room_type'],
    ],
  },
  teachers: {
    table: 'teachers',
    alias: 'tc',
    json: teacherJson('tc'),
    search: [
      'tc.code',
      'tc.first_name_th',
      'tc.last_name_th',
      'tc.first_name_en',
      'tc.last_name_en',
      'tc.email',
    ],
    order: 'tc.code',
    // A linked sign-in account counts too: deleting the instructor would quietly unlink it
    usage: references('tc', [
      ['sections', 'teacher_id'],
      ['users', 'teacher_id'],
    ]),
    columns: [
      ['code', 'code'],
      ['titleTh', 'title_th'],
      ['titleEn', 'title_en'],
      ['firstNameTh', 'first_name_th'],
      ['lastNameTh', 'last_name_th'],
      ['firstNameEn', 'first_name_en'],
      ['lastNameEn', 'last_name_en'],
      ['email', 'email'],
      ['maxWeeklyHours', 'max_weekly_hours'],
    ],
  },
  terms: {
    table: 'terms',
    alias: 't',
    json: termJson('t'),
    search: ['t.academic_year::text'],
    order: 't.academic_year DESC, t.semester DESC',
    usage: references('t', [['sections', 'term_id']]),
    columns: [
      ['academicYear', 'academic_year'],
      ['semester', 'semester'],
      ['startDate', 'start_date'],
      ['endDate', 'end_date'],
      ['isCurrent', 'is_current'],
    ],
    toRecord: (item) =>
      withTermNames(item as Omit<Term, 'nameTh' | 'nameEn'>) as unknown as Record<string, unknown>,
  },
};

const fromClause = (def: TableDefinition): string => `FROM ${def.table} ${def.alias} ${def.joins ?? ''}`;

const selectClause = (def: TableDefinition): string =>
  `SELECT ${def.json} AS item, (${def.usage})::int AS usage_count ${fromClause(def)}`;

const searchClause = (def: TableDefinition, placeholder: string): string =>
  `(${def.search.map((column) => `${column} ILIKE ${placeholder}`).join(' OR ')})`;

function toRecord(def: TableDefinition, row: Record<string, unknown>): AnyMasterRecord {
  const item = row['item'] as Record<string, unknown>;
  return { ...(def.toRecord ? def.toRecord(item) : item), usageCount: row['usage_count'] } as AnyMasterRecord;
}

const valuesOf = (def: TableDefinition, input: MasterInput): unknown[] =>
  def.columns.map(([field]) => (input as unknown as Record<string, unknown>)[field]);

export class MasterDataRepository {
  async list(kind: MasterDataKind, query: MasterDataQuery, db: Queryable = pool): Promise<AnyMasterRecord[]> {
    const def = TABLES[kind];
    const values: unknown[] = [query.limit, offsetOf(query)];
    let where = '';
    if (query.search) {
      values.push(likePattern(query.search));
      where = `WHERE ${searchClause(def, '$3')}`;
    }
    const { rows } = await db.query(
      `${selectClause(def)} ${where} ORDER BY ${def.order}, ${def.alias}.id LIMIT $1 OFFSET $2`,
      values,
    );
    return rows.map((row) => toRecord(def, row));
  }

  async count(kind: MasterDataKind, search: string | undefined, db: Queryable = pool): Promise<number> {
    const def = TABLES[kind];
    const { rows } = search
      ? await db.query(`SELECT COUNT(*)::int AS total ${fromClause(def)} WHERE ${searchClause(def, '$1')}`, [
          likePattern(search),
        ])
      : await db.query(`SELECT COUNT(*)::int AS total FROM ${def.table}`);
    return rows[0]?.total as number;
  }

  async find(kind: MasterDataKind, id: number, db: Queryable = pool): Promise<AnyMasterRecord | null> {
    const def = TABLES[kind];
    const { rows } = await db.query(`${selectClause(def)} WHERE ${def.alias}.id = $1`, [id]);
    return rows[0] ? toRecord(def, rows[0]) : null;
  }

  async exists(kind: MasterDataKind, id: number, db: Queryable = pool): Promise<boolean> {
    const { rowCount } = await db.query(`SELECT 1 FROM ${TABLES[kind].table} WHERE id = $1`, [id]);
    return (rowCount ?? 0) > 0;
  }

  // Held until the transaction ends, so no section can start pointing at the row in the meantime
  async lockForUpdate(kind: MasterDataKind, id: number, db: Queryable): Promise<boolean> {
    const { rowCount } = await db.query(`SELECT 1 FROM ${TABLES[kind].table} WHERE id = $1 FOR UPDATE`, [id]);
    return (rowCount ?? 0) > 0;
  }

  async create(kind: MasterDataKind, input: MasterInput, db: Queryable = pool): Promise<number> {
    const def = TABLES[kind];
    const columns = def.columns.map(([, column]) => column);
    const { rows } = await db.query(
      `INSERT INTO ${def.table} (${columns.join(', ')})
       VALUES (${columns.map((_, i) => `$${i + 1}`).join(', ')}) RETURNING id`,
      valuesOf(def, input),
    );
    return rows[0]?.id as number;
  }

  async update(kind: MasterDataKind, id: number, input: MasterInput, db: Queryable = pool): Promise<boolean> {
    const def = TABLES[kind];
    const assignments = def.columns.map(([, column], i) => `${column} = $${i + 2}`);
    const { rowCount } = await db.query(`UPDATE ${def.table} SET ${assignments.join(', ')} WHERE id = $1`, [
      id,
      ...valuesOf(def, input),
    ]);
    return (rowCount ?? 0) > 0;
  }

  async delete(kind: MasterDataKind, id: number, db: Queryable = pool): Promise<boolean> {
    const { rowCount } = await db.query(`DELETE FROM ${TABLES[kind].table} WHERE id = $1`, [id]);
    return (rowCount ?? 0) > 0;
  }

  // Only one term may be current (a partial unique index); the old one steps down first
  async clearCurrentTerm(exceptId: number | null, db: Queryable): Promise<void> {
    await db.query('UPDATE terms SET is_current = FALSE WHERE is_current AND id IS DISTINCT FROM $1', [
      exceptId,
    ]);
  }

  async sectionsOverCapacity(classroomId: number, capacity: number, db: Queryable = pool): Promise<number> {
    const { rows } = await db.query(
      'SELECT COUNT(*)::int AS total FROM sections WHERE classroom_id = $1 AND students_count > $2',
      [classroomId, capacity],
    );
    return rows[0]?.total as number;
  }
}
