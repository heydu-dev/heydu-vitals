const Joi = require('joi');

const nullableString = (max = 200) =>
	Joi.string().trim().max(max).allow('', null).optional();

const nullableNumber = (min, max) =>
	Joi.number().min(min).max(max).allow(null, '').optional();

const yearField = Joi.alternatives()
	.try(Joi.string().trim().allow(''), Joi.number().integer())
	.allow(null)
	.optional();

const sscSchema = Joi.object({
	hallTicketNumber: nullableString(120),
	board: nullableString(120),
	school: nullableString(200),
	year: yearField,
	cgpa: nullableNumber(0, 10),
})
	.unknown(false)
	.optional();

const interSchema = Joi.object({
	qualificationType: Joi.string().valid('Intermediate', 'Diploma').allow('', null).optional(),
	hallTicketNumber: nullableString(120),
	board: nullableString(120),
	college: nullableString(200),
	year: yearField,
	score: nullableNumber(0, 100),
})
	.unknown(false)
	.optional();

const ugSchema = Joi.object({
	degree: nullableString(120),
	branch: nullableString(120),
	university: nullableString(200),
	college: nullableString(200),
	year: yearField,
	cgpa: nullableNumber(0, 10),
	overallPercent: nullableNumber(0, 100),
	backlogs: Joi.number().integer().min(0).max(99).allow(null, '').optional(),
})
	.unknown(false)
	.optional();

const PreDegreeUpsertSchema = Joi.object({
	ssc: sscSchema,
	inter: interSchema,
	ug: ugSchema,
})
	.min(1)
	.unknown(false);

const BulkPreDegreeSchema = Joi.object({
	degreeID: Joi.string().trim().required(),
	records: Joi.array()
		.items(
			Joi.object({
				studentID: Joi.string().trim().required(),
				ssc: sscSchema,
				inter: interSchema,
				ug: ugSchema,
			}).unknown(false),
		)
		.min(1)
		.max(100)
		.required(),
}).unknown(false);

const subjectMarksSchema = Joi.object()
	.pattern(
		Joi.string(),
		Joi.alternatives()
			.try(Joi.number().min(0), Joi.string().trim().allow(''))
			.allow(null),
	)
	.required();

const marksPayloadFields = {
	subjectMarks: subjectMarksSchema,
	cgpa: nullableNumber(0, 10),
	backlogs: Joi.number().integer().min(0).max(99).allow(null, '').optional(),
};

const MarksUpsertSchema = Joi.object(marksPayloadFields).unknown(false);

const BulkMarksSchema = Joi.object({
	degreeID: Joi.string().trim().required(),
	batchID: Joi.string().trim().required(),
	departmentID: Joi.string().trim().required(),
	specialisationID: Joi.string().trim().required(),
	semester: Joi.number().integer().min(1).max(20).required(),
	records: Joi.array()
		.items(
			Joi.object({
				studentID: Joi.string().trim().required(),
				...marksPayloadFields,
			}).unknown(false),
		)
		.min(1)
		.max(100)
		.required(),
}).unknown(false);

const ProgramConfigSchema = Joi.object({
	totalSemesters: Joi.number().integer().min(1).max(20).required(),
	passPercent: Joi.number().min(1).max(100).required(),
	requiredPreDegreeSections: Joi.array()
		.items(Joi.string().valid('ssc', 'inter', 'ug'))
		.unique()
		.min(1)
		.required(),
}).unknown(false);

const limitSchema = Joi.number().integer().min(1).max(50).default(50);
const lastEvaluatedKeySchema = Joi.alternatives()
	.try(Joi.string(), Joi.object().unknown(true), Joi.allow(null))
	.optional();
const searchSchema = Joi.string().trim().allow('').optional();

const PreDegreeListQuerySchema = Joi.object({
	degreeID: Joi.string().trim().required(),
	batchID: Joi.string().trim().allow('').optional(),
	departmentID: Joi.string().trim().allow('').optional(),
	specialisationID: Joi.string().trim().allow('').optional(),
	search: searchSchema,
	limit: limitSchema,
	lastEvaluatedKey: lastEvaluatedKeySchema,
}).unknown(true);

const MarksListQuerySchema = Joi.object({
	degreeID: Joi.string().trim().required(),
	batchID: Joi.string().trim().required(),
	departmentID: Joi.string().trim().required(),
	specialisationID: Joi.string().trim().required(),
	semester: Joi.number().integer().min(1).max(20).required(),
	search: searchSchema,
	limit: limitSchema,
	lastEvaluatedKey: lastEvaluatedKeySchema,
}).unknown(true);

const OverviewQuerySchema = Joi.object({
	degreeID: Joi.string().trim().required(),
	batchID: Joi.string().trim().allow('').optional(),
	departmentID: Joi.string().trim().allow('').optional(),
	specialisationID: Joi.string().trim().allow('').optional(),
	search: searchSchema,
	semester: Joi.number().integer().min(1).max(20).optional(),
}).unknown(true);

const ExportQuerySchema = Joi.object({
	view: Joi.string().valid('pre-degree', 'marks').required(),
	template: Joi.boolean().truthy('true').falsy('false').default(false),
	degreeID: Joi.string().trim().required(),
	batchID: Joi.string().trim().allow('').optional(),
	departmentID: Joi.string().trim().allow('').optional(),
	specialisationID: Joi.string().trim().allow('').optional(),
	semester: Joi.number().integer().min(1).max(20).optional(),
	search: searchSchema,
}).unknown(true);

const ProgramListQuerySchema = Joi.object({
	departmentID: Joi.string().trim().allow('').optional(),
	specialisationID: Joi.string().trim().allow('').optional(),
}).unknown(true);

module.exports = {
	PreDegreeUpsertSchema,
	BulkPreDegreeSchema,
	MarksUpsertSchema,
	BulkMarksSchema,
	ProgramConfigSchema,
	PreDegreeListQuerySchema,
	MarksListQuerySchema,
	OverviewQuerySchema,
	ExportQuerySchema,
	ProgramListQuerySchema,
};
