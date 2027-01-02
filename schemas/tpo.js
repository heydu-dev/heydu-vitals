const Joi = require('joi');

const optionalText = (max) => Joi.string().trim().max(max).allow('', null).optional();
const requiredID = Joi.string().trim().min(1).max(100);
const idList = Joi.array().items(requiredID).unique();

const marksCriteria = {
	minSscCgpa: Joi.number().min(0).max(10).allow(null).optional(),
	minInterScore: Joi.number().min(0).max(100).allow(null).optional(),
	minUgOverallPercent: Joi.number().min(0).max(100).allow(null).optional(),
	maxBacklogs: Joi.number().integer().min(0).max(99).allow(null).optional(),
};

const lastEvaluatedKey = Joi.alternatives()
	.try(Joi.string(), Joi.object().unknown(true))
	.allow(null, '')
	.optional();

const ListQueryBase = {
	limit: Joi.number().integer().min(1).max(50).default(50),
	lastEvaluatedKey,
};

const CompanySchemaFields = {
	name: Joi.string().trim().min(1).max(200),
	website: optionalText(500),
	address: optionalText(500),
	phone: optionalText(50),
	email: Joi.string().trim().email().max(200).allow('', null).optional(),
	contactPerson: optionalText(200),
};

const CompanyCreateSchema = Joi.object({
	...CompanySchemaFields,
	name: CompanySchemaFields.name.required(),
});

const CompanyUpdateSchema = Joi.object({
	...CompanySchemaFields,
}).min(1);

const CompanyListQuerySchema = Joi.object({
	...ListQueryBase,
});

const PositionSchemaFields = {
	companyID: requiredID,
	name: Joi.string().trim().min(1).max(200),
	ctc: optionalText(100),
	location: optionalText(200),
	departmentIDs: idList.min(1),
	specialisationIDs: idList,
	batchIDs: idList.min(1),
	deadline: optionalText(50),
	...marksCriteria,
};

const PositionCreateSchema = Joi.object({
	...PositionSchemaFields,
	companyID: PositionSchemaFields.companyID.required(),
	name: PositionSchemaFields.name.required(),
	departmentIDs: PositionSchemaFields.departmentIDs.required(),
	specialisationIDs: PositionSchemaFields.specialisationIDs.optional().default([]),
	batchIDs: PositionSchemaFields.batchIDs.required(),
});

const PositionUpdateSchema = Joi.object({
	...PositionSchemaFields,
}).min(1);

const PositionListQuerySchema = Joi.object({
	status: Joi.string().valid('open', 'closed', 'all').insensitive().default('all'),
	batchID: requiredID.optional(),
	...ListQueryBase,
});

const PositionCloseSchema = Joi.object({
	placements: Joi.array()
		.items(
			Joi.object({
				studentID: requiredID.required(),
				ctc: Joi.string().trim().min(1).max(100).required(),
			}),
		)
		.unique('studentID')
		.default([])
		.optional(),
});

const EligibleStudentsQuerySchema = Joi.object({
	...ListQueryBase,
});

const studentFilterFields = {
	search: Joi.string().trim().min(1).max(200).optional(),
	departmentID: requiredID.optional(),
	specialisationID: requiredID.optional(),
	batchID: requiredID.optional(),
	minSscCgpa: marksCriteria.minSscCgpa,
	minInterScore: marksCriteria.minInterScore,
	minUgOverallPercent: marksCriteria.minUgOverallPercent,
	maxBacklogs: marksCriteria.maxBacklogs,
};

const StudentsListQuerySchema = Joi.object({
	...studentFilterFields,
	...ListQueryBase,
});

const StudentExportQuerySchema = Joi.object({
	...studentFilterFields,
});

const DashboardQuerySchema = Joi.object({
	batchID: requiredID.optional(),
});

module.exports = {
	CompanyCreateSchema,
	CompanyUpdateSchema,
	CompanyListQuerySchema,
	PositionCreateSchema,
	PositionUpdateSchema,
	PositionListQuerySchema,
	PositionCloseSchema,
	EligibleStudentsQuerySchema,
	StudentsListQuerySchema,
	StudentExportQuerySchema,
	DashboardQuerySchema,
};
