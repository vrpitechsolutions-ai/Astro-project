import type { ApiError } from './types';

export class ApiClientError extends Error {
  status: number;
  data?: ApiError | unknown;

  constructor(message: string, status: number, data?: ApiError | unknown) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.data = data;
  }
}
