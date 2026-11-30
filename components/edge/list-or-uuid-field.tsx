"use client";

import { Input, Select } from "@/components/ui/form";
import { cn } from "@/lib/utils";

/**
 * Select from a loaded list when options exist; UUID/text paste fallback when empty.
 */
export function ListOrUuidField({
  value,
  onChange,
  options,
  placeholder,
  fallbackPlaceholder,
  required,
  className,
  id,
  "aria-label": ariaLabel,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { id: string; label: string }[];
  placeholder: string;
  fallbackPlaceholder?: string;
  required?: boolean;
  className?: string;
  id?: string;
  "aria-label"?: string;
}) {
  if (options.length > 0) {
    return (
      <Select
        id={id}
        aria-label={ariaLabel}
        className={cn(className)}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
      >
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </Select>
    );
  }
  return (
    <Input
      id={id}
      aria-label={ariaLabel}
      className={className}
      placeholder={fallbackPlaceholder ?? placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      required={required}
    />
  );
}
