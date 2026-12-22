import { PlatformSettings } from '@prisma/client';
import { z } from 'zod';
import { asyncRoute } from '../lib/http';
import { adminSettingsRepository } from '../repositories/adminsettings.repository';

const settingsUpdateSchema = z.object({
  baseRatePerMin: z.number().finite().min(0.01).max(10_000),
  gstPercent: z.number().finite().min(0).max(100),
  platformSplitPercent: z.number().finite().min(0).max(100),
  lowBalanceThreshold: z.number().finite().min(0).max(1_000_000),
  rateIsGstInclusive: z.boolean(),
  newUserOfferMinutes: z.number().int().min(0).max(60),
  newUserOfferPrice: z.number().finite().min(0).max(1_000_000),
  firstCallGuarantee: z.number().finite().min(0).max(1_000_000),
  firstCallGuaranteeMinutes: z.number().int().min(1).max(60),
  lowBalanceWarningSeconds: z.number().int().min(0).max(3_600),
}).partial().refine(settings => Object.keys(settings).length > 0, {
  message: 'Provide at least one setting to update',
});

function settingsResponse(settings: PlatformSettings) {
  return {
    ...settings,
    revenueSplit: {
      astrologerPercent: 100 - settings.platformSplitPercent,
      platformPercent: settings.platformSplitPercent,
    },
  };
}

export const adminSettingsController = {
  get: asyncRoute(async (_req, res) => {
    const settings = await adminSettingsRepository.get();
    return res.json(settingsResponse(settings));
  }),

  update: asyncRoute(async (req, res) => {
    const parsed = settingsUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Invalid platform settings',
        details: parsed.error.flatten().fieldErrors,
      });
    }
    const settings = await adminSettingsRepository.update(parsed.data);
    return res.json(settingsResponse(settings));
  }),
};
