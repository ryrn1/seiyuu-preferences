import { useId, useState } from "react";
import { MAX_CUSTOM_LENGTH } from "../utils/answers";

export default function CustomAnswer({
  value,
  disabled,
  onSave,
  compact = false,
}: {
  value: string | number | null | undefined;
  disabled?: boolean;
  onSave: (text: string) => void;
  compact?: boolean;
}) {
  const id = useId();
  const [expanded, setExpanded] = useState(
    !compact || typeof value === "string",
  );
  const [text, setText] = useState(typeof value === "string" ? value : "");
  if (!expanded)
    return (
      <button
        className="text-button custom-toggle"
        onClick={() => setExpanded(true)}
      >
        自由输入评价
      </button>
    );
  return (
    <div
      className={`custom-answer ${typeof value === "string" ? "selected" : ""}`}
    >
      <label htmlFor={id}>自定义评价</label>
      <textarea
        id={id}
        maxLength={MAX_CUSTOM_LENGTH}
        value={text}
        disabled={disabled}
        placeholder="五档都不合适？用自己的话说说。"
        onChange={(e) => setText(e.target.value)}
        rows={compact ? 2 : 3}
      />
      <div>
        <span>
          {text.length}/{MAX_CUSTOM_LENGTH}
        </span>
        <button
          className="button secondary"
          disabled={disabled || !text.trim()}
          onClick={() => onSave(text.trim())}
        >
          {compact ? "保存评价" : "保存并继续"}
        </button>
      </div>
    </div>
  );
}
