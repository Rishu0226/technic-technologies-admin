import { ApiClient } from "./api";

export type AiModuleType = "blog" | "career" | "service" | "solution" | "product";

export interface AiGenerateOptions {
  longForm?: boolean;
  wordCount?: number;
  async?: boolean;
}

export interface AiParsedError {
  code?: string;
  message: string;
  retryable: boolean;
  requestId?: string;
  jobId?: string;
}

interface AxiosLikeError {
  code?: string;
  message?: string;
  response?: {
    status?: number;
    data?: {
      code?: string;
      message?: string;
      error?: string;
      retryable?: boolean;
      requestId?: string;
    };
  };
}

interface JobStatusResponse {
  jobId: string;
  type: AiModuleType;
  status: "pending" | "processing" | "completed" | "failed";
  data?: Record<string, unknown>;
  error?: {
    code?: string;
    message?: string;
    retryable?: boolean;
  };
  requestId?: string;
}

export class AiClientError extends Error {
  readonly code?: string;
  readonly retryable: boolean;
  readonly requestId?: string;
  readonly jobId?: string;

  constructor(parsed: AiParsedError) {
    super(parsed.message);
    this.name = "AiClientError";
    this.code = parsed.code;
    this.retryable = parsed.retryable;
    this.requestId = parsed.requestId;
    this.jobId = parsed.jobId;
  }
}

const CODE_MESSAGES: Record<string, string> = {
  AI_CONFIGURATION_ERROR: "AI generation is not configured on the server. You can still fill the form manually.",
  AI_AUTHENTICATION_ERROR: "AI service authentication failed. Please contact an administrator or fill the form manually.",
  AI_QUOTA_EXCEEDED: "AI usage quota has been reached. Please try again later or fill the form manually.",
  AI_RATE_LIMITED: "AI service is receiving too many requests. Wait a moment and retry.",
  AI_PROVIDER_UNAVAILABLE: "AI service is temporarily busy across providers. Please retry shortly.",
  AI_MODEL_UNAVAILABLE: "The configured AI model is temporarily unavailable. Please retry shortly.",
  AI_REQUEST_TIMEOUT: "AI generation took too long and timed out. Please retry.",
  AI_INVALID_RESPONSE: "AI returned an incomplete response. Please retry or adjust your prompt.",
  AI_GENERATION_FAILED: "AI generation failed. Please try again or enter content manually.",
};

export function parseAiError(err: unknown, fallbackJobId?: string): AiParsedError {
  if (err instanceof AiClientError) {
    return {
      code: err.code,
      message: err.message,
      retryable: err.retryable,
      requestId: err.requestId,
      jobId: err.jobId || fallbackJobId,
    };
  }

  const axiosErr = err as AxiosLikeError;
  const data = axiosErr?.response?.data;
  const status = axiosErr?.response?.status;
  const code = data?.code;

  if (axiosErr?.code === "ECONNABORTED" || status === 504) {
    return {
      code: code || "AI_REQUEST_TIMEOUT",
      message: data?.message || CODE_MESSAGES.AI_REQUEST_TIMEOUT,
      retryable: true,
      requestId: data?.requestId,
      jobId: fallbackJobId,
    };
  }

  const serverMessage = data?.message || data?.error;
  const mappedMessage = (code && CODE_MESSAGES[code]) || serverMessage || "Failed to generate content. Please try again.";

  return {
    code,
    message: mappedMessage,
    retryable: typeof data?.retryable === "boolean" ? data.retryable : status !== 400 && status !== 401 && status !== 403,
    requestId: data?.requestId,
    jobId: fallbackJobId,
  };
}

function sleep(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

export async function pollAiJob<T = Record<string, unknown>>(
  jobId: string,
  onStatus?: (status: JobStatusResponse["status"]) => void
): Promise<T> {
  const maxPolls = 60;
  for (let i = 0; i < maxPolls; i += 1) {
    const res = await ApiClient.get<JobStatusResponse>(`/api/admin/ai/jobs/${jobId}`, {
      timeout: 15000,
    });
    const job = res.data;
    onStatus?.(job.status);

    if (job.status === "completed" && job.data) {
      return job.data as T;
    }

    if (job.status === "failed") {
      throw new AiClientError({
        code: job.error?.code || "AI_GENERATION_FAILED",
        message: job.error?.message || CODE_MESSAGES.AI_GENERATION_FAILED,
        retryable: job.error?.retryable ?? true,
        requestId: job.requestId,
        jobId,
      });
    }

    await sleep(1500);
  }

  throw new AiClientError({
    code: "AI_REQUEST_TIMEOUT",
    message: CODE_MESSAGES.AI_REQUEST_TIMEOUT,
    retryable: true,
    jobId,
  });
}

export async function retryAiJob<T = Record<string, unknown>>(
  jobId: string,
  onStatus?: (status: JobStatusResponse["status"]) => void
): Promise<T> {
  onStatus?.("pending");
  await ApiClient.post(`/api/admin/ai/jobs/${jobId}/retry`, {}, { timeout: 15000 });
  return pollAiJob<T>(jobId, onStatus);
}

export async function generateAiContent<T = Record<string, unknown>>(
  type: AiModuleType,
  prompt: string,
  options?: AiGenerateOptions,
  onStatus?: (status: JobStatusResponse["status"]) => void
): Promise<T> {
  const endpoint = `/api/admin/ai/generate-${type}`;
  const response = await ApiClient.post<{
    data?: T;
    jobId?: string;
    status?: JobStatusResponse["status"];
  }>(
    endpoint,
    {
      prompt,
      ...(options?.longForm ? { longForm: true } : {}),
      ...(options?.wordCount ? { wordCount: options.wordCount } : {}),
      ...(options?.async ? { async: true } : {}),
    },
    { timeout: 95000 }
  );

  if (response.status === 202 && response.data?.jobId) {
    onStatus?.(response.data.status || "pending");
    return pollAiJob<T>(response.data.jobId, onStatus);
  }

  if (!response.data?.data) {
    throw new AiClientError({
      code: "AI_INVALID_RESPONSE",
      message: CODE_MESSAGES.AI_INVALID_RESPONSE,
      retryable: true,
    });
  }

  return response.data.data;
}
