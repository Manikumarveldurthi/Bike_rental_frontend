import { useQuery } from '@tanstack/react-query';
import { api } from './client';

/** Owner-chosen, customer-facing facts (delivery charge, advance %, delivery radius, contact...). Missing values are omitted by the server. */
export const getPublicInfo = () => api.get('/public/info');

/** Never blocks the page: if the server is slow or down, callers get undefined and show generic wording. */
export function usePublicInfo() {
  return useQuery({ queryKey: ['public-info'], queryFn: getPublicInfo, staleTime: 5 * 60_000, retry: 1 }).data;
}
