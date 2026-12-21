import { apiClient } from '../lib/api/client';
import type { Kundali, PatchPreferencesDto, PatchUserMeDto, SaveBirthDetailsDto, UserMe } from '../lib/api/types';

export const userService = {
  getMe() {
    return apiClient.get<UserMe>('/users/me');
  },
  patchMe(payload: PatchUserMeDto) {
    return apiClient.patch<UserMe>('/users/me', payload);
  },
  saveBirthDetails(payload: SaveBirthDetailsDto) {
    return apiClient.put<{ profile: UserMe; kundali: Kundali }>('/users/me/birth-details', payload);
  },
  getKundali() {
    return apiClient.get<Kundali>('/users/me/kundali');
  },
  patchPreferences(payload: PatchPreferencesDto) {
    return apiClient.patch<UserMe['preferences']>('/users/me/preferences', payload);
  },
};
