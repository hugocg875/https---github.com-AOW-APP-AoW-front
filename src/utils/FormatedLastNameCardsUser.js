/**
 * @name formatLastname
 * @description Formats the lastname to display the first 7 characters followed by '...'
 * @param {string} lastname - The lastname to format
 * @returns {string} The formatted lastname with the first 7 characters followed by '...'
 */

// export const formatedLastNameCardsUser = lastname => {
// 	if (!lastname) return '';
// 	if (lastname.length <= 7) return lastname.charAt(0).toUpperCase() + '.';

// 	return lastname.substring(0, 15) + '...';
// };

/**
 * @name formatedLastNameCardsUser
 * @description Devuelve el apellido tal cual, con primera letra en mayúscula
 */
export const formatedLastNameCardsUser = lastname => {
	if (!lastname) return '';
	return lastname.charAt(0).toUpperCase() + lastname.slice(1).toLowerCase();
};
