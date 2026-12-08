import { createSeedRepository } from './seedRepo.js';
import { createAuthRepository } from './authRepo.js';
import { createWorkforceRepository } from './workforceRepo.js';
import { createRequestsRepository } from './requestsRepo.js';
import { createGovernanceRepository } from './governanceRepo.js';

export function createHrmsStore(driver) {
  return {
    ...createSeedRepository(driver),
    ...createAuthRepository(driver),
    ...createWorkforceRepository(driver),
    ...createRequestsRepository(driver),
    ...createGovernanceRepository(driver),
  };
}
