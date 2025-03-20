export const shortenEmail = (email = '') => {
	if (typeof email !== 'string' || !email.includes('@')) {
		return email || 'Email no válido';
	}

	const parts = email.split('@');
	let localPart = parts[0];
	const domainPart = parts[1];

	if (localPart.length > 7) {
		localPart = localPart.substring(0, 7) + '...';
	}

	return `${localPart}@${domainPart}`;
};
