"use client";

import { useRef } from "react";
import type { FormEvent } from "react";
import Swal from "sweetalert2";

export function useConfirmationSubmit({
  title,
  text,
  confirmButtonText,
}: {
  title: string;
  text: string;
  confirmButtonText: string;
}) {
  const submissionState = useRef<"idle" | "confirming" | "confirmed">("idle");

  return async (event: FormEvent<HTMLFormElement>) => {
    if (submissionState.current === "confirmed") {
      submissionState.current = "idle";
      return;
    }

    event.preventDefault();
    if (submissionState.current === "confirming") return;

    submissionState.current = "confirming";
    const form = event.currentTarget;
    const submitter =
      event.nativeEvent instanceof SubmitEvent
        ? event.nativeEvent.submitter
        : null;
    const result = await Swal.fire({
      title,
      text,
      icon: "question",
      showCancelButton: true,
      confirmButtonText,
      cancelButtonText: "Batal",
      reverseButtons: true,
      focusCancel: true,
    });

    if (!result.isConfirmed) {
      submissionState.current = "idle";
      return;
    }

    submissionState.current = "confirmed";
    if (submitter instanceof HTMLElement) {
      form.requestSubmit(submitter);
    } else {
      form.requestSubmit();
    }
  };
}
