import {
  tokenizeSql,
  VSCODE_DARK_TOKEN_COLORS,
} from "@/features/sql/highlightSql";

interface SqlCodeBlockProps {
  code: string;
  className?: string;
}

/** Read-only VS Code Dark+ highlighted SQL block. */
export function SqlCodeBlock({ code, className = "" }: SqlCodeBlockProps) {
  const tokens = tokenizeSql(code);

  return (
    <pre
      className={`bg-[#1e1e1e] text-[#d4d4d4] font-mono text-[13px] leading-[21px] p-3.5 rounded-lg overflow-x-auto border border-[#333333] ${className}`}
    >
      <code>
        {tokens.map((token, idx) => (
          <span
            key={idx}
            style={{ color: VSCODE_DARK_TOKEN_COLORS[token.type] }}
          >
            {token.text}
          </span>
        ))}
      </code>
    </pre>
  );
}
