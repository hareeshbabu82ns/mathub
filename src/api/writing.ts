import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import apiClient from "./client";
import type { TracingLetter } from "../lib/tracing/types";
import type { WritingPageData } from "../lib/tracing/pages";

export type TodayPage = WritingPageData & { done: boolean; imageId: string | null };

export const localDate = (d = new Date()) => {
  const z = new Date(d.getTime() - d.getTimezoneOffset() * 60_000);
  return z.toISOString().slice(0, 10);
};

export const useTracingLetters = (script?: string) =>
  useQuery({
    queryKey: ["tracing", "letters", script ?? "all"],
    queryFn: async () => (await apiClient.get<TracingLetter[]>("/tracing/letters", { params: script ? { script } : {} })).data,
    staleTime: 5 * 60_000,
  });

export const useSaveLetter = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (l: Omit<TracingLetter, "key" | "order"> & { order?: number }) => (await apiClient.post("/tracing/letters", l)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tracing"] }),
  });
};

export const useResetLetter = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (key: string) => apiClient.delete("/tracing/letters", { params: { key } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tracing"] }),
  });
};

export const useLetterStars = (profileId: string | undefined, script: string) =>
  useQuery({
    queryKey: ["writing", "stars", profileId, script],
    queryFn: async () => (await apiClient.get<Record<string, number>>("/writing/stars", { params: { profileId, script } })).data,
    enabled: !!profileId,
  });

export const useRecordTrace = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { profileId: string; script: string; char: string; accuracy: number; stars: number; duration?: number }) =>
      (await apiClient.post("/writing/attempts", input)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["writing"] });
      qc.invalidateQueries({ queryKey: ["progress"] });
    },
  });
};

export const useSubmitPage = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { profileId: string; pageId: string; date: string; script: string; duration: number; image: Blob }) => {
      const form = new FormData();
      form.append("profileId", input.profileId);
      form.append("pageId", input.pageId);
      form.append("date", input.date);
      form.append("script", input.script);
      form.append("duration", String(input.duration));
      form.append("file", input.image, "page.png");
      return (await apiClient.post("/writing/attempts", form, { headers: { "Content-Type": "multipart/form-data" } })).data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["writing"] });
      qc.invalidateQueries({ queryKey: ["progress"] });
    },
  });
};

export const useTodayPages = (profileId: string | undefined, script?: string) =>
  useQuery({
    queryKey: ["writing", "today", profileId, localDate(), script ?? ""],
    queryFn: async () =>
      (await apiClient.get<TodayPage[]>("/writing/today", { params: { profileId, date: localDate(), ...(script && { script }) } })).data,
    enabled: !!profileId,
  });

export const useWritingPage = (id?: string) =>
  useQuery({
    queryKey: ["writing", "page", id],
    queryFn: async () => (await apiClient.get<WritingPageData>(`/writing/pages/${encodeURIComponent(id!)}`)).data,
    enabled: !!id && id !== "new",
  });

export const useWritingPages = (from?: string) =>
  useQuery({
    queryKey: ["writing", "pages", from ?? ""],
    queryFn: async () => (await apiClient.get<WritingPageData[]>("/writing/pages", { params: from ? { from } : {} })).data,
  });

export const useSaveWritingPage = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, input }: { id?: string; input: Omit<WritingPageData, "id" | "auto"> }) =>
      (id ? await apiClient.put<WritingPageData>(`/writing/pages/${id}`, input) : await apiClient.post<WritingPageData>("/writing/pages", input)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["writing"] }),
  });
};

export const useDeleteWritingPage = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => apiClient.delete(`/writing/pages/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["writing"] }),
  });
};

export interface WritingAttempt {
  id: string;
  profileId: string;
  kind: "trace" | "page";
  script: string;
  char: string | null;
  pageId: string | null;
  date: string | null;
  accuracy: number | null;
  stars: number;
  imageId: string | null;
  createdAt: string;
}

export const useWritingAttempts = (profileId: string | undefined, kind?: "page" | "trace") =>
  useQuery({
    queryKey: ["writing", "attempts", profileId ?? "all", kind ?? ""],
    queryFn: async () => (await apiClient.get<WritingAttempt[]>("/writing/attempts", { params: { profileId, kind } })).data,
  });
