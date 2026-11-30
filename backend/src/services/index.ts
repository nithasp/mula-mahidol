import { AuditLogRepository } from '../repositories/auditLog.repository';
import { EvaluationRepository } from '../repositories/evaluation.repository';
import { LookupRepository } from '../repositories/lookup.repository';
import { MasterDataRepository } from '../repositories/masterData.repository';
import { RefreshTokenRepository } from '../repositories/refreshToken.repository';
import { SectionRepository } from '../repositories/section.repository';
import { UserRepository } from '../repositories/user.repository';
import { createAuditService } from './audit.service';
import { createEvaluationService } from './evaluation.service';
import { createLookupService } from './lookup.service';
import { createMasterDataService } from './masterData.service';
import { createScheduleService } from './schedule.service';
import { createSectionService } from './section.service';
import { createStorageDriver, createStorageService } from './storage/storage.service';
import { createTokenService } from './token.service';
import { createUserService } from './user.service';

export const repositories = {
  auditLogs: new AuditLogRepository(),
  evaluations: new EvaluationRepository(),
  lookups: new LookupRepository(),
  masterData: new MasterDataRepository(),
  refreshTokens: new RefreshTokenRepository(),
  sections: new SectionRepository(),
  users: new UserRepository(),
};

const { auditLogs, evaluations, lookups, masterData, refreshTokens, sections, users } = repositories;

export const storageService = createStorageService(createStorageDriver());
export const auditService = createAuditService({ auditLogs });
export const tokenService = createTokenService({ refreshTokens, users, audit: auditService });
export const userService = createUserService({ users, lookups, storage: storageService });
export const lookupService = createLookupService({ lookups });
export const masterDataService = createMasterDataService({ masterData });
export const scheduleService = createScheduleService({ sections, lookups: lookupService });
export const sectionService = createSectionService({
  sections,
  evaluations,
  lookups: lookupService,
  storage: storageService,
});
export const evaluationService = createEvaluationService({ evaluations, sections, storage: storageService });
