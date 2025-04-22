/**
 * @name convertTextToUnicodeHex
 * @description Converts a text string to its Unicode Hexadecimal representation
 * @param {string} text - text string to convert
 * @returns {string} the text string converted to Unicode Hex.
 */

export const convertTextToUnicodeHex = text => {
	return [...text]
		.map(char => char.charCodeAt(0).toString(16).padStart(4, '0'))
		.join('');
};
