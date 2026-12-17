import { useRef, type ClipboardEvent, type KeyboardEvent } from 'react';

export const CODE_LENGTH = 8;
// 파트너 코드 charset (0/O/1/I 제외) — 그 외 입력은 무시
const CHARSET = /[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]/;

interface Props {
  value: string;               // 대문자 코드 (최대 8)
  onChange: (v: string) => void;
  onComplete?: (v: string) => void;
  error?: boolean;
  disabled?: boolean;
}

/** 8칸 매장 인증코드 입력 — 자동 이동/붙여넣기/백스페이스 지원 */
export function CodeInput({ value, onChange, onComplete, error, disabled }: Props) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const chars = value.padEnd(CODE_LENGTH).split('').slice(0, CODE_LENGTH);

  function setAt(i: number, raw: string) {
    const ch = raw.toUpperCase();
    if (ch && !CHARSET.test(ch)) return;
    const next = (value.padEnd(CODE_LENGTH).substring(0, i) + (ch || ' ') + value.padEnd(CODE_LENGTH).substring(i + 1)).replace(/\s+$/, '');
    const cleaned = next.replace(/\s/g, '');
    onChange(cleaned);
    if (ch && i < CODE_LENGTH - 1) refs.current[i + 1]?.focus();
    if (cleaned.length === CODE_LENGTH) onComplete?.(cleaned);
  }

  function onKey(i: number, e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace' && !chars[i].trim() && i > 0) {
      refs.current[i - 1]?.focus();
    }
  }

  function onPaste(e: ClipboardEvent<HTMLInputElement>) {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').toUpperCase().split('').filter((c) => CHARSET.test(c)).join('').slice(0, CODE_LENGTH);
    onChange(pasted);
    const focusIdx = Math.min(pasted.length, CODE_LENGTH - 1);
    refs.current[focusIdx]?.focus();
    if (pasted.length === CODE_LENGTH) onComplete?.(pasted);
  }

  return (
    <div className="code-row grid grid-cols-8 gap-1.5">
      {Array.from({ length: CODE_LENGTH }).map((_, i) => (
        <input
          key={i}
          aria-label={`인증 코드 ${i + 1}번째 자리`}
          aria-invalid={error}
          ref={(el) => (refs.current[i] = el)}
          value={chars[i].trim()}
          onChange={(e) => setAt(i, e.target.value.slice(-1))}
          onKeyDown={(e) => onKey(i, e)}
          onPaste={onPaste}
          disabled={disabled}
          inputMode="text"
          autoCapitalize="characters"
          maxLength={1}
          className="h-12 text-center font-bold outline-none disabled:opacity-60"
        />
      ))}
    </div>
  );
}
