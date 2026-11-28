import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import apiClient from "./client";
import type { Profile, ProfileInput } from "../types";

export const profileKeys = {
  all: ["profiles"] as const,
};

export const useProfiles = () =>
  useQuery({
    queryKey: profileKeys.all,
    queryFn: async () => {
      const { data } = await apiClient.get<Profile[]>("/profiles");
      return data;
    },
    retry: 0,
  });

export const useCreateProfile = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: ProfileInput) => {
      const { data } = await apiClient.post<Profile>("/profiles", input);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: profileKeys.all }),
  });
};

export const useUpdateProfile = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, input }: { id: string; input: Partial<ProfileInput> }) => {
      const { data } = await apiClient.put<Profile>(`/profiles/${id}`, input);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: profileKeys.all }),
  });
};

export const useDeleteProfile = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/profiles/${id}`);
      return id;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: profileKeys.all }),
  });
};
