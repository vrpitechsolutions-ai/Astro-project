import { z } from 'zod';
import { Response } from 'express';
import { asyncRoute } from '../lib/http';
import { adminLevelsRepository } from '../repositories/adminlevels.repository';
import { adminSettingsRepository } from '../repositories/adminsettings.repository';
import { getLevels } from '../services/platform-settings.service';

const levelSettingsUpdateSchema = z.object({
  associatePayout: z.number().finite().min(0).max(1_000_000),
  seniorPayout: z.number().finite().min(0).max(1_000_000),
  expertPayout: z.number().finite().min(0).max(1_000_000),
  seniorMinCalls: z.number().int().min(1).max(1_000_000),
  seniorMinRating: z.number().finite().min(0).max(5),
  expertMinCalls: z.number().int().min(2).max(1_000_000),
  expertMinRating: z.number().finite().min(0).max(5),
  promotionRequiresApproval: z.boolean(),
}).partial().refine(settings => Object.keys(settings).length > 0, {
  message: 'Provide at least one level setting to update',
});

function configuredLevels(levels: Awaited<ReturnType<typeof getLevels>>) {
  const associate = levels.find(level => level.code === 'ASSOCIATE');
  const senior = levels.find(level => level.code === 'SENIOR');
  const expert = levels.find(level => level.code === 'EXPERT');
  if (!associate || !senior || !expert) return null;
  return { associate, senior, expert };
}

function levelSettingsResponse(
  settings: Awaited<ReturnType<typeof adminSettingsRepository.get>>,
  levels: Awaited<ReturnType<typeof getLevels>>,
  pendingPromotionsCount: number,
  config: NonNullable<ReturnType<typeof configuredLevels>>,
) {
  return {
    levels: levels.filter(level => level.isActive),
    associatePayout: config.associate.payoutPerMin,
    seniorPayout: config.senior.payoutPerMin,
    expertPayout: config.expert.payoutPerMin,
    seniorMinCalls: config.senior.minCalls,
    seniorMinRating: config.senior.minRating,
    expertMinCalls: config.expert.minCalls,
    expertMinRating: config.expert.minRating,
    promotionRequiresApproval: settings.promotionRequiresApproval,
    pendingPromotionsCount,
  };
}

function requiredLevelConfigurationError(res: Response) {
  return res.status(500).json({ error: 'Required level configuration is missing' });
}

export const adminLevelsController = {
  get: asyncRoute(async (_req, res) => {
    const [settings, levels, pendingPromotionsCount] = await Promise.all([
      adminSettingsRepository.get(),
      getLevels(true),
      adminLevelsRepository.countPendingPromotions(),
    ]);
    const config = configuredLevels(levels);
    if (!config) return requiredLevelConfigurationError(res);
    return res.json(levelSettingsResponse(settings, levels, pendingPromotionsCount, config));
  }),

  update: asyncRoute(async (req, res) => {
    const parsed = levelSettingsUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Invalid level settings',
        details: parsed.error.flatten().fieldErrors,
      });
    }

    const currentLevels = await getLevels(true);
    const config = configuredLevels(currentLevels);
    if (!config) return requiredLevelConfigurationError(res);

    const seniorMinCalls = parsed.data.seniorMinCalls ?? config.senior.minCalls;
    const seniorMinRating = parsed.data.seniorMinRating ?? config.senior.minRating;
    const expertMinCalls = parsed.data.expertMinCalls ?? config.expert.minCalls;
    const expertMinRating = parsed.data.expertMinRating ?? config.expert.minRating;

    if (expertMinCalls <= seniorMinCalls || expertMinRating < seniorMinRating) {
      return res.status(400).json({
        error: 'Expert thresholds must exceed senior call threshold and meet or exceed its rating threshold',
      });
    }

    await Promise.all([
      parsed.data.associatePayout !== undefined
        ? adminLevelsRepository.update('ASSOCIATE', { payoutPerMin: parsed.data.associatePayout })
        : Promise.resolve(),
      parsed.data.seniorPayout !== undefined
        ? adminLevelsRepository.update('SENIOR', { payoutPerMin: parsed.data.seniorPayout })
        : Promise.resolve(),
      parsed.data.expertPayout !== undefined
        ? adminLevelsRepository.update('EXPERT', { payoutPerMin: parsed.data.expertPayout })
        : Promise.resolve(),
      adminLevelsRepository.update('SENIOR', {
        minCalls: seniorMinCalls,
        minRating: seniorMinRating,
      }),
      adminLevelsRepository.update('EXPERT', {
        minCalls: expertMinCalls,
        minRating: expertMinRating,
      }),
    ]);

    const settings = parsed.data.promotionRequiresApproval !== undefined
      ? await adminSettingsRepository.update({
        promotionRequiresApproval: parsed.data.promotionRequiresApproval,
      })
      : await adminSettingsRepository.get();

    const [levels, pendingPromotionsCount] = await Promise.all([
      getLevels(true),
      adminLevelsRepository.countPendingPromotions(),
    ]);
    const updatedConfig = configuredLevels(levels);
    if (!updatedConfig) return requiredLevelConfigurationError(res);
    return res.json(levelSettingsResponse(settings, levels, pendingPromotionsCount, updatedConfig));
  }),
};
