import type { ActionState } from "@/lib/action-state";

export function ActionFeedback({ state }: { state: ActionState }) {
  if (!state.error && !state.success) return null;
  return (
    <p
      aria-live="polite"
      className={`mt-3 text-sm ${state.error ? "text-rose-600" : "text-emerald-600"}`}
    >
      {state.error ?? state.success}
    </p>
  );
}
