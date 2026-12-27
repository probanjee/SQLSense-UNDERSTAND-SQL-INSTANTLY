"use client";

import { useState, type InputHTMLAttributes } from "react";
import { Eye, EyeOff } from "lucide-react";

type PasswordInputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type"
> & {
  buttonAriaLabel?: {
    show: string;
    hide: string;
  };
};

/**
 * Password field with a native masked input and accessible Eye / EyeOff reveal toggle.
 */
export function PasswordInput({
  className = "",
  style,
  buttonAriaLabel = {
    show: "Show password",
    hide: "Hide password",
  },
  ...props
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <input
        {...props}
        type={visible ? "text" : "password"}
        className={`${className} pr-10`.trim()}
        style={{ paddingRight: "2.5rem", ...style }}
      />
      <button
        type="button"
        onClick={() => setVisible(prev => !prev)}
        aria-label={visible ? buttonAriaLabel.hide : buttonAriaLabel.show}
        aria-pressed={visible}
        title={visible ? buttonAriaLabel.hide : buttonAriaLabel.show}
        className="absolute right-1.5 top-1/2 -translate-y-1/2 h-7 w-7 inline-flex items-center justify-center rounded-md text-[#7b7266] hover:text-[#1d4ed8] hover:bg-[#efe9df]/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8]/30"
      >
        {visible ? (
          <EyeOff className="w-4 h-4" strokeWidth={1.5} />
        ) : (
          <Eye className="w-4 h-4" strokeWidth={1.5} />
        )}
      </button>
    </div>
  );
}
