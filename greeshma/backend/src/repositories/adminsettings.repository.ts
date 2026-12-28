import { PlatformSettings } from '@prisma/client';
import { prisma } from '../config/database.config';

export type PlatformSettingsUpdate = Partial<Pick<
  PlatformSettings,
  | 'baseRatePerMin'
  | 'gstPercent'
  | 'platformSplitPercent'
  | 'lowBalanceThreshold'
  | 'rateIsGstInclusive'
  | 'newUserOfferMinutes'
  | 'newUserOfferPrice'
  | 'firstCallGuarantee'
  | 'firstCallGuaranteeMinutes'
  | 'lowBalanceWarningSeconds'
  | 'promotionRequiresApproval'
>>;

export const adminSettingsRepository = {
  get: () =>
    prisma.platformSettings.upsert({
      where: { id: 'default' },
      update: {},
      create: { id: 'default' },
    }),

  update: (data: PlatformSettingsUpdate) =>
    prisma.platformSettings.upsert({
      where: { id: 'default' },
      update: data,
      create: { id: 'default', ...data },
    }),
};
