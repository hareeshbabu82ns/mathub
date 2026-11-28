import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import apiClient from "./client";
import type { TestSetting, TestSettings, TestType } from "../types";

// Query keys
export const testSettingKeys = {
  all: ["testSettings"] as const,
  lists: () => [...testSettingKeys.all, "list"] as const,
  details: () => [...testSettingKeys.all, "detail"] as const,
  detail: (type: TestType) => [...testSettingKeys.details(), type] as const,
};

// Fetch all test settings
export const useTestSettings = () => {
  return useQuery({
    queryKey: testSettingKeys.lists(),
    queryFn: async () => {
      const { data } = await apiClient.get<TestSetting[]>("/test-settings");
      return data;
    },
  });
};

// Fetch test setting by type
export const useTestSetting = (type: TestType) => {
  return useQuery({
    queryKey: testSettingKeys.detail(type),
    queryFn: async () => {
      const { data } = await apiClient.get<TestSetting>(
        `/test-settings/${type}`
      );
      return data;
    },
    enabled: !!type,
  });
};

// Create or update test setting
export const useSaveTestSetting = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      type,
      settings,
    }: {
      type: TestType;
      settings: TestSettings;
    }) => {
      const { data } = await apiClient.post<TestSetting>("/test-settings", {
        type,
        settings,
      });
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: testSettingKeys.lists() });
      queryClient.setQueryData(testSettingKeys.detail(data.type), data);
    },
  });
};

// Update test setting
export const useUpdateTestSetting = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      type,
      settings,
    }: {
      type: TestType;
      settings: TestSettings;
    }) => {
      const { data } = await apiClient.put<TestSetting>(
        `/test-settings/${type}`,
        { settings }
      );
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: testSettingKeys.lists() });
      queryClient.setQueryData(testSettingKeys.detail(data.type), data);
    },
  });
};
