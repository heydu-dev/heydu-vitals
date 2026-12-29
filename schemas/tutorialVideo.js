const Joi = require('joi');

const MAX_TUTORIAL_FILE_BYTES = 100 * 1024 * 1024;

const TutorialVideoUploadUrlSchema = Joi.object({
	fileName: Joi.string()
		.trim()
		.min(1)
		.max(255)
		.pattern(/^[^/\\]+$/, 'file name')
		.required(),
	contentType: Joi.string().valid('video/mp4', 'video/webm').required(),
	fileSizeBytes: Joi.number().integer().min(1).max(MAX_TUTORIAL_FILE_BYTES).required(),
}).unknown(false);

const TutorialVideoCreateSchema = Joi.object({
	title: Joi.string().trim().min(1).max(150).required(),
	description: Joi.string().trim().allow('').max(2000).optional(),
	category: Joi.string().trim().min(1).max(100).required(),
	s3Key: Joi.string().trim().min(1).required(),
}).unknown(false);

const TutorialVideoListQuerySchema = Joi.object({
	category: Joi.string().trim().allow('').optional(),
	search: Joi.string().trim().allow('').optional(),
	limit: Joi.number().integer().min(1).max(50).default(20),
	lastEvaluatedKey: Joi.alternatives()
		.try(Joi.string().allow(''), Joi.object().unknown(true), Joi.allow(null))
		.optional(),
}).unknown(false);

module.exports = {
	MAX_TUTORIAL_FILE_BYTES,
	TutorialVideoUploadUrlSchema,
	TutorialVideoCreateSchema,
	TutorialVideoListQuerySchema,
};
