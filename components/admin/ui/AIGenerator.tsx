import React, { useRef, useState } from "react";
import { Sparkles, Loader2, RotateCcw, AlertCircle } from "lucide-react";
import { toast } from "react-hot-toast";
import {
  AiGenerateOptions,
  AiModuleType,
  AiParsedError,
  parseAiError,
  retryAiJob,
} from "../../../src/lib/ai";

interface AIGeneratorProps {
  onGenerate: (prompt: string, options?: AiGenerateOptions) => Promise<void>;
  onJobRecovered?: (data: Record<string, unknown>) => void;
  disabled?: boolean;
  replaceExisting?: boolean;
  type: AiModuleType;
}

function askToReplace() {
  return new Promise<boolean>((resolve) => {
    toast.custom((item) => (
      <div className="w-80 rounded-xl border border-technic-border bg-white p-4 shadow-tn-md">
        <p className="text-sm font-semibold text-technic-text">Replace the current content?</p>
        <p className="mt-1 text-sm text-technic-secondary">AI will fill the form. Uploaded images stay as they are.</p>
        <div className="mt-3 flex justify-end gap-2">
          <button type="button" className="rounded-lg px-3 py-1.5 text-sm text-technic-secondary" onClick={() => { toast.dismiss(item.id); resolve(false); }}>
            Cancel
          </button>
          <button type="button" className="rounded-lg bg-brand-gradient px-3 py-1.5 text-sm font-semibold text-white" onClick={() => { toast.dismiss(item.id); resolve(true); }}>
            Replace
          </button>
        </div>
      </div>
    ), { duration: Infinity });
  });
}

export default function AIGenerator({
  onGenerate,
  onJobRecovered,
  disabled,
  replaceExisting = false,
  type,
}: AIGeneratorProps) {
  const [prompt, setPrompt] = useState("");
  const [longForm, setLongForm] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [lastError, setLastError] = useState<AiParsedError | null>(null);
  const inFlightRef = useRef(false);

  const runGeneration = async (useExistingJobRetry: boolean) => {
    const trimmed = prompt.trim();
    if (!trimmed) {
      toast.error("Please enter a prompt first.");
      return;
    }

    if (inFlightRef.current || isGenerating || disabled) {
      return;
    }

    if (replaceExisting && !useExistingJobRetry) {
      const confirmed = await askToReplace();
      if (!confirmed) return;
    }

    inFlightRef.current = true;
    setIsGenerating(true);
    setLastError(null);

    try {
      if (useExistingJobRetry && lastError?.jobId && onJobRecovered) {
        const data = await retryAiJob(lastError.jobId);
        onJobRecovered(data);
      } else {
        const options: AiGenerateOptions | undefined =
          type === "blog" && longForm
            ? { longForm: true, wordCount: 1500, async: true }
            : undefined;
        await onGenerate(trimmed, options);
      }
      toast.success("Form updated from your prompt.");
    } catch (err: unknown) {
      const parsed = parseAiError(err, lastError?.jobId);
      setLastError(parsed);
      toast.error(parsed.message);
    } finally {
      inFlightRef.current = false;
      setIsGenerating(false);
    }
  };

  const placeholder = type === "blog"
    ? "e.g., Write an SEO-friendly blog about the future of AI in modern web development..."
    : type === "career"
    ? "e.g., Create a Senior Full Stack Developer position for our Noida office..."
    : type === "solution"
    ? "e.g., Write a Healthcare Solutions page for hospitals and clinics..."
    : type === "product"
    ? "e.g., A delivery app. Play Store https://play.google.com/store/apps/details?id=com.example.app and App Store https://apps.apple.com/app/id123. Or a website at https://example.com"
    : "e.g., Write a Custom Website Development service page for growing businesses...";

  return (
    <div className="bg-white border border-technic-border rounded-2xl p-6 mb-8 shadow-tn-sm">
      <div className="flex items-center mb-4">
        <span className="w-9 h-9 rounded-xl bg-technic-cyan-soft flex items-center justify-center mr-3">
          <Sparkles className="w-5 h-5 text-technic-cyan-deep" />
        </span>
        <h2 className="text-xl font-bold text-technic-text">AI Generator</h2>
        <span className="ml-auto h-2 w-2 rounded-full bg-technic-orange" aria-hidden="true" />
      </div>

      <p className="text-technic-muted text-sm mb-4">
        Describe what you want to create and AI will populate the form for you.
      </p>

      <div className="flex flex-col sm:flex-row gap-3">
        <label className="sr-only" htmlFor="ai-prompt">AI prompt</label>
        <input
          id="ai-prompt"
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder={placeholder}
          disabled={disabled || isGenerating}
          className="tn-input flex-1 disabled:opacity-50"
          onKeyDown={(e) => {
            if (e.key === "Enter" && !disabled && !isGenerating) {
              e.preventDefault();
              void runGeneration(false);
            }
          }}
        />
        <button
          type="button"
          onClick={() => void runGeneration(false)}
          disabled={disabled || isGenerating || !prompt.trim()}
          className="bg-brand-gradient disabled:opacity-50 disabled:cursor-not-allowed text-white px-6 py-3 rounded-lg flex items-center justify-center font-medium transition-opacity hover:opacity-95 whitespace-nowrap shadow-tn-sm"
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-5 h-5 mr-2 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Sparkles className="w-5 h-5 mr-2" />
              Generate with AI
            </>
          )}
        </button>
      </div>

      {type === "blog" && (
        <label className="mt-3 inline-flex items-center gap-2 text-sm text-technic-secondary cursor-pointer select-none">
          <input
            type="checkbox"
            checked={longForm}
            onChange={(e) => setLongForm(e.target.checked)}
            disabled={disabled || isGenerating}
            className="rounded border-technic-border"
          />
          Long-form article (1000–2000 words, runs in background)
        </label>
      )}

      {isGenerating && (
        <p className="mt-3 text-xs text-technic-muted" role="status" aria-live="polite">
          {longForm
            ? "Generating long-form article in the background. You can keep editing or wait for completion..."
            : "Generating structured content. Please wait..."}
        </p>
      )}

      {lastError && !isGenerating && (
        <div
          role="alert"
          className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-technic-error/20 bg-technic-error-soft p-4 text-sm text-technic-error"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <div>
              <p className="font-medium">{lastError.message}</p>
              {(lastError.code || lastError.requestId) && (
                <p className="mt-0.5 text-xs opacity-80">
                  {lastError.code ? `Code: ${lastError.code}` : ""}
                  {lastError.code && lastError.requestId ? " • " : ""}
                  {lastError.requestId ? `Ref: ${lastError.requestId}` : ""}
                </p>
              )}
            </div>
          </div>
          {lastError.retryable && (
            <button
              type="button"
              onClick={() => void runGeneration(Boolean(lastError.jobId && onJobRecovered))}
              disabled={disabled || isGenerating || !prompt.trim()}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-technic-error/30 bg-white px-3 py-1.5 text-xs font-semibold text-technic-error hover:bg-technic-bg disabled:opacity-50 whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Retry Generation
            </button>
          )}
        </div>
      )}
    </div>
  );
}
