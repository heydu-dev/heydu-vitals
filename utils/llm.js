/**
 * LLM abstraction layer.
 * Provider-agnostic wrapper around chat-completion APIs (DeepSeek / OpenAI).
 * The provider and API key are configured via env vars so swapping
 * providers does not require changes across the codebase.
 */

const LLM_BASE_URL = process.env.LLM_BASE_URL;
const LLM_API_KEY = process.env.LLM_API_KEY;
const LLM_MODEL = process.env.LLM_MODEL;
const LLM_TIMEOUT_MS = parseInt(process.env.LLM_TIMEOUT_MS || '100000', 10);

/**
 * Optional second provider: ChatGPT (OpenAI). Used by callers that pass
 * `provider: 'openai'` (currently only the career_stream_ai assessment
 * question). Everything else keeps using the default LLM_* config above.
 */
const OPENAI_BASE_URL = process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1';
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const OPENAI_TIMEOUT_MS = parseInt(process.env.OPENAI_TIMEOUT_MS || '100000', 10);

function _stripTrailingSlash(url) {
	return String(url || '').replace(/\/+$/, '');
}

function _getRequestPayload(messages, model, provider) {
	if (provider === 'openai') {
		// Newer OpenAI models reject the DeepSeek-only `thinking` flag and
		// require max_completion_tokens instead of max_tokens.
		return JSON.stringify({
			model,
			messages,
			response_format: { type: 'json_object' },
			max_completion_tokens: 8000,
		});
	}

	return JSON.stringify({
		model: model || LLM_MODEL,
		thinking: { type: 'disabled' },
		// reasoning_effort: "low", // if thinking is enabled
		messages,
		response_format: { type: 'json_object' },
		max_tokens: 8000,
	});
}

async function callLlm({ messages, model, provider } = {}) {
	const isOpenAI = provider === 'openai';
	const apiKey = isOpenAI ? OPENAI_API_KEY : LLM_API_KEY;
	const baseUrl = isOpenAI ? OPENAI_BASE_URL : LLM_BASE_URL;
	const timeoutMs = isOpenAI ? OPENAI_TIMEOUT_MS : LLM_TIMEOUT_MS;

	if (!apiKey) {
		const err = new Error(
			`${isOpenAI ? 'OPENAI_API_KEY' : 'LLM_API_KEY'} is not configured`,
		);
		err.statusCode = 500;
		throw err;
	}

	if (isOpenAI && !model) {
		const err = new Error('model is required for the openai provider');
		err.statusCode = 500;
		throw err;
	}

	const response = await fetch(`${_stripTrailingSlash(baseUrl)}/chat/completions`, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
			Authorization: `Bearer ${apiKey}`,
		},
		body: _getRequestPayload(messages, model, provider),
		signal: AbortSignal.timeout(timeoutMs),
	});

	if (!response.ok) {
		const text = await response.text().catch(() => '');
		const err = new Error(
			`LLM API error: ${response.status} ${text || response.statusText}`,
		);
		err.statusCode =
			response.status >= 400 && response.status < 500 ? 400 : 502;
		err.llmStatus = response.status;
		throw err;
	}

	const data = await response.json();
	const content = data?.choices?.[0]?.message?.content;
	if (!content) {
		const err = new Error('LLM returned an empty response');
		err.statusCode = 502;
		throw err;
	}
	return content;
}

/**
 * Both exercise and path generation now send a single user message — the
 * admin's stored prompt (with course/year/cgpa placeholders already
 * substituted by the caller). No system prompt: the admin's prompt text is
 * responsible for specifying the desired JSON output shape.
 */
async function generateExercise(prompt) {
	if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
		throw new Error('prompt is required');
	}

	const content = await callLlm({
		messages: [{ role: 'user', content: prompt }],
	});

	return JSON.parse(content);
}

async function generatePathComparison(prompt) {
	if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
		throw new Error('prompt is required');
	}

	const content = await callLlm({
		messages: [{ role: 'user', content: prompt }],
	});

	return JSON.parse(content);
}

/**
 * Generates one Section 3 (assessment) question. `prompt` is built entirely
 * client-side (frontend concatenates its own hardcoded base prompt with the
 * student's prior questions/answers) — passed through verbatim, same as
 * exercise/path generation.
 *
 * `options.provider` / `options.model` let the caller route a specific
 * question to a different provider (currently career_stream_ai -> ChatGPT).
 */
async function generateAssessmentQuestion(prompt, { provider, model } = {}) {
	if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
		throw new Error('prompt is required');
	}

	const content = await callLlm({
		messages: [{ role: 'user', content: prompt }],
		provider,
		model,
	});

	return JSON.parse(content);
}

/**
 * Generates a Section 4 roadmap. `prompt` is the admin's stored
 * section-wide prompt with course/year/cgpa/career placeholders already
 * substituted by the caller — same single-user-message, no-system-prompt
 * convention as exercise/path/assessment generation.
 */
async function generateRoadmap(prompt) {
	if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
		throw new Error('prompt is required');
	}

	const content = await callLlm({
		messages: [{ role: 'user', content: prompt }],
	});

	return JSON.parse(content);
}

/**
 * Section 5 (Entry Level) — Focus Areas: generates fundamental topics for
 * one level (easy/medium/advanced). `prompt` is the admin's stored
 * per-level prompt with course/year/cgpa/career placeholders already
 * substituted — same single-user-message, no-system-prompt convention as
 * generateRoadmap.
 */
async function generateFocusAreaTopics(prompt) {
	if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
		throw new Error('prompt is required');
	}

	const content = await callLlm({
		messages: [{ role: 'user', content: prompt }],
	});

	return JSON.parse(content);
}

/**
 * Section 5 (Entry Level) — Self Projects: generates 3 industries for the
 * student's career, each with one project per requested level
 * (easy/medium/advanced). Same convention as generateRoadmap.
 */
async function generateSelfProjects(prompt) {
	if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
		throw new Error('prompt is required');
	}

	const content = await callLlm({
		messages: [{ role: 'user', content: prompt }],
	});

	return JSON.parse(content);
}

/**
 * Section 5 (Entry Level) — Self Projects: generates the step-by-step guide
 * for one already-generated project. `prompt` is the admin's stored guide
 * prompt with course/year/cgpa/career placeholders substituted, plus the
 * target project's industry/level/name/description appended server-side (see
 * getOrGenerateProjectGuideJob). Same convention as generateRoadmap.
 */
async function generateProjectGuide(prompt) {
	if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
		throw new Error('prompt is required');
	}

	const content = await callLlm({
		messages: [{ role: 'user', content: prompt }],
	});

	return JSON.parse(content);
}

/**
 * Section 5 (Entry Level) — Certifications: recommends 5 certificate
 * courses. Same convention as generateRoadmap.
 */
async function generateCertificationRecommendations(prompt) {
	if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
		throw new Error('prompt is required');
	}

	const content = await callLlm({
		messages: [{ role: 'user', content: prompt }],
	});

	return JSON.parse(content);
}

/**
 * Section 6 (Internships): recommends internships tailored to the
 * student's chosen career. Same convention as generateCertificationRecommendations.
 */
async function generateInternships(prompt) {
	if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
		throw new Error('prompt is required');
	}

	const content = await callLlm({
		messages: [{ role: 'user', content: prompt }],
	});

	return JSON.parse(content);
}

/**
 * Overseas section: countries, colleges, admission documents and visa
 * documents all share this one call — the admin prompt dictates the shape
 * and the worker validates it per kind. Same convention as generateInternships.
 */
async function generateOverseasRecommendations(prompt) {
	if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
		throw new Error('prompt is required');
	}

	const content = await callLlm({
		messages: [{ role: 'user', content: prompt }],
	});

	return JSON.parse(content);
}

module.exports = {
	callLlm,
	generateExercise,
	generatePathComparison,
	generateAssessmentQuestion,
	generateRoadmap,
	generateFocusAreaTopics,
	generateSelfProjects,
	generateProjectGuide,
	generateCertificationRecommendations,
	generateInternships,
	generateOverseasRecommendations,
};
