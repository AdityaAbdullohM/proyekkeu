"use client";

import { useEffect, useRef, useState } from "react";

function normalizeAmount(value: string) {
  const cleaned = value.replace(/[^\d,]/g, "");
  const separatorIndex = cleaned.indexOf(",");
  const hasFraction = separatorIndex >= 0;
  const whole = (hasFraction ? cleaned.slice(0, separatorIndex) : cleaned)
    .replace(/^0+(?=\d)/, "");
  const fraction = hasFraction
    ? cleaned.slice(separatorIndex + 1).replace(/,/g, "").slice(0, 2)
    : "";

  return `${whole || (hasFraction ? "0" : "")}${
    hasFraction ? `,${fraction}` : ""
  }`;
}

function formatAmount(value: string) {
  const [whole, fraction] = value.split(",");
  const groupedWhole = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return fraction === undefined ? groupedWhole : `${groupedWhole},${fraction}`;
}

function toCanonicalAmount(value: string) {
  const [whole, fraction] = value.split(",");
  return `${whole || "0"}${
    fraction ? `.${fraction}` : ""
  }`;
}

function initialAmount(value: number | string | undefined) {
  if (value === undefined) return "";
  return normalizeAmount(String(value).replace(".", ","));
}

export function AmountInput({
  name,
  defaultValue,
  onAmountChange,
  className,
  placeholder,
  required,
  min,
  "aria-label": ariaLabel,
}: {
  name: string;
  defaultValue?: number | string;
  onAmountChange?: (canonicalAmount: string) => void;
  className?: string;
  placeholder?: string;
  required?: boolean;
  min?: number;
  "aria-label"?: string;
}) {
  const [amount, setAmount] = useState(() => initialAmount(defaultValue));
  const inputRef = useRef<HTMLInputElement>(null);
  const canonicalAmount = toCanonicalAmount(amount);

  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;

    const belowMinimum =
      amount !== "" && min !== undefined && Number(canonicalAmount) < min;
    const minLabel =
      min === undefined ? "" : formatAmount(initialAmount(min));
    input.setCustomValidity(
      belowMinimum ? `Nominal minimal ${minLabel}.` : "",
    );
  }, [amount, canonicalAmount, min]);

  function handleChange(value: string, cursorPosition: number | null) {
    const digitsBeforeCursor = (value.slice(0, cursorPosition ?? value.length).match(/\d/g) ?? [])
      .length;
    const decimalBeforeCursor = value
      .slice(0, cursorPosition ?? value.length)
      .includes(",");
    const normalized = normalizeAmount(value);
    const formatted = formatAmount(normalized);

    setAmount(normalized);
    onAmountChange?.(toCanonicalAmount(normalized));

    requestAnimationFrame(() => {
      const input = inputRef.current;
      if (!input) return;

      let position = 0;
      let digitsSeen = 0;
      while (position < formatted.length && digitsSeen < digitsBeforeCursor) {
        if (/\d/.test(formatted[position])) digitsSeen += 1;
        position += 1;
      }

      const decimalIndex = formatted.indexOf(",");
      if (decimalBeforeCursor && decimalIndex >= 0 && position <= decimalIndex) {
        position = decimalIndex + 1;
      }
      input.setSelectionRange(position, position);
    });
  }

  return (
    <>
      <input
        aria-label={ariaLabel}
        autoComplete="off"
        className={className}
        inputMode="decimal"
        onChange={(event) =>
          handleChange(event.target.value, event.target.selectionStart)
        }
        placeholder={placeholder}
        ref={inputRef}
        required={required}
        type="text"
        value={formatAmount(amount)}
      />
      <input name={name} type="hidden" value={canonicalAmount} />
    </>
  );
}
