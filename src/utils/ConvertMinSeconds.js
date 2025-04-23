export const convertMinSeconds = seconds => {
	const minutes = Math.floor(seconds / 60);
	const sec = seconds % 60;
	return `${minutes}:${sec < 10 ? `0${sec}` : sec}`;
};
