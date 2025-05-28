import citiesData from '../../src/utils/countries/cities.json';
import provincesData from '../../src/utils/countries/states.json';
import countriesData from '../../src/utils/countries/countries.json';

export const getFullLocationFromCityId = (cityId) => {
	const city = citiesData.cities.find(c => c.id === Number(cityId));
	if (!city) return null;

	const province = provincesData.states.find(p => p.id === city.id_state);
	const country = countriesData.countries.find(c => c.id === province?.id_country);

	return {
		city: city.name,
		province: province?.name || '',
		country: country?.name || '',
	};
};