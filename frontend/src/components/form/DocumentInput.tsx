import { X } from 'lucide-react';
import type { Ref } from 'react';
import { FileUpload } from './FileUpload.tsx';

interface DocumentInputProps {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  maxLength: number;
  error?: string;
  disabled: boolean;
  allowUpload?: boolean;
  ref?: Ref<HTMLTextAreaElement>;
  onChange: (value: string) => void;
}

export function DocumentInput({
  id,
  label,
  placeholder,
  value,
  maxLength,
  error,
  disabled,
  allowUpload,
  ref,
  onChange,
}: DocumentInputProps) {
  const tooLong = value.trim().length > maxLength;
  const counterId = `${id}-counter`;
  const errorId = `${id}-error`;

  return (
    <div className="flex flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-2 flex items-center justify-between gap-2">
        <label htmlFor={id} className="font-semibold">
          {label}
          <span aria-hidden className="text-red-600">
            {' '}
            *
          </span>
        </label>
        <button
          type="button"
          onClick={() => onChange('')}
          disabled={disabled || value === ''}
          aria-label={`Clear ${label}`}
          className="flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-sm text-slate-600 transition hover:bg-slate-100 disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent"
        >
          <X aria-hidden className="size-4" />
          Clear
        </button>
      </div>
      {allowUpload && (
        <FileUpload label={`Upload ${label} file`} disabled={disabled} onText={onChange} />
      )}
      <textarea
        ref={ref}
        id={id}
        dir="auto"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        readOnly={disabled}
        required
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${errorId} ${counterId}` : counterId}
        className="mt-auto h-72 w-full resize-y rounded-lg border border-slate-300 p-3 text-sm leading-6 read-only:bg-slate-50 read-only:text-slate-600 aria-invalid:border-red-500"
      />
      <div className="mt-2 flex items-start justify-between gap-3 text-xs">
        <p id={errorId} className="font-medium text-red-700">
          {error}
        </p>
        <p id={counterId} className={`shrink-0 ${tooLong ? 'text-red-700' : 'text-slate-500'}`}>
          {value.length.toLocaleString('en-US')} / {maxLength.toLocaleString('en-US')}
        </p>
      </div>
    </div>
  );
}
