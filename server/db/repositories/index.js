import { createPortalRepository } from './portalRepo.js';
import { createCompanyRepository } from './companyRepo.js';
import { createAccessRepository } from './accessRepo.js';
import { createAuthRepository } from './authRepo.js';
import { createContactRepository } from './contactRepo.js';
import { createWorkforceRepository } from './workforceRepo.js';
import { createPayrollRepository } from './payrollRepo.js';
import { createPayrollProofsRepository } from './payrollProofsRepo.js';
import { createTicketsRepository } from './ticketsRepo.js';
import { createRequestsRepository } from './requestsRepo.js';
import { createDatabaseRepository } from './databaseRepo.js';
import { createGovernanceRepository } from './governanceRepo.js';

export function createHrmsStore(driver) {
  return {
    ...createPortalRepository(driver),
    ...createCompanyRepository(driver),
    ...createAccessRepository(driver),
    ...createAuthRepository(driver),
    ...createContactRepository(driver),
    ...createWorkforceRepository(driver),
    ...createPayrollRepository(driver),
    ...createPayrollProofsRepository(driver),
    ...createRequestsRepository(driver),
    ...createTicketsRepository(driver),
    ...createGovernanceRepository(driver),
    ...createDatabaseRepository(driver),
  };
}
