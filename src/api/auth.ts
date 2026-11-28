import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import apiClient from "./client";

export interface AuthStatus {
  pinSet: boolean;
  unlocked: boolean;
}

export const authKeys = { status: ["auth", "status"] as const };

export const useAuthStatus = () =>
  useQuery({
    queryKey: authKeys.status,
    queryFn: async () => (await apiClient.get<AuthStatus>("/auth/status")).data,
    staleTime: 30_000,
    retry: 0,
  });

/** Pulls the server's error message out of an axios error. */
export const apiError = (e: unknown, fallback = "Something went wrong") =>
  (isAxiosError(e) && (e.response?.data as { error?: string } | undefined)?.error) || fallback;

function useAuthMutation<T>(fn: (v: T) => Promise<unknown>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["auth"] }),
  });
}

export const useUnlock = () => useAuthMutation((pin: string) => apiClient.post("/auth/unlock", { pin }));
export const useSetPin = () => useAuthMutation((pin: string) => apiClient.post("/auth/pin", { pin }));
export const useLock = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => apiClient.post("/auth/lock"),
    // Drop grown-up-only cached data (progress reports) on lock.
    onSuccess: () => {
      qc.removeQueries({ queryKey: ["progress"] });
      return qc.invalidateQueries({ queryKey: ["auth"] });
    },
  });
};
