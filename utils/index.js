const { schemaCheck } = require('./schema-checker');
const sendEmail = require('./send-email');
const { USER_STATUS, API_RESPONSES } = require('./constants');
const {
	getApiResponse,
	createSuccessResponse,
	createErrorResponse,
	sendErrorResponse,
	ErrorHandler,
} = require('./api-response-handler');
const { generateJWT, authenticateJWT, STATUS } = require('./jwt-session');
const { getPermissionCatalog, getEffectivePermissions, requirePermission, requireInstitutionScope, ensureSystemRoles, hasActiveRoleManager, isProtectedSystemRole } = require('./rbac');
const awsS3Helper = require('./aws-s3-helper');
const {
	MAX_FOLLOWER_SHARDS,
	MAX_INSTITUTION_SHARDS,
	getShardNumber,
} = require('./shard-utils');
const { normalizeEmailFromExcel } = require('./excel-email');
const {
	resolveDegreeLevel,
	getDefaultProgramConfig,
	resolveProgramConfig,
	normalizeBackgroundPatch,
	mergeBackground,
	validateBackground,
	computeBackgroundState,
	countBackgroundFields,
	countPatchFields,
	normalizeStoredSubjectMarks,
	indexStoredSubjectMarks,
	marksToStoredList,
	validateMarksPayload,
	computeSemesterState,
	mapStoredMarksRecord,
	PRE_DEGREE_SECTION_FIELDS,
	PRE_DEGREE_LABELS,
} = require('./academic-records');
const { enqueueEmail } = require('./email-queue');
const { enqueueAlumniConversion, enqueueAlumniRevert } = require('./alumni-queue');
const { enqueueLlmJob } = require('./llm-queue');
const { callLlm, generateExercise, generatePathComparison, generateAssessmentQuestion, generateRoadmap, generateOverseasRecommendations } = require('./llm');

module.exports = {
	schemaCheck,
	sendEmail,
	enqueueEmail,
	enqueueAlumniConversion,
	enqueueAlumniRevert,
	enqueueLlmJob,
	callLlm,
	generateExercise,
	generatePathComparison,
	generateAssessmentQuestion,
	generateRoadmap,
	generateOverseasRecommendations,
	USER_STATUS,
	API_RESPONSES,
	getApiResponse,
	createSuccessResponse,
	createErrorResponse,
	sendErrorResponse,
	ErrorHandler,
	generateJWT,
	authenticateJWT,
	STATUS,
	getPermissionCatalog,
	getEffectivePermissions,
	requirePermission,
	requireInstitutionScope,
	ensureSystemRoles,
	hasActiveRoleManager,
	isProtectedSystemRole,
	awsS3Helper,
	MAX_FOLLOWER_SHARDS,
	MAX_INSTITUTION_SHARDS,
	getShardNumber,
	normalizeEmailFromExcel,
	resolveDegreeLevel,
	getDefaultProgramConfig,
	resolveProgramConfig,
	normalizeBackgroundPatch,
	mergeBackground,
	validateBackground,
	computeBackgroundState,
	countBackgroundFields,
	countPatchFields,
	normalizeStoredSubjectMarks,
	indexStoredSubjectMarks,
	marksToStoredList,
	validateMarksPayload,
	computeSemesterState,
	mapStoredMarksRecord,
	PRE_DEGREE_SECTION_FIELDS,
	PRE_DEGREE_LABELS,
};
