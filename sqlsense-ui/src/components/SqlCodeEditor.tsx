"use client";

import { useMemo, useRef, useState } from "react";
import {
  tokenizeSql,
  VSCODE_DARK_TOKEN_COLORS,
} from "@/features/sql/highlightSql";

interface SqlCodeEditorProps {
  value: string;
  onChange: (nextValue: string) => void;
  onExplainShortcut?: () => void;
  maxLength?: number;
  placeholder?: string;
}

function getCursorLocation(
  value: string,
  selectionStart: number,
): { line: number; col: number } {
  const before = value.slice(0, Math.max(0, selectionStart));
  const lines = before.split("\n");
  return {
    line: lines.length,
    col: lines[lines.length - 1].length + 1,
  };
}

/**
 * Live VS Code Dark+ themed SQL editor with synchronized syntax highlighting,
 * numbered gutter, active line indicator, and cursor status bar.
 */
export function SqlCodeEditor({
  value,
  onChange,
  onExplainShortcut,
  maxLength = 5000,
  placeholder = "SELECT name, email FROM users WHERE age > 18;",
}: SqlCodeEditorProps) {
  const [cursor, setCursor] = useState<{ line: number; col: number }>({
    line: 1,
    col: 1,
  });
  const [focused, setFocused] = useState(false);
  const [escapeTabTrap, setEscapeTabTrap] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const preRef = useRef<HTMLPreElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const activeLineRef = useRef<HTMLDivElement>(null);

  const tokens = useMemo(() => tokenizeSql(value), [value]);
  const lineCount = useMemo(
    () => Math.max(1, value.split("\n").length),
    [value],
  );

  const syncCursor = (target: HTMLTextAreaElement) => {
    setCursor(getCursorLocation(target.value, target.selectionStart ?? 0));
  };

  const syncScroll = (target: HTMLTextAreaElement) => {
    if (preRef.current) {
      preRef.current.scrollTop = target.scrollTop;
      preRef.current.scrollLeft = target.scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = target.scrollTop;
    }
    if (activeLineRef.current) {
      activeLineRef.current.style.transform = `translateY(${-target.scrollTop}px)`;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      onExplainShortcut?.();
      return;
    }

    if (e.key === "Escape") {
      setEscapeTabTrap(true);
      return;
    }

    if (e.key === "Tab" && !escapeTabTrap) {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const next = `${value.slice(0, start)}  ${value.slice(end)}`;
      if (next.length <= maxLength) {
        onChange(next);
        requestAnimationFrame(() => {
          if (textareaRef.current) {
            textareaRef.current.selectionStart = start + 2;
            textareaRef.current.selectionEnd = start + 2;
            syncCursor(textareaRef.current);
          }
        });
      }
      return;
    }

    if (escapeTabTrap && e.key !== "Tab" && e.key !== "Shift") {
      setEscapeTabTrap(false);
    }
  };

  const lineHeightPx = 24;
  const paddingTopPx = 16;

  return (
    <div
      className={`rounded-xl overflow-hidden bg-[#1e1e1e] border transition-colors duration-150 ${
        focused
          ? "border-[#007acc] ring-2 ring-[#1d4ed8]/25"
          : "border-[#2d2d30]"
      }`}
      style={{ boxShadow: "0 8px 24px rgba(31, 27, 22, 0.08)" }}
    >
      {/* Editor Tab Bar */}
      <div className="flex items-center justify-between bg-[#252526] border-b border-[#333333] h-9 px-3">
        <div className="flex items-center h-full">
          <div className="h-full px-3 flex items-center gap-2 bg-[#1e1e1e] border-t-2 border-t-[#007acc] border-r border-r-[#2d2d30] text-[12px] font-mono text-[#cccccc]">
            <span className="text-[#569cd6] font-medium">SQL</span>
            <span>query.sql</span>
          </div>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] font-mono text-[#969696]">
          <kbd className="px-1.5 py-0.5 rounded bg-[#333333] text-[#cccccc] border border-[#454545]">
            Ctrl
          </kbd>
          <span>+</span>
          <kbd className="px-1.5 py-0.5 rounded bg-[#333333] text-[#cccccc] border border-[#454545]">
            Enter
          </kbd>
          <span className="hidden sm:inline ml-1">to explain</span>
        </div>
      </div>

      {/* Editor Canvas */}
      <div className="relative flex h-[232px] bg-[#1e1e1e]">
        {/* Line Numbers Gutter */}
        <div
          ref={gutterRef}
          aria-hidden="true"
          className="w-12 shrink-0 bg-[#1e1e1e] border-r border-[#2a2a2d] overflow-hidden select-none py-4 text-right pr-3 font-mono text-[13px] leading-[24px] tabular-nums"
        >
          {Array.from({ length: lineCount }, (_, idx) => {
            const lineNum = idx + 1;
            const isActiveLine = focused && cursor.line === lineNum;
            return (
              <div
                key={lineNum}
                className={
                  isActiveLine ? "text-[#c6c6c6]" : "text-[#858585]"
                }
              >
                {lineNum}
              </div>
            );
          })}
        </div>

        {/* Highlighted Overlay + Transparent Input */}
        <div className="relative flex-1 overflow-hidden">
          {focused && (
            <div
              ref={activeLineRef}
              aria-hidden="true"
              className="pointer-events-none absolute left-0 right-0 bg-white/[0.04] border-y border-white/[0.04]"
              style={{
                height: `${lineHeightPx}px`,
                top: `${paddingTopPx + (cursor.line - 1) * lineHeightPx}px`,
              }}
            />
          )}

          <pre
            ref={preRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 m-0 py-4 px-4 font-mono text-[14px] leading-[24px] whitespace-pre overflow-hidden text-[#d4d4d4]"
            style={{ tabSize: 2 }}
          >
            {value.length === 0 ? (
              <span className="text-[#6a6a6a]">{placeholder}</span>
            ) : (
              <>
                {tokens.map((token, idx) => (
                  <span
                    key={idx}
                    style={{ color: VSCODE_DARK_TOKEN_COLORS[token.type] }}
                  >
                    {token.text}
                  </span>
                ))}
                {value.endsWith("\n") ? "\u200b" : ""}
              </>
            )}
          </pre>

          <textarea
            ref={textareaRef}
            value={value}
            onChange={e => {
              setEscapeTabTrap(false);
              onChange(e.target.value);
              syncCursor(e.target);
            }}
            onClick={e => syncCursor(e.currentTarget)}
            onKeyUp={e => syncCursor(e.currentTarget)}
            onKeyDown={handleKeyDown}
            onScroll={e => syncScroll(e.currentTarget)}
            onFocus={e => {
              setFocused(true);
              setEscapeTabTrap(false);
              syncCursor(e.currentTarget);
            }}
            onBlur={() => {
              setFocused(false);
              setEscapeTabTrap(false);
            }}
            maxLength={maxLength}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            wrap="off"
            aria-label="SQL query editor"
            className="relative z-10 w-full h-full m-0 py-4 px-4 bg-transparent text-transparent caret-[#aeafad] font-mono text-[14px] leading-[24px] whitespace-pre overflow-auto resize-none focus:outline-none selection:bg-[#264f78]/70"
            style={{ tabSize: 2 }}
          />
        </div>
      </div>

      {/* Editor Status Bar */}
      <div className="flex items-center justify-between bg-[#252526] border-t border-[#333333] h-7 px-3 font-mono text-[11px] text-[#9d9d9d] tabular-nums">
        <div className="flex items-center gap-3">
          <span>SELECT only</span>
          <span>UTF-8</span>
          <span className="hidden sm:inline text-[#7a7a7a]">
            {escapeTabTrap ? "Tab exits editor" : "Esc then Tab to exit"}
          </span>
        </div>
        <div className="flex items-center gap-4">
          <span>
            Ln {cursor.line}, Col {cursor.col}
          </span>
          <span>
            {value.length} / {maxLength}
          </span>
        </div>
      </div>
    </div>
  );
}
