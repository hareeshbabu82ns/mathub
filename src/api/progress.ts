import { useQuery } from "@tanstack/react-query";
import apiClient from "./client";
import type { ProgressReport } from "../types/progress";

export const useProgress = (profileId: string | undefined, days: number) =>
  useQuery({
    queryKey: ["progress", profileId, days],
    queryFn: async () =>
      (
        await apiClient.get<ProgressReport>("/progress", {
          params: { profileId, days, tz: new Date().getTimezoneOffset() },
        })
      ).data,
    enabled: !!profileId,
    staleTime: 60_000,
  });
