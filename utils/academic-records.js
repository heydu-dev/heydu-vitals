const PRE_DEGREE_SECTION_FIELDS = {
	ssc: ['hallTicketNumber', 'board', 'school', 'year', 'cgpa'],
	inter: ['qualificationType', 'hallTicketNumber', 'board', 'college', 'year', 'score'],
	ug: ['degree', 'branch', 'university', 'college', 'year', 'cgpa', 'overallPercent', 'backlogs'],
};

/** Fields that are stored/exported when supplied but never required for completeness. */
const PRE_DEGREE_OPTIONAL_FIELDS = {
	ssc: ['hallTicketNumber', 'board', 'school'],
	inter: ['hallTicketNumber', 'board', 'college'],
	ug: ['university', 'college'],
};

const ALLOWED_SECTIONS = ['ssc', 'inter', 'ug'];

const PRE_DEGREE_LABELS = {
	ssc: {
		hallTicketNumber: 'SSC Hall ticket no.',
		board: 'SSC Board',
		school: 'SSC School',
		year: 'SSC Year',
		cgpa: 'SSC CGPA /10',
	},
	inter: {
		qualificationType: 'Inter / Diploma Qualification',
		hallTicketNumber: 'Inter / Diploma Hall ticket / PIN',
		board: 'Inter / Diploma Board',
		college: 'Inter / Diploma College / polytechnic',
		year: 'Inter / Diploma Year',
		score: 'Inter / Diploma Score',
	},
	ug: {
		degree: "Bachelor's Degree",
		branch: "Bachelor's Branch",
		university: "Bachelor's University",
		college: "Bachelor's College",
		year: "Bachelor's Year",
		cgpa: "Bachelor's CGPA /10",
		overallPercent: "Bachelor's Overall %",
		backlogs: "Bachelor's Backlogs",
	},
};

function normaliseString(value) {
	if (value === undefined || value === null) return value;
	return String(value).trim();
}

function resolveDegreeLevel(degree) {
	const raw = String(degree?.level || '').trim().toLowerCase();
	if (raw === 'bachelors' || raw === 'masters') return raw;
	const name = String(degree?.name || '').toLowerCase();
	if (/(master|m\.?\s*tech|mba|m\.?\s*sc|mca)/.test(name)) return 'masters';
	if (/(bachelor|b\.?\s*tech|b\.?\s*e\b|b\.?\s*sc|bca)/.test(name)) return 'bachelors';
	return null;
}

function getDefaultProgramConfig(degree) {
	const level = resolveDegreeLevel(degree);
	if (level === 'masters') {
		return {
			level,
			totalSemesters: 4,
			passPercent: 50,
			requiredPreDegreeSections: ['ssc', 'inter', 'ug'],
		};
	}
	return {
		level,
		totalSemesters: 8,
		passPercent: 40,
		requiredPreDegreeSections: ['ssc', 'inter'],
	};
}

function resolveProgramConfig(degree, override) {
	const defaults = getDefaultProgramConfig(degree);
	const hasOverride = Boolean(override);
	return {
		degreeID: degree?.id,
		name: degree?.name || null,
		level: defaults.level,
		totalSemesters: hasOverride && override.totalSemesters != null
			? Number(override.totalSemesters)
			: defaults.totalSemesters,
		passPercent: hasOverride && override.passPercent != null
			? Number(override.passPercent)
			: defaults.passPercent,
		requiredPreDegreeSections: hasOverride && Array.isArray(override.requiredPreDegreeSections)
			? override.requiredPreDegreeSections
			: defaults.requiredPreDegreeSections,
		isCustomized: hasOverride,
	};
}

function parseBatchYearValue(value) {
	const text = String(value ?? '').trim();
	if (!/^\d{4}$/.test(text)) return null;
	return Number(text);
}

function parseBatchYears(startYear, endYear) {
	const start = parseBatchYearValue(startYear);
	const end = parseBatchYearValue(endYear);
	if (start === null || end === null || end <= start) return null;
	return { startYear: start, endYear: end };
}

function isValidBatchYears(startYear, endYear) {
	return parseBatchYears(startYear, endYear) !== null;
}

function computeBatchTotalSemesters(startYear, endYear) {
	const parsed = parseBatchYears(startYear, endYear);
	return parsed ? (parsed.endYear - parsed.startYear) * 2 : null;
}

/**
 * Batch length follows its years when valid; program rules are only a fallback
 * for batches with no valid start/end years (or missing legacy data).
 */
function resolveBatchTotalSemesters(batch, programRules) {
	const derived = computeBatchTotalSemesters(batch?.startYear, batch?.endYear);
	if (derived !== null) return derived;
	if (programRules && programRules.totalSemesters != null) {
		return Number(programRules.totalSemesters);
	}
	if (batch && batch.totalSemesters != null) return Number(batch.totalSemesters);
	return 0;
}

function computeSubjectGlobalSemester(subject) {
	const academicYear = Number(subject?.academicYear ?? subject?.semesterYear);
	const semester = Number(subject?.semester ?? 1);
	if (!Number.isFinite(academicYear) || academicYear < 1) return null;
	if (!Number.isFinite(semester) || semester < 1) return null;
	return (academicYear - 1) * 2 + semester;
}

function normalizeBackgroundPatch(patch) {
	const normalized = {};
	for (const section of ALLOWED_SECTIONS) {
		if (!patch || patch[section] === undefined) continue;
		const source = patch[section] || {};
		const sectionOut = {};
		for (const field of PRE_DEGREE_SECTION_FIELDS[section]) {
			if (!Object.prototype.hasOwnProperty.call(source, field)) continue;
			const value = source[field];
			if (value === null || value === undefined || value === '') {
				sectionOut[field] = null;
				continue;
			}
			if (field === 'year') {
				sectionOut[field] = normaliseString(value);
				continue;
			}
			if (['cgpa', 'score', 'overallPercent', 'backlogs'].includes(field)) {
				const num = typeof value === 'number' ? value : Number(String(value).trim());
				sectionOut[field] = Number.isFinite(num) ? num : value;
				continue;
			}
			sectionOut[field] = normaliseString(value);
		}
		if (Object.keys(sectionOut).length) normalized[section] = sectionOut;
	}
	return normalized;
}

function mergeBackground(existing, patch) {
	const merged = {};
	for (const section of ALLOWED_SECTIONS) {
		const base = existing && existing[section] ? { ...existing[section] } : {};
		const incoming = patch && patch[section] ? patch[section] : {};
		for (const [field, value] of Object.entries(incoming)) {
			if (value === null || value === '') delete base[field];
			else base[field] = value;
		}
		if (Object.keys(base).length) merged[section] = base;
	}
	return merged;
}

function validateBackgroundField(section, field, value, fullBackground) {
	if (value === undefined || value === null || value === '') return null;
	if (field === 'year') {
		const text = String(value).trim();
		const num = Number(text);
		if (!/^\d{4}$/.test(text) || !Number.isFinite(num) || num < 1980 || num > 2035) {
			return 'Year must be a 4-digit year between 1980 and 2035';
		}
		return null;
	}
	if (section === 'inter' && field === 'qualificationType') {
		return value === 'Intermediate' || value === 'Diploma'
			? null
			: 'Qualification must be Intermediate or Diploma';
	}
	if (field === 'cgpa') {
		const num = Number(value);
		return Number.isFinite(num) && num >= 0 && num <= 10 ? null : 'CGPA must be between 0 and 10';
	}
	if (section === 'inter' && field === 'score') {
		const qualificationType = fullBackground?.inter?.qualificationType || 'Intermediate';
		const max = qualificationType === 'Diploma' ? 100 : 10;
		const num = Number(value);
		return Number.isFinite(num) && num >= 0 && num <= max
			? null
			: `Score must be between 0 and ${max}`;
	}
	if (field === 'overallPercent') {
		const num = Number(value);
		return Number.isFinite(num) && num >= 0 && num <= 100
			? null
			: 'Overall percentage must be between 0 and 100';
	}
	if (field === 'backlogs') {
		const num = Number(value);
		return Number.isInteger(num) && num >= 0 && num <= 99
			? null
			: 'Backlogs must be a whole number between 0 and 99';
	}
	if (typeof value !== 'string' || !value.trim()) return `${field} is required`;
	if (value.length > 200) return `${field} is too long`;
	return null;
}

function validateBackground(background) {
	const invalidFields = {};
	for (const section of ALLOWED_SECTIONS) {
		const sectionValues = background?.[section] || {};
		for (const field of PRE_DEGREE_SECTION_FIELDS[section]) {
			if (!Object.prototype.hasOwnProperty.call(sectionValues, field)) continue;
			const error = validateBackgroundField(section, field, sectionValues[field], background);
			if (error) invalidFields[`${section}.${field}`] = error;
		}
	}
	return { invalidFields };
}

function isOptionalPreDegreeField(section, field) {
	return (PRE_DEGREE_OPTIONAL_FIELDS[section] || []).includes(field);
}

function computeBackgroundState(background, requiredSections) {
	const required = Array.isArray(requiredSections) && requiredSections.length
		? requiredSections
		: ['ssc', 'inter'];
	const { invalidFields } = validateBackground(background);
	const missingFields = [];
	for (const section of required) {
		const fields = PRE_DEGREE_SECTION_FIELDS[section] || [];
		for (const field of fields) {
			if (isOptionalPreDegreeField(section, field)) continue;
			const value = background?.[section]?.[field];
			if (value === undefined || value === null || value === '') {
				missingFields.push(`${section}.${field}`);
			}
		}
	}
	return {
		complete: missingFields.length === 0 && Object.keys(invalidFields).length === 0,
		missingFields,
		invalidFields,
	};
}

function countBackgroundFields(requiredSections) {
	const sections = Array.isArray(requiredSections) && requiredSections.length
		? requiredSections
		: ['ssc', 'inter'];
	return sections.reduce(
		(sum, section) =>
			sum +
			(PRE_DEGREE_SECTION_FIELDS[section] || []).filter(
				(field) => !isOptionalPreDegreeField(section, field),
			).length,
		0,
	);
}

function countPatchFields(patch) {
	let count = 0;
	for (const section of ALLOWED_SECTIONS) {
		const values = patch?.[section] || {};
		for (const value of Object.values(values)) {
			if (value !== null && value !== undefined && value !== '') count += 1;
		}
	}
	return count;
}

function normalizeStoredSubjectMarks(record) {
	const map = {};
	const list = Array.isArray(record?.subjectMarks) ? record.subjectMarks : [];
	for (const entry of list) {
		if (!entry || !entry.subjectID) continue;
		if (entry.marks === undefined || entry.marks === null) continue;
		const num = Number(entry.marks);
		if (Number.isFinite(num)) map[entry.subjectID] = num;
	}
	return map;
}

function indexStoredSubjectMarks(raw) {
	if (!raw) return {};
	if (Array.isArray(raw)) {
		const map = {};
		for (const entry of raw) {
			if (!entry) continue;
			const id = entry.subjectID || entry.courseID;
			if (!id) continue;
			if (entry.marks === undefined || entry.marks === null) continue;
			const num = Number(entry.marks);
			if (Number.isFinite(num)) map[id] = num;
		}
		return map;
	}
	if (typeof raw === 'object') {
		const map = {};
		for (const [id, value] of Object.entries(raw)) {
			if (value === undefined || value === null || value === '') continue;
			const num = Number(value);
			if (Number.isFinite(num)) map[id] = num;
		}
		return map;
	}
	return {};
}

function marksToStoredList(subjectMarksMap) {
	return Object.entries(subjectMarksMap || {})
		.filter(([, value]) => value !== null && value !== undefined && value !== '')
		.map(([subjectID, value]) => ({ subjectID, marks: Number(value) }));
}

function validateMarksPayload(payload, subjectRecords, { semester, rejectInactive = true } = {}) {
	const subjects = subjectRecords || [];
	const byId = new Map(subjects.map((subject) => [String(subject.id), subject]));
	const subjectMapInput = indexStoredSubjectMarks(payload?.subjectMarks || {});
	const errors = {};
	const values = {};
	for (const [subjectID, rawValue] of Object.entries(subjectMapInput)) {
		const subject = byId.get(String(subjectID));
		if (!subject) {
			errors[`subjectMarks.${subjectID}`] = 'Unknown subject for this batch and semester';
			continue;
		}
		if (rejectInactive && String(subject.status || 'Active') === 'Inactive') {
			errors[`subjectMarks.${subjectID}`] = 'Subject is inactive';
			continue;
		}
		const maxMarks = Number.isFinite(Number(subject.maxMarks)) ? Number(subject.maxMarks) : 100;
		const num = Number(rawValue);
		if (!Number.isFinite(num) || num < 0 || num > maxMarks) {
			errors[`subjectMarks.${subjectID}`] = `Mark must be between 0 and ${maxMarks}`;
			continue;
		}
		values[subjectID] = num;
	}
	if (payload?.cgpa !== undefined && payload.cgpa !== null && payload.cgpa !== '') {
		const num = Number(payload.cgpa);
		if (!Number.isFinite(num) || num < 0 || num > 10) {
			errors.cgpa = 'CGPA must be between 0 and 10';
		}
	}
	if (payload?.backlogs !== undefined && payload.backlogs !== null && payload.backlogs !== '') {
		const num = Number(payload.backlogs);
		if (!Number.isInteger(num) || num < 0 || num > 99) {
			errors.backlogs = 'Backlogs must be a whole number between 0 and 99';
		}
	}
	return { errors, values };
}

function computeSemesterState(record, subjects, passPercent) {
	const subjectList = Array.isArray(subjects) ? subjects : [];
	const storedMap = indexStoredSubjectMarks(record?.subjectMarks || {});
	const missingFields = [];
	const invalidFields = {};
	const failedSubjects = [];
	let total = 0;
	let maxTotal = 0;
	let subjectCellErrors = 0;

	for (const subject of subjectList) {
		const subjectID = String(subject.id);
		const maxMarks = Number.isFinite(Number(subject.maxMarks)) ? Number(subject.maxMarks) : 100;
		maxTotal += maxMarks;
		const markValue = storedMap[subjectID];
		if (markValue === undefined || markValue === null || markValue === '') {
			missingFields.push(`subjectMarks.${subjectID}`);
			subjectCellErrors += 1;
			continue;
		}
		const mark = Number(markValue);
		if (!Number.isFinite(mark) || mark < 0 || mark > maxMarks) {
			invalidFields[`subjectMarks.${subjectID}`] = `Mark must be between 0 and ${maxMarks}`;
			subjectCellErrors += 1;
			continue;
		}
		total += mark;
		const threshold = (maxMarks * Number(passPercent)) / 100;
		if (mark < threshold) failedSubjects.push(subjectID);
	}

	let cgpaValid = false;
	if (record?.cgpa === undefined || record?.cgpa === null || record?.cgpa === '') {
		missingFields.push('cgpa');
	} else {
		const cgpa = Number(record.cgpa);
		if (!Number.isFinite(cgpa) || cgpa < 0 || cgpa > 10) {
			invalidFields.cgpa = 'CGPA must be between 0 and 10';
		} else {
			cgpaValid = true;
		}
	}

	let override;
	if (record?.backlogs !== undefined && record?.backlogs !== null && record?.backlogs !== '') {
		const backlogs = Number(record.backlogs);
		if (!Number.isInteger(backlogs) || backlogs < 0 || backlogs > 99) {
			invalidFields.backlogs = 'Backlogs must be a whole number between 0 and 99';
		} else {
			override = backlogs;
		}
	}

	const hasSubjects = subjectList.length > 0;
	const totalValid = hasSubjects && subjectCellErrors === 0;
	const totalValue = totalValid ? total : null;
	const percentage = totalValid && maxTotal > 0 ? (total / maxTotal) * 100 : null;
	const computedBacklogs = totalValid ? failedSubjects.length : null;
	const backlogsOverrideMismatch =
		override !== undefined && computedBacklogs !== null && override !== computedBacklogs;
	const effectiveBacklogs = override !== undefined ? override : computedBacklogs;
	const invalidCount = Object.keys(invalidFields).length;
	const complete = totalValid && cgpaValid && !invalidFields.backlogs;

	let result;
	if (invalidCount > 0) result = 'error';
	else if (!complete) result = 'incomplete';
	else if (backlogsOverrideMismatch) result = 'check_backlogs';
	else if ((effectiveBacklogs || 0) > 0) result = 'backlogs';
	else result = 'pass';

	return {
		complete,
		total: totalValue,
		maxTotal,
		percentage,
		failedSubjects,
		computedBacklogs,
		effectiveBacklogs,
		backlogsOverrideMismatch,
		result,
		missingFields,
		invalidFields,
	};
}

function mapStoredMarksRecord(record, allowedSubjectIds) {
	const storedMap = indexStoredSubjectMarks(record?.subjectMarks || {});
	const subjectMarks = {};
	for (const [subjectID, value] of Object.entries(storedMap)) {
		if (!allowedSubjectIds || allowedSubjectIds.has(String(subjectID))) {
			subjectMarks[subjectID] = value;
		}
	}
	return {
		subjectMarks,
		cgpa: record?.cgpa ?? null,
		backlogs: record?.backlogs ?? null,
	};
}

module.exports = {
	PRE_DEGREE_SECTION_FIELDS,
	PRE_DEGREE_OPTIONAL_FIELDS,
	PRE_DEGREE_LABELS,
	ALLOWED_SECTIONS,
	resolveDegreeLevel,
	getDefaultProgramConfig,
	resolveProgramConfig,
	parseBatchYears,
	isValidBatchYears,
	computeBatchTotalSemesters,
	resolveBatchTotalSemesters,
	computeSubjectGlobalSemester,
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
};
