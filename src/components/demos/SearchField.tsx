"use client";

import { useEffect, useRef, useCallback, useImperativeHandle, forwardRef } from "react";

interface SearchFieldProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

const SearchField = forwardRef<HTMLInputElement, SearchFieldProps>(
  ({ value, onChange, placeholder }, ref) => {
    const inputRef = useRef<HTMLInputElement>(null);

    useImperativeHandle(ref, () => inputRef.current!);

    // "/" focuses the search field
    useEffect(() => {
      const handleKey = (e: KeyboardEvent) => {
        if (e.key === "/" && !e.metaKey && !e.ctrlKey) {
          e.preventDefault();
          inputRef.current?.focus();
        }
      };
      document.addEventListener("keydown", handleKey);
      return () => document.removeEventListener("keydown", handleKey);
    }, []);

    const handleChange = useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        onChange(e.target.value);
      },
      [onChange],
    );

    return (
      <div className="relative w-full sm:w-[320px]">
        <input
          ref={inputRef}
          type="text"
          className="ink-underline w-full h-[44px] font-inter text-[15px] leading-[22px] text-ink placeholder:text-ink-subtle focus:ring-0 focus-visible:ring-0 sm:pr-10"
          placeholder={placeholder ?? "Search clinic, doctor, city or phone"}
          value={value}
          onChange={handleChange}
          autoComplete="off"
        />
      </div>
    );
  },
);

SearchField.displayName = "SearchField";

export { SearchField };
