import { useMutation, useQueryClient } from "@tanstack/react-query";
import apiClient from "./client";

export interface GamePlayInput {
  profileId: string;
  gameId: string;
  grade: number;
  score: number;
  stars: number;
  duration?: number;
}

/** Fire-and-forget: games keep working offline, the server copy feeds progress charts. */
export const useRecordGamePlay = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: GamePlayInput) => (await apiClient.post("/game-plays", input)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["progress"] }),
  });
};
