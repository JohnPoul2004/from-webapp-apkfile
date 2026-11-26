export type GeminiErrorCategory =
  | 'All'
  | 'Rate Limit & Quota'
  | 'Server & Capacity'
  | 'Auth & Permissions'
  | 'Safety & Policy'
  | 'Input & Syntax';

export interface GeminiErrorItem {
  id: string;
  code: string;
  httpStatus?: number;
  name: string;
  category: 'Rate Limit & Quota' | 'Server & Capacity' | 'Auth & Permissions' | 'Safety & Policy' | 'Input & Syntax';
  severity: 'Critical' | 'Warning' | 'Policy' | 'Notice';
  badgeColor: string;
  cause: string;
  resolution: string;
  sampleMessage: string;
  affectedFeatures: string[];
}

export const ALL_GEMINI_ERRORS: GeminiErrorItem[] = [
  // --- RATE LIMIT & QUOTA ---
  {
    id: 'gemini-429-quota',
    code: '429 RESOURCE_EXHAUSTED',
    httpStatus: 429,
    name: 'Monthly AI Quota / Token Limit Reached',
    category: 'Rate Limit & Quota',
    severity: 'Warning',
    badgeColor: 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
    cause: 'The monthly allowance of AI text prompts or image generation tokens for the active plan tier has been exhausted.',
    resolution: 'Wait for monthly quota to reset at the end of the monthly billing cycle, reduce request frequency, or upgrade your subscription plan (Bronze, Silver, Gold, Diamond, Platinum) for higher tokens.',
    sampleMessage: '{"error": {"code": 429, "message": "Resource has been exhausted (e.g. check quota).", "status": "RESOURCE_EXHAUSTED"}}',
    affectedFeatures: ['Gemini AI Chat', 'Generate AI Image', 'Short Description AI']
  },
  {
    id: 'gemini-429-tpm-rate-limit',
    code: '429 RATE_LIMIT_EXCEEDED',
    httpStatus: 429,
    name: 'Per-Minute Rate Limit (RPM / TPM)',
    category: 'Rate Limit & Quota',
    severity: 'Warning',
    badgeColor: 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
    cause: 'Too many API calls were fired within a 60-second window, exceeding Requests Per Minute (RPM) or Tokens Per Minute (TPM) limits.',
    resolution: 'Implement exponential backoff or pause requests for 10–15 seconds before retrying automated batch generations.',
    sampleMessage: '{"error": {"code": 429, "message": "Rate limit exceeded for model gemini-3.8-flash: Please retry after 12s.", "status": "RESOURCE_EXHAUSTED"}}',
    affectedFeatures: ['Batch Image Generation', 'Live Chat Streaming']
  },

  // --- SERVER & CAPACITY ---
  {
    id: 'gemini-503-overloaded',
    code: '503 UNAVAILABLE',
    httpStatus: 503,
    name: 'Model Overloaded / High Traffic Demand',
    category: 'Server & Capacity',
    severity: 'Warning',
    badgeColor: 'bg-orange-100 text-orange-800 border-orange-300 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800',
    cause: 'The Google Gemini or neural inference cluster is temporarily experiencing peak load or traffic spikes across cloud regions.',
    resolution: 'Wait 3 to 10 seconds and click "Try Again". The system automatically falls back to lightweight models like gemini-3.1-flash-lite-image.',
    sampleMessage: '{"error": {"code": 503, "message": "The model is overloaded. Please try again later.", "status": "UNAVAILABLE"}}',
    affectedFeatures: ['Generate AI Image', 'Gemini AI Chat', 'Streaming Chat']
  },
  {
    id: 'gemini-500-internal',
    code: '500 INTERNAL',
    httpStatus: 500,
    name: 'Internal Gemini AI Cluster Error',
    category: 'Server & Capacity',
    severity: 'Critical',
    badgeColor: 'bg-orange-100 text-orange-800 border-orange-300 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800',
    cause: 'An internal unhandled error occurred within the upstream neural tensor processing pipeline.',
    resolution: 'Retry the prompt after a short delay. If error persists, rephrase the prompt structure or inspect model parameters.',
    sampleMessage: '{"error": {"code": 500, "message": "An internal error occurred while processing the request.", "status": "INTERNAL"}}',
    affectedFeatures: ['AI Chat', 'Image Synthesis', 'Veo Video Generation']
  },
  {
    id: 'gemini-502-bad-gateway',
    code: '502 BAD_GATEWAY',
    httpStatus: 502,
    name: 'AI Studio Gateway Communication Error',
    category: 'Server & Capacity',
    severity: 'Critical',
    badgeColor: 'bg-orange-100 text-orange-800 border-orange-300 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800',
    cause: 'The API gateway or edge proxy failed to receive a valid response from the upstream Gemini AI model server.',
    resolution: 'Check internet connectivity and verify server proxy configurations before retrying.',
    sampleMessage: '{"error": {"code": 502, "message": "Bad Gateway: Failed to communicate with upstream AI backend.", "status": "UNAVAILABLE"}}',
    affectedFeatures: ['All Gemini API Endpoints']
  },
  {
    id: 'gemini-504-timeout',
    code: '504 DEADLINE_EXCEEDED',
    httpStatus: 504,
    name: 'Request Timeout / Deadline Exceeded',
    category: 'Server & Capacity',
    severity: 'Warning',
    badgeColor: 'bg-orange-100 text-orange-800 border-orange-300 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800',
    cause: 'The API call exceeded the maximum connection deadline before the model finished streaming or rendering image bytes.',
    resolution: 'Increase server request timeout (60–120s) or break multi-part long prompts into concise instructions.',
    sampleMessage: '{"error": {"code": 504, "message": "The request deadline was exceeded before the operation could complete.", "status": "DEADLINE_EXCEEDED"}}',
    affectedFeatures: ['Generate AI Image', 'Multi-turn Long Conversations', 'Veo Video']
  },

  // --- AUTH & PERMISSIONS ---
  {
    id: 'gemini-401-unauthenticated',
    code: '401 UNAUTHENTICATED',
    httpStatus: 401,
    name: 'Invalid or Missing Gemini API Key',
    category: 'Auth & Permissions',
    severity: 'Critical',
    badgeColor: 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
    cause: 'The GEMINI_API_KEY environment variable is missing on the server, expired, or rejected by the Google AI Studio gateway.',
    resolution: 'Ensure GEMINI_API_KEY is configured in your server environment / secrets and restart the server process.',
    sampleMessage: '{"error": {"code": 401, "message": "API key not valid. Please pass a valid API key.", "status": "UNAUTHENTICATED"}}',
    affectedFeatures: ['All Gemini & Imagen Endpoints']
  },
  {
    id: 'gemini-403-enterprise-vertex',
    code: '403 PERMISSION_DENIED',
    httpStatus: 403,
    name: 'Vertex AI Enterprise Only Method Restriction',
    category: 'Auth & Permissions',
    severity: 'Critical',
    badgeColor: 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
    cause: 'Attempting to call Vertex AI Enterprise-only SDK methods (e.g. ai.models.generateImages) using a standard Google AI Studio developer key.',
    resolution: 'Use the official Gemini Interactions API (ai.interactions.create) with supported multimodal models: gemini-3.1-flash-image or gemini-3.1-flash-lite-image.',
    sampleMessage: 'This method is only supported by the Gemini Enterprise Agent Platform (previously known as Vertex AI).',
    affectedFeatures: ['Generate AI Image', 'Image Synthesis API']
  },
  {
    id: 'gemini-403-api-key-blocked',
    code: '403 API_KEY_RESTRICTED',
    httpStatus: 403,
    name: 'API Key Blocked or Project Suspended',
    category: 'Auth & Permissions',
    severity: 'Critical',
    badgeColor: 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
    cause: 'The Google Cloud or AI Studio API key has domain/IP restrictions or the underlying project has billing or policy suspension.',
    resolution: 'Check Google Cloud Console or AI Studio Settings to lift IP/HTTP referrer restrictions or create a new developer API key.',
    sampleMessage: '{"error": {"code": 403, "message": "The caller does not have permission / API key restricted.", "status": "PERMISSION_DENIED"}}',
    affectedFeatures: ['All Gemini Models']
  },
  {
    id: 'gemini-400-failed-precondition',
    code: '400 FAILED_PRECONDITION',
    httpStatus: 400,
    name: 'API Not Enabled or Precondition Failed',
    category: 'Auth & Permissions',
    severity: 'Critical',
    badgeColor: 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
    cause: 'The Gemini API service is not enabled on the associated Google Cloud project or terms of service require user acceptance.',
    resolution: 'Visit Google AI Studio or GCP Console and enable the "Generative Language API" for your project.',
    sampleMessage: '{"error": {"code": 400, "message": "Generative Language API has not been used in project before or it is disabled.", "status": "FAILED_PRECONDITION"}}',
    affectedFeatures: ['Gemini AI Features']
  },

  // --- SAFETY & POLICY ---
  {
    id: 'gemini-safety-blocked',
    code: 'FINISH_REASON_SAFETY',
    httpStatus: 200,
    name: 'Content Safety Guardrail Triggered',
    category: 'Safety & Policy',
    severity: 'Policy',
    badgeColor: 'bg-purple-100 text-purple-800 border-purple-300 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800',
    cause: 'The input prompt or generated candidate crossed Google AI safety guardrails (harassment, hate speech, dangerous content, adult/explicit themes).',
    resolution: 'Rephrase your prompt description using neutral, descriptive artistic language and remove sensitive or disallowed terms.',
    sampleMessage: '{"candidates": [{"finishReason": "SAFETY", "safetyRatings": [{"category": "HARM_CATEGORY_DANGEROUS_CONTENT", "probability": "HIGH"}]}]}',
    affectedFeatures: ['Gemini AI Chat', 'Generate AI Image']
  },
  {
    id: 'gemini-recitation-blocked',
    code: 'FINISH_REASON_RECITATION',
    httpStatus: 200,
    name: 'Copyright Recitation Prevented',
    category: 'Safety & Policy',
    severity: 'Policy',
    badgeColor: 'bg-purple-100 text-purple-800 border-purple-300 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800',
    cause: 'The model halted generation because the response closely mirrors verbatim copyrighted text, books, or published lyrics.',
    resolution: 'Ask Gemini to summarize, analyze, or explain the subject in its own words rather than requesting verbatim excerpts.',
    sampleMessage: '{"candidates": [{"finishReason": "RECITATION", "citationMetadata": {"citations": [...]}}]}',
    affectedFeatures: ['Gemini AI Chat']
  },
  {
    id: 'gemini-blocklist-blocked',
    code: 'FINISH_REASON_BLOCKLIST',
    httpStatus: 200,
    name: 'Forbidden Term / Blocklist Filter',
    category: 'Safety & Policy',
    severity: 'Policy',
    badgeColor: 'bg-purple-100 text-purple-800 border-purple-300 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800',
    cause: 'The generation contained specific forbidden words or blocked trademark/policy terms included in Google\'s global filter blocklist.',
    resolution: 'Remove brand names or forbidden keywords from the prompt input.',
    sampleMessage: '{"candidates": [{"finishReason": "BLOCKLIST", "content": {"parts": []}}]}',
    affectedFeatures: ['AI Image Generator', 'AI Chat']
  },
  {
    id: 'gemini-prohibited-content',
    code: 'FINISH_REASON_PROHIBITED_CONTENT',
    httpStatus: 200,
    name: 'Prohibited Content Policy Violation',
    category: 'Safety & Policy',
    severity: 'Policy',
    badgeColor: 'bg-purple-100 text-purple-800 border-purple-300 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800',
    cause: 'The prompt violated core platform terms regarding illegal, medical advice, or deceptive synthetic media generation.',
    resolution: 'Ensure prompts align with Google AI Terms of Service and guidelines.',
    sampleMessage: '{"candidates": [{"finishReason": "PROHIBITED_CONTENT", "message": "Generation blocked due to policy rules."}]}',
    affectedFeatures: ['Generate AI Image', 'AI Content Creator']
  },
  {
    id: 'gemini-spii-blocked',
    code: 'FINISH_REASON_SPII',
    httpStatus: 200,
    name: 'Sensitive Personal Data Filter (SPII)',
    category: 'Safety & Policy',
    severity: 'Policy',
    badgeColor: 'bg-purple-100 text-purple-800 border-purple-300 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800',
    cause: 'The prompt or generation contained sensitive personally identifiable information (social security, passwords, private IDs).',
    resolution: 'Remove all private personal data from prompt text.',
    sampleMessage: '{"candidates": [{"finishReason": "SPII", "message": "Content blocked due to presence of sensitive personal identifiers."}]}',
    affectedFeatures: ['Gemini AI Chat']
  },

  // --- INPUT & SYNTAX ---
  {
    id: 'gemini-400-invalid-argument',
    code: '400 INVALID_ARGUMENT',
    httpStatus: 400,
    name: 'Invalid Prompt or Generation Config Parameters',
    category: 'Input & Syntax',
    severity: 'Warning',
    badgeColor: 'bg-yellow-100 text-yellow-800 border-yellow-300 dark:bg-yellow-950/60 dark:text-yellow-300 dark:border-yellow-800',
    cause: 'Empty prompt text, unsupported aspect ratio value (must be 1:1, 16:9, 9:16, 4:3, 3:4), or parameter mismatch in generation_config.',
    resolution: 'Verify that the prompt contains at least 3 characters and aspect_ratio adheres to supported options.',
    sampleMessage: '{"error": {"code": 400, "message": "Invalid value for aspect_ratio: \'21:9\'. Supported values: \'1:1\', \'16:9\', \'9:16\', \'4:3\', \'3:4\'.", "status": "INVALID_ARGUMENT"}}',
    affectedFeatures: ['Generate AI Image', 'Short Description Generator']
  },
  {
    id: 'gemini-404-deprecated-model',
    code: '404 NOT_FOUND',
    httpStatus: 404,
    name: 'Deprecated or Unknown Model Identifier',
    category: 'Input & Syntax',
    severity: 'Critical',
    badgeColor: 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
    cause: 'Calling deprecated legacy models (e.g. gemini-1.5-flash, gemini-pro, gemini-nano-banana) that do not exist in the official API list.',
    resolution: 'Update model references to official supported models: gemini-3.8-flash for chat, gemini-3.1-flash-lite-image or gemini-3.1-flash-image for image generation.',
    sampleMessage: '{"error": {"code": 404, "message": "Model \'gemini-nano-banana\' not found. Please verify model name against supported list.", "status": "NOT_FOUND"}}',
    affectedFeatures: ['Gemini Chat', 'Image Generation']
  },
  {
    id: 'gemini-409-conflict',
    code: '409 ALREADY_EXISTS',
    httpStatus: 409,
    name: 'Resource Conflict / Active Operation Session',
    category: 'Input & Syntax',
    severity: 'Warning',
    badgeColor: 'bg-yellow-100 text-yellow-800 border-yellow-300 dark:bg-yellow-950/60 dark:text-yellow-300 dark:border-yellow-800',
    cause: 'Attempting to open duplicate Live WebSocket sessions or submit video generation operations with an existing active operation name.',
    resolution: 'Close previous session connection before instantiating a new Live session or video generation job.',
    sampleMessage: '{"error": {"code": 409, "message": "Operation already exists or active session busy.", "status": "ALREADY_EXISTS"}}',
    affectedFeatures: ['Live API', 'Veo Video Operations']
  },
  {
    id: 'gemini-499-cancelled',
    code: '499 CANCELLED',
    httpStatus: 499,
    name: 'Client Disconnected / Request Cancelled',
    category: 'Input & Syntax',
    severity: 'Notice',
    badgeColor: 'bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800',
    cause: 'The client closed the browser tab or aborted the HTTP fetch connection before the AI model finished streaming response parts.',
    resolution: 'Keep the browser tab active while generating long responses or visual media.',
    sampleMessage: '{"error": {"code": 499, "message": "Request cancelled by client.", "status": "CANCELLED"}}',
    affectedFeatures: ['AI Streaming Chat', 'Image Synthesis']
  },
  {
    id: 'gemini-image-synthesis-empty',
    code: 'IMAGE_SYNTHESIS_ERROR',
    httpStatus: 500,
    name: 'Missing Binary Image Payload in Output',
    category: 'Input & Syntax',
    severity: 'Warning',
    badgeColor: 'bg-yellow-100 text-yellow-800 border-yellow-300 dark:bg-yellow-950/60 dark:text-yellow-300 dark:border-yellow-800',
    cause: 'The model emitted textual thinking steps but failed to produce binary image parts in model_output content.',
    resolution: 'Set response_modalities: ["image", "text"] in the Interactions API call and parse both interaction.output_image and step.content items.',
    sampleMessage: 'Unable to generate image. High demand or rate limit reached. Please try again in a few moments.',
    affectedFeatures: ['Generate AI Image']
  },
  {
    id: 'gemini-max-tokens-cutoff',
    code: 'FINISH_REASON_MAX_TOKENS',
    httpStatus: 200,
    name: 'Output Token Limit Cutoff',
    category: 'Input & Syntax',
    severity: 'Notice',
    badgeColor: 'bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800',
    cause: 'The AI model reached max_output_tokens before completing its full response narrative or code sample.',
    resolution: 'Prompt the model with "continue" or increase max_output_tokens in the generation configuration.',
    sampleMessage: '{"candidates": [{"finishReason": "MAX_TOKENS", "content": {"parts": [...]}}]}',
    affectedFeatures: ['Gemini AI Chat', 'Coding Assistant']
  },
  {
    id: 'gemini-finish-reason-other',
    code: 'FINISH_REASON_OTHER',
    httpStatus: 200,
    name: 'Unclassified Generation Termination',
    category: 'Input & Syntax',
    severity: 'Notice',
    badgeColor: 'bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800',
    cause: 'The generation stopped due to an unclassified candidate completion condition.',
    resolution: 'Re-submit the prompt or adjust temperature parameters.',
    sampleMessage: '{"candidates": [{"finishReason": "OTHER"}]}',
    affectedFeatures: ['AI Chat']
  },
  {
    id: 'gemini-live-disconnect',
    code: 'LIVE_API_DISCONNECT',
    httpStatus: 1006,
    name: 'Real-Time Live WebSocket Disconnect',
    category: 'Input & Syntax',
    severity: 'Warning',
    badgeColor: 'bg-yellow-100 text-yellow-800 border-yellow-300 dark:bg-yellow-950/60 dark:text-yellow-300 dark:border-yellow-800',
    cause: 'The WebSocket connection to gemini-3.8-live closed prematurely due to network jitter or audio sample rate mismatch (must be 16kHz mic input / 24kHz output).',
    resolution: 'Verify input PCM is 16000Hz mono and reconnect WebSocket session automatically.',
    sampleMessage: 'WebSocket connection closed with code 1006 (Abnormal Closure).',
    affectedFeatures: ['Live Voice API']
  },
  {
    id: 'gemini-audio-transcription-failed',
    code: 'AUDIO_TRANSCRIPTION_FAILED',
    httpStatus: 400,
    name: 'Audio Format or Encoding Error',
    category: 'Input & Syntax',
    severity: 'Warning',
    badgeColor: 'bg-yellow-100 text-yellow-800 border-yellow-300 dark:bg-yellow-950/60 dark:text-yellow-300 dark:border-yellow-800',
    cause: 'The base64 encoded audio string provided to gemini-3.5-transcribe is corrupted or uses an unsupported MIME type.',
    resolution: 'Ensure inlineData.mimeType is audio/mp3, audio/wav, or audio/webm and base64 string is valid.',
    sampleMessage: 'Unable to decode audio part payload for transcription model.',
    affectedFeatures: ['Audio Transcribe']
  },
  {
    id: 'gemini-veo-video-timeout',
    code: 'VEOS_PROCESSING_TIMEOUT',
    httpStatus: 504,
    name: 'Veo Video Generation Processing Timeout',
    category: 'Server & Capacity',
    severity: 'Warning',
    badgeColor: 'bg-orange-100 text-orange-800 border-orange-300 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800',
    cause: 'Veo video generation long-running operation exceeded maximum polling duration before video rendering finished.',
    resolution: 'Poll getVideosOperation until done is true or re-start video generation with 720p resolution.',
    sampleMessage: 'Video generation operation pending. Polling timed out after 300 seconds.',
    affectedFeatures: ['Veo Video Generator']
  }
];
