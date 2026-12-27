/**
 * Browser-specific entry point for Sarvam Conv AI SDK
 *
 * This module exports only browser-compatible components.
 * Use this when building for web/browser environments to avoid bundling Node.js dependencies.
 *
 * @example
 * ```typescript
 * import { ConversationAgent, BrowserAudioInterface } from 'sarvam-conv-ai-sdk/browser';
 * ```
 */
export { ConversationAgent, createConversation } from "./conversation";
export { BrowserAudioInterface } from "./interfaces/browser";
export type { Platform, AsyncAudioInterface, AudioData, StateCallback } from "./types";
export { AgentState, InteractionType } from "./types";
export type * from "./types";
export { SDKError, RateLimitError, AuthenticationError, ForbiddenError, NotFoundError, ServerError, } from "./types";
