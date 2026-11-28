import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import apiClient from "./client";
import type { CustomTest, CustomTestInput } from "../types";

export const customTestKeys = {
  all: ["customTests"] as const,
  detail: (id: string) => ["customTests", id] as const,
};

export const useCustomTests = () =>
  useQuery({
    queryKey: customTestKeys.all,
    queryFn: async () => {
      const { data } = await apiClient.get<CustomTest[]>("/custom-tests");
      return data;
    },
  });

export const useCustomTest = (id?: string) =>
  useQuery({
    queryKey: customTestKeys.detail(id ?? ""),
    queryFn: async () => {
      const { data } = await apiClient.get<CustomTest>(`/custom-tests/${id}`);
      return data;
    },
    enabled: !!id,
  });

export const useSaveCustomTest = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, input }: { id?: string; input: CustomTestInput }) => {
      const { data } = id
        ? await apiClient.put<CustomTest>(`/custom-tests/${id}`, input)
        : await apiClient.post<CustomTest>("/custom-tests", input);
      return data;
    },
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: customTestKeys.all });
      qc.setQueryData(customTestKeys.detail(data.id), data);
    },
  });
};

export const useDeleteCustomTest = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/custom-tests/${id}`);
      return id;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: customTestKeys.all }),
  });
};
