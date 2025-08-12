import {
  Stack,
  Select,
  FormControl,
  FormLabel,
  RadioGroup,
  Radio,
} from '@chakra-ui/react';
import { MultiSelect } from 'chakra-multiselect';
import { useEffect, useState } from 'react';
import { getAllCenter } from '../../../../services/CenterServices';
import { getPacientsToCenter } from '../../../../services/PatientServices';
import { formatedLastName } from '../../../../utils/FormatedLastName';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';

export const FormAssingCentersAndPacients = ({
  inputLinkCenter,
  setLinkCenter,
  selectRadio,
  setSelectRadio,
  setCreateUser,
}) => {
  const { user } = useSelector(state => state.auth);
  const { selectCenter } = useSelector(state => state.selectedCenter);

  // Estado local correcto (antes había un hook mal destructurado)
  const [selectInputCenter, setSelectInputCenter] = useState('');
  const [centers, setCenters] = useState([]);
  const [options, setOptions] = useState([]);
  const { t } = useTranslation();

  // Cargar centros y preseleccionar si el contexto marca un centro admin
  useEffect(() => {
    const loadCenters = async () => {
      const res = await getAllCenter();
      setCenters(Array.isArray(res) ? res : []);
    };
    loadCenters();

    if (selectCenter?.role === 'admin' && selectCenter?.centerId) {
      setLinkCenter(prev => ({
        ...prev,
        centerId: String(selectCenter.centerId), // normalizado a string
      }));
      setSelectInputCenter(String(selectCenter.centerId));
    }
  }, [selectCenter?.centerId, selectCenter?.role, setLinkCenter]);

  // Carga pacientes del centro y construye opciones (value como string)
  const fetchPacientsForCenter = async (centerId, userId) => {
    const data = await getPacientsToCenter(centerId, userId);
    const arr = Array.isArray(data) ? data : [];
    const opts = arr.map(patient => ({
      label: `${patient.name} ${formatedLastName(patient.lastname)} (${patient.dni})`,
      value: String(patient.patientId), // <- string
    }));
    setOptions(opts);
  };

  const onChangeCenters = async (e) => {
    const { name, value } = e.target; // name === 'centerId'
    // Limpia selección previa siempre que cambie el centro
    setLinkCenter(prev => ({
      ...prev,
      [name]: value,
      role: prev?.role || 'user',
      patients: [],          // limpiamos pacientes
      viewAll: selectRadio === 'all', // coherente con el radio actual
    }));
    setSelectInputCenter(value);

    if (value) {
      await fetchPacientsForCenter(value, inputLinkCenter?.userId);
    } else {
      setOptions([]);
    }
  };

  // MultiSelect -> guardamos array de strings (value)
  const onChangePatients = (vals) => {
    // la lib entrega array de strings (IDs). Aún así, normalizamos
    const safe = Array.isArray(vals)
      ? vals.map(v => (typeof v === 'object' ? v?.value : v)).filter(Boolean).map(String)
      : [];
    setLinkCenter(prev => ({ ...prev, patients: safe }));
  };

  // Radio all/selection
  const onChangeSelect = (val) => {
    if (val === 'all') {
      setLinkCenter(prev => ({ ...prev, viewAll: true, patients: [] }));
    } else {
      setLinkCenter(prev => ({ ...prev, viewAll: false }));
    }
    setSelectRadio(val);
  };

  return (
    <Stack spacing={8} mx="auto" maxW="lg" py={12} px={6}>
      <FormControl id="centerId" isRequired>
        <FormLabel>{t('Center')}:</FormLabel>
        <Select
          name="centerId"
          value={inputLinkCenter?.centerId ?? ''}
          cursor="pointer"
          onChange={onChangeCenters}
          isDisabled={selectCenter?.role === 'admin' && !user?.isAdmin}
          placeholder={t('Select center')}
        >
          {centers?.map(center => (
            <option key={center.centerId} value={String(center.centerId)}>
              {center.name}
            </option>
          ))}
        </Select>
      </FormControl>

      {inputLinkCenter?.centerId && (
        <>
          <RadioGroup onChange={onChangeSelect} value={selectRadio ?? ''}>
            <FormLabel>{t('Assign patients to user')}:</FormLabel>
            <Stack direction="row">
              <Radio value="all">{t('Assign all')}</Radio>
              <Radio value="selection">{t('Select patient')}s</Radio>
            </Stack>
          </RadioGroup>

          {selectRadio === 'selection' && (
            <MultiSelect
              placeholder={t('Select patient/s')}
              options={options}   // [{label, value: string}]
              // value SIEMPRE array de strings
              value={
                Array.isArray(inputLinkCenter?.patients)
                  ? inputLinkCenter.patients.map(String)
                  : []
              }
              onChange={onChangePatients}
              // Otras props útiles si quieres:
              // hasSelectAll={false}
              // isSearchable
            />
          )}
        </>
      )}
    </Stack>
  );
};
