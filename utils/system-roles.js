const SYSTEM_ROLE_IDS = Object.freeze({
	heyduAdmin: '8a318521-44d5-4bb3-b189-f76d7322dc82',
});

const SYSTEM_ROLE_DEFINITIONS = Object.freeze([
	{
		id: SYSTEM_ROLE_IDS.heyduAdmin,
		key: 'heydu_admin',
		name: 'Heydu Admin',
		description: 'Full access to all Heydu APIs and access control.',
		scope: 'global',
	},
]);

module.exports = {
	SYSTEM_ROLE_IDS,
	SYSTEM_ROLE_DEFINITIONS,
};
