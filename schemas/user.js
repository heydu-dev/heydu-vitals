const Joi = require('joi');

const uuidSchema = Joi.string().guid({ version: ['uuidv5', 'uuidv7'] });
const roleUUIDSchema = Joi.string().guid();

const RegisterDeviceTokenSchema = Joi.object({
	deviceToken: Joi.string().required(),
	deviceType: Joi.string().required(),
	userID: Joi.string().required(),
	applicationID: Joi.string().required(),
});

const InstitutionSchema = Joi.object({
	name: Joi.string().required(),
	description: Joi.string().required(),
	alias: Joi.string()
		.pattern(/^[a-zA-Z0-9-_]+$/)
		.optional(),
	countryID: Joi.string().required(),
	stateID: Joi.string().required(),
	email: Joi.string().email().trim().lowercase().required(),
	addressLineOne: Joi.string().optional(),
	addressLineTwo: Joi.string().optional(),
	phone: Joi.string()
		.pattern(/^[0-9]+$/, 'numbers')
		.optional(),
	universityID: Joi.string().optional(),
	profileImageKey: Joi.string().optional(),
	bannerImageKey: Joi.string().optional(),
	profileTypeID: Joi.number().valid(0, 1).required(),
	institutionTypeID: Joi.string().required(),
});

const UpdateInstitutionSchema = Joi.object({
	name: Joi.string(),
	description: Joi.string(),
	phone: Joi.string().pattern(/^[0-9]+$/, 'numbers'),
	addressLineOne: Joi.string(),
	addressLineTwo: Joi.string(),
	profileTypeID: Joi.number().valid(0, 1).required(),
	profileImageKey: Joi.string().optional(),
	bannerImageKey: Joi.string().optional(),
	status: Joi.string(),
});

const StaffSchema = Joi.object({
	name: Joi.string().trim().required(),
	email: Joi.string().email().trim().lowercase().required(),
	phone: Joi.string().trim().optional(),
	position: Joi.string().trim().optional(),
	profileImageKey: Joi.string().optional(),
	bannerImageKey: Joi.string().optional(),
	institutionID: Joi.string().required(),
	departmentID: Joi.string().required(),
});

/** Bulk staff create: shared institution / department; gender per member row. */
const BulkStaffSchema = Joi.object({
	institutionID: Joi.string().required(),
	departmentID: Joi.string().required(),
	members: Joi.array()
		.items(
			Joi.object({
				name: Joi.string().trim().required(),
				email: Joi.string().email().trim().lowercase().required(),
				phone: Joi.string().trim().optional(),
				position: Joi.string().trim().optional(),
			}),
		)
		.min(1)
		.max(500)
		.required(),
});

const EditStaffSchema = Joi.object({
	name: Joi.string().trim(),
	phone: Joi.string().trim().allow(null),
	position: Joi.string().trim().allow(null),
	profileImageKey: Joi.string().optional(),
	bannerImageKey: Joi.string().optional(),
	roleIDs: Joi.array().items(roleUUIDSchema).unique().max(50),
});

/** List-staff query: optional departmentID → server-side filter (GSI_3). No params → all institution staff. */
const ListStaffQuerySchema = Joi.object({
	departmentID: Joi.string().optional(),
}).unknown(true);

const GetStudentsSchema = Joi.object({
	limit: Joi.number().required().min(1).max(50),
	departmentID: Joi.string().optional(),
	specialisationID: Joi.string().optional(),
	batchID: Joi.string().optional(),
	lastEvaluatedKey: Joi.alternatives().try(
		Joi.string(),
		Joi.object().unknown(true),
		Joi.allow(null),
	),
});

const StudentSchema = Joi.object({
	name: Joi.string().required(),
	startYear: Joi.date().iso().required(),
	finalYear: Joi.date().iso().min(Joi.ref('start_year')).required(),
	email: Joi.string().email().trim().lowercase().required(),
	degreeID: Joi.string().required(),
	departmentID: Joi.string().required(),
	specializationID: Joi.string().required(),
	institutionID: Joi.string().required(),
	bannerImageKey: Joi.string().optional(),
	registrationNumber: Joi.string()
		.pattern(/^[a-zA-Z0-9_.-]+$/) // Alphanumeric, underscore, dash, dot
		.required(),
	isAlumni: Joi.boolean().optional(),
});

/** Rules mirror the student Excel upload (s3-sheet-data-processor/utility/excel.js). */
const studentPhone = Joi.string().trim().replace(/[\s()-]/g, '').pattern(/^\+?\d{10,15}$/, 'phone (10-15 digits)');
const studentDigits = Joi.string().trim().replace(/[\s-]/g, '').pattern(/^\d+$/, 'digits');

/**
 * Student profile edit. Email and placement fields (batch / department / specialisation /
 * degree / years) are not editable here. `null` on an optional field removes it.
 */
const EditStudentSchema = Joi.object({
	name: Joi.string().trim(),
	registrationNumber: Joi.string().trim().pattern(/^[A-Za-z0-9][A-Za-z0-9/._-]*$/, 'alphanumeric'),
	alternateEmail: Joi.string().email().trim().lowercase().allow(null),
	phone: studentPhone.allow(null),
	gender: Joi.string()
		.trim()
		.uppercase()
		.pattern(/^(M|F|MALE|FEMALE)$/, 'M or F')
		.custom((value) => value.charAt(0))
		.allow(null),
	parentName: Joi.string().trim().allow(null),
	parentEmail: Joi.string().email().trim().lowercase().allow(null),
	parentPhone: studentPhone.allow(null),
	address: Joi.string().trim().allow(null),
	aadhaarNumber: Joi.string().trim().replace(/[\s-]/g, '').pattern(/^\d{12}$/, '12 digits').allow(null),
	pen: studentDigits.allow(null),
	apaarID: studentDigits.allow(null),
	profileImageKey: Joi.string().allow(null),
	bannerImageKey: Joi.string().allow(null),
}).min(1);

const FollowerSchema = Joi.object({
	followingID: Joi.string().required(), // ID of the user being followed (if applicable)
	followingProfileTypeID: Joi.number().required(), // Profile type of the user being followed (if applicable)
	followerID: Joi.string().required(), // ID of the user following (if applicable)
	followerProfileTypeID: Joi.number().required(), // Profile type of the user following (if applicable)
});

const GetFollowersFollowingsSchema = Joi.object({
	profileUserID: Joi.string().required(), // ID of the user being followed (if applicable)
	followingProfileTypeID: Joi.number().required(), // Profile type of the user being followed (if applicable)
	limit: Joi.number().max(10).required(),
	lastEvaluatedKey: Joi.alternatives().try(
		Joi.object().unknown(true),
		Joi.allow(null),
	),
});

const GetInstitutionsSchema = Joi.object({
	profileTypeID: Joi.number().required(),
	filters: Joi.string().optional(),
});

const AdminSchema = Joi.object({
	email: Joi.string().email().required(),
	name: Joi.string().required(),
	profileImageKey: Joi.string().optional(),
	bannerImageKey: Joi.string().optional(),
	roleIDs: Joi.array().items(roleUUIDSchema).unique().max(50),
});

const AdminRoleAssignmentSchema = Joi.object({
	roleIDs: Joi.array().items(roleUUIDSchema).unique().min(1).max(50).required(),
});

const UserRoleAssignmentSchema = Joi.object({
	profileTypeID: Joi.number().integer().valid(0, 1, 2, 3, 4).required(),
	roleIDs: Joi.array().items(roleUUIDSchema).unique().max(50).required(),
});

const RoleAssigneeSearchSchema = Joi.object({
	email: Joi.string().email().trim().lowercase().required(),
});

const GetProfileKeySignedUrlsSchema = Joi.object({
	key: Joi.string().required(),
	profileEmail: Joi.string().email().required(),
});

const GetStudentsByBatchIDSchema = Joi.object({
	limit: Joi.number().required().min(1).max(10),
	/** Query string may be JSON-encoded DynamoDB key (same pattern as batch list). */
	lastEvaluatedKey: Joi.alternatives().try(
		Joi.string(),
		Joi.object().unknown(true),
		Joi.allow(null),
	),
});

const GetPostUsersSchema = Joi.object({
	userIDs: Joi.array().items(uuidSchema).min(1).required(),
});

const GetNotificationsSchema = Joi.object({
	limit: Joi.number().min(1).max(50).default(20),
	lastEvaluatedKey: Joi.alternatives().try(
		Joi.string(),
		Joi.object().unknown(true),
		Joi.allow(null),
	),
});

/** Convert one or more students to alumni (manual / retry path). Accepts an array of 1+. */
const ConvertStudentsToAlumniSchema = Joi.object({
	studentIDs: Joi.array().items(Joi.string().required()).min(1).max(100).required(),
});

/** Revert one or more alumni to students (manual / retry path). Accepts an array of 1+. */
const RevertStudentsFromAlumniSchema = Joi.object({
	studentIDs: Joi.array().items(Joi.string().required()).min(1).max(100).required(),
});

/** List students in a batch whose alumni conversion failed. */
const GetAlumniConversionFailuresSchema = Joi.object({
	batchID: Joi.string().required(),
	limit: Joi.number().min(1).max(50).default(20),
	lastEvaluatedKey: Joi.alternatives().try(
		Joi.string(),
		Joi.object().unknown(true),
		Joi.allow(null),
	),
});

/** Student adds/updates their own SGPA/CGPA for a semester (self-reported, 0-10). */
const UpsertScoreSchema = Joi.object({
	/** Semester number — safe max; most programs run 8-10 */
	semester: Joi.number().integer().min(1).max(20),
	sgpa: Joi.number().min(0).max(10).precision(2).required(),
	cgpa: Joi.number().min(0).max(10).precision(2).required(),
	semesterLabel: Joi.string().trim().max(50).optional(),
});

module.exports = {
	AdminSchema,
	AdminRoleAssignmentSchema,
	UserRoleAssignmentSchema,
	RoleAssigneeSearchSchema,
	StaffSchema,
	BulkStaffSchema,
	EditStaffSchema,
	ListStaffQuerySchema,
	GetStudentsSchema,
	StudentSchema,
	EditStudentSchema,
	FollowerSchema,
	GetFollowersFollowingsSchema,
	InstitutionSchema,
	UpdateInstitutionSchema,
	GetInstitutionsSchema,
	GetProfileKeySignedUrlsSchema,
	GetStudentsByBatchIDSchema,
	GetPostUsersSchema,
	RegisterDeviceTokenSchema,
	GetNotificationsSchema,
	ConvertStudentsToAlumniSchema,
	RevertStudentsFromAlumniSchema,
	GetAlumniConversionFailuresSchema,
	UpsertScoreSchema,
};
