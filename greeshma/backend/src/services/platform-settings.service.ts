import { adminLevelsRepository } from '../repositories/adminlevels.repository';
import { adminSettingsRepository } from '../repositories/adminsettings.repository';

export function getPlatformSettings() {
  return adminSettingsRepository.get();
}

export async function getLevels(includeInactive = false) {
  const defaults = [
    { code: 'ASSOCIATE' as const, name: 'Associate', rank: 0, payoutPerMin: 4, minCalls: 0, minRating: 0 },
    { code: 'SENIOR' as const, name: 'Senior', rank: 1, payoutPerMin: 5, minCalls: 100, minRating: 4.3 },
    { code: 'EXPERT' as const, name: 'Expert', rank: 2, payoutPerMin: 6, minCalls: 500, minRating: 4.6 },
  ];

  await Promise.all(defaults.map(level => adminLevelsRepository.upsertDefault(level)));
  return adminLevelsRepository.getAll(includeInactive);
}
