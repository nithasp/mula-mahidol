import { withTransaction } from '../database';
import { MasterDataRepository } from '../repositories/masterData.repository';
import { Tx } from '../types/database.types';
import {
  AnyMasterRecord,
  ClassroomInput,
  MasterDataKind,
  MasterDataQuery,
  MasterInput,
  SubjectInput,
  TermInput,
} from '../types/masterData.types';
import { Paged } from '../types/pagination.types';
import { PublicUser } from '../types/user.types';
import { AppError, notFound } from '../utils/errors';
import { pageOf } from '../utils/paging';
import { requireOfficer } from './permissions';

const LABELS: Record<MasterDataKind, string> = {
  subjects: 'Subject',
  'subject-groups': 'Subject group',
  curricula: 'Curriculum',
  branches: 'Branch',
  classrooms: 'Classroom',
  teachers: 'Instructor',
  terms: 'Term',
};

const OFFICERS_ONLY = 'Only academic officers can change master data';

const plural = (count: number, noun: string): string => `${count} ${noun}${count === 1 ? '' : 's'}`;

export function createMasterDataService({ masterData }: { masterData: MasterDataRepository }) {
  async function get(kind: MasterDataKind, id: number): Promise<AnyMasterRecord> {
    const record = await masterData.find(kind, id);
    if (!record) throw notFound(LABELS[kind]);
    return record;
  }

  // A subject names its curriculum, branch and group; each is checked so the caller learns which one is wrong
  async function checkReferences(kind: MasterDataKind, input: MasterInput): Promise<void> {
    if (kind !== 'subjects') return;
    const subject = input as SubjectInput;
    const refs: Array<[MasterDataKind, number]> = [
      ['curricula', subject.curriculumId],
      ['branches', subject.branchId],
      ['subject-groups', subject.subjectGroupId],
    ];
    for (const [refKind, id] of refs) {
      if (!(await masterData.exists(refKind, id))) {
        throw new AppError(`${LABELS[refKind]} does not exist`, 400, 'invalid_request');
      }
    }
  }

  async function beforeWrite(
    kind: MasterDataKind,
    id: number | null,
    input: MasterInput,
    tx: Tx,
  ): Promise<void> {
    if (kind === 'terms' && (input as TermInput).isCurrent) {
      await masterData.clearCurrentTerm(id, tx);
    }
    if (kind === 'classrooms' && id !== null) {
      const { capacity } = input as ClassroomInput;
      const crowded = await masterData.sectionsOverCapacity(id, capacity, tx);
      if (crowded > 0) {
        throw new AppError(
          `${plural(crowded, 'section')} in this room ${crowded === 1 ? 'has' : 'have'} more than ${capacity} students`,
          409,
          'conflict',
          { field: 'capacity' },
        );
      }
    }
  }

  return {
    get,

    list(kind: MasterDataKind, query: MasterDataQuery): Promise<Paged<AnyMasterRecord>> {
      return pageOf(
        query,
        () => masterData.list(kind, query),
        () => masterData.count(kind, query.search),
      );
    },

    async create(actor: PublicUser, kind: MasterDataKind, input: MasterInput): Promise<AnyMasterRecord> {
      requireOfficer(actor, OFFICERS_ONLY);
      await checkReferences(kind, input);
      const id = await withTransaction(async (tx) => {
        await beforeWrite(kind, null, input, tx);
        return masterData.create(kind, input, tx);
      });
      return get(kind, id);
    },

    async update(
      actor: PublicUser,
      kind: MasterDataKind,
      id: number,
      input: MasterInput,
    ): Promise<AnyMasterRecord> {
      requireOfficer(actor, OFFICERS_ONLY);
      await checkReferences(kind, input);
      await withTransaction(async (tx) => {
        if (!(await masterData.lockForUpdate(kind, id, tx))) throw notFound(LABELS[kind]);
        await beforeWrite(kind, id, input, tx);
        await masterData.update(kind, id, input, tx);
      });
      return get(kind, id);
    },

    async remove(actor: PublicUser, kind: MasterDataKind, id: number): Promise<void> {
      requireOfficer(actor, OFFICERS_ONLY);
      await withTransaction(async (tx) => {
        if (!(await masterData.lockForUpdate(kind, id, tx))) throw notFound(LABELS[kind]);
        const record = (await masterData.find(kind, id, tx)) as AnyMasterRecord;
        if (record.usageCount > 0) {
          throw new AppError(
            `${LABELS[kind]} is used by ${plural(record.usageCount, 'record')} and cannot be deleted`,
            409,
            'conflict',
            { usageCount: record.usageCount },
          );
        }
        await masterData.delete(kind, id, tx);
      });
    },
  };
}

export type MasterDataService = ReturnType<typeof createMasterDataService>;
