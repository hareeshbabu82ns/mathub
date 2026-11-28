import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import apiClient from "./client";
import type {
  Test,
  CreateTestInput,
  UpdateTestInput,
  TestType,
} from "../types";

// Query keys
export const testKeys = {
  all: ["tests"] as const,
  lists: () => [...testKeys.all, "list"] as const,
  list: (type?: TestType) => [...testKeys.lists(), type] as const,
  details: () => [...testKeys.all, "detail"] as const,
  detail: (id: string) => [...testKeys.details(), id] as const,
};

// Fetch all tests
export const useTests = (type?: TestType, profileId?: string) => {
  return useQuery({
    queryKey: [...testKeys.list(type), profileId ?? "all"],
    queryFn: async () => {
      const params: Record<string, string> = {};
      if (type) params.type = type;
      if (profileId) params.profileId = profileId;
      const { data } = await apiClient.get<Test[]>("/tests", { params });
      return data;
    },
  });
};

// Fetch single test
export const useTest = (id: string) => {
  return useQuery({
    queryKey: testKeys.detail(id),
    queryFn: async () => {
      const { data } = await apiClient.get<Test>(`/tests/${id}`);
      return data;
    },
    enabled: !!id,
  });
};

// Create test
export const useCreateTest = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateTestInput) => {
      const { data } = await apiClient.post<Test>("/tests", input);
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: testKeys.lists() });
      queryClient.invalidateQueries({ queryKey: ["assignments"] });
      queryClient.setQueryData(testKeys.detail(data.id), data);
    },
  });
};

// Update test
export const useUpdateTest = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      input,
    }: {
      id: string;
      input: UpdateTestInput;
    }) => {
      const { data } = await apiClient.put<Test>(`/tests/${id}`, input);
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: testKeys.lists() });
      queryClient.invalidateQueries({ queryKey: ["assignments"] });
      queryClient.setQueryData(testKeys.detail(data.id), data);
    },
  });
};

// Delete test
export const useDeleteTest = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/tests/${id}`);
      return id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: testKeys.lists() });
      queryClient.invalidateQueries({ queryKey: ["assignments"] });
    },
  });
};
