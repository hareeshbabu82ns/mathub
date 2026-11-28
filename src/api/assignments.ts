import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import apiClient from "./client";
import { localDate } from "./writing";
import type { Assignment, AssignmentInput, AssignmentResult, AssignmentTodo } from "../types";

export type AssignmentWithResults = Assignment & { results: AssignmentResult[] };

export const assignmentKeys = {
  all: ["assignments"] as const,
  detail: (id: string) => ["assignments", "one", id] as const,
  today: (profileId?: string) => ["assignments", "today", profileId, localDate()] as const,
};

export const useAssignments = () =>
  useQuery({
    queryKey: assignmentKeys.all,
    queryFn: async () => (await apiClient.get<AssignmentWithResults[]>("/assignments")).data,
  });

export const useAssignment = (id?: string) =>
  useQuery({
    queryKey: assignmentKeys.detail(id ?? ""),
    queryFn: async () => (await apiClient.get<Assignment>(`/assignments/${id}`)).data,
    enabled: !!id,
  });

export const useTodayAssignments = (profileId?: string) =>
  useQuery({
    queryKey: assignmentKeys.today(profileId),
    queryFn: async () => (await apiClient.get<AssignmentTodo[]>("/assignments/today", { params: { profileId, date: localDate() } })).data,
    enabled: !!profileId,
  });

export const useSaveAssignment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, input }: { id?: string; input: AssignmentInput }) =>
      (id ? await apiClient.put<Assignment>(`/assignments/${id}`, input) : await apiClient.post<Assignment>("/assignments", input)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: assignmentKeys.all }),
  });
};

export const useDeleteAssignment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => apiClient.delete(`/assignments/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: assignmentKeys.all }),
  });
};

export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** "Every day", "Mon, Wed, Fri", "Once · due Fri 5 Dec" … */
export function scheduleLabel(a: Pick<Assignment, "repeatDays" | "dueDate">) {
  const fmt = (d: string) => new Date(`${d}T00:00`).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
  if (!a.repeatDays.length) return a.dueDate ? `Once · due ${fmt(a.dueDate)}` : "Once";
  const days =
    a.repeatDays.length === 7
      ? "Every day"
      : [1, 2, 3, 4, 5].every((d) => a.repeatDays.includes(d)) && a.repeatDays.length === 5
        ? "Weekdays"
        : [...a.repeatDays].sort().map((d) => WEEKDAYS[d]).join(", ");
  return a.dueDate ? `${days} · until ${fmt(a.dueDate)}` : days;
}
