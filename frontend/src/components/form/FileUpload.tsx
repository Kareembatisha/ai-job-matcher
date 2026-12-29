import { LoaderCircle, Upload } from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import { ACCEPTED_FILES, DocumentError, readDocument } from '../../utils/readDocument.ts';

interface FileUploadProps {
  label: string;
  disabled: boolean;
  onText: (text: string) => void;
}

export function FileUpload({ label, disabled, onText }: FileUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [reading, setReading] = useState(false);
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);

  async function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const file = input.files?.[0];
    // Reset so that picking the same file again still fires a change.
    input.value = '';
    if (!file) return;

    setReading(true);
    setMessage(null);
    try {
      onText(await readDocument(file));
      setMessage({ text: `Loaded ${file.name}. Check the text before analyzing.`, isError: false });
    } catch (error) {
      setMessage({
        text: error instanceof DocumentError ? error.message : 'Could not read this file.',
        isError: true,
      });
    } finally {
      setReading(false);
    }
  }

  return (
    <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1">
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_FILES}
        aria-label={label}
        onChange={handleChange}
        className="hidden"
      />
      <button
        type="button"
        disabled={disabled || reading}
        onClick={() => inputRef.current?.click()}
        className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium transition hover:bg-slate-100 disabled:cursor-default disabled:opacity-50"
      >
        {reading ? (
          <LoaderCircle aria-hidden className="size-4 animate-spin" />
        ) : (
          <Upload aria-hidden className="size-4" />
        )}
        {reading ? 'Reading file…' : 'Upload PDF or Word'}
      </button>
      <p
        role="status"
        className={`text-xs ${message?.isError ? 'font-medium text-red-700' : 'text-slate-600'}`}
      >
        {message?.text}
      </p>
    </div>
  );
}
