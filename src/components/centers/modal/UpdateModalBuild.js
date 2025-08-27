import {
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalCloseButton,
  Button,
  FormControl,
  FormLabel,
  Select,
  Input,
  VStack,
  Box,
  Text,
  useToast
} from '@chakra-ui/react';
import { useEffect, useState } from 'react';
import axios from 'axios';
import { useTranslation } from 'react-i18next';

export const UpdateModalBuild = ({ isOpen, onClose, buildToEdit,reloadBuilds  }) => {
  const toast = useToast();
  const { t } = useTranslation();

  const [tipo, setTipo] = useState('zone');
  const [nombre, setNombre] = useState('');
  const [rel, setRel] = useState({ zona_rel: '', planta_rel: '', habitacion_rel: '' });
  const [buildData, setBuildData] = useState({ zonas: [], plantas: [], habitaciones: [] });

  const nombreCentro = buildToEdit?.nombre_centro;

  useEffect(() => {
    if (!buildToEdit) return;
    const tipoDetectado = buildToEdit.zona ? 'zone' : buildToEdit.planta ? 'floor' : buildToEdit.habitacion ? 'room' : 'bed';
    const mapEs = { zone: 'zona', floor: 'planta', room: 'habitacion', bed: 'cama' };

    setTipo(tipoDetectado);
    setNombre(
      buildToEdit[mapEs[tipoDetectado]] ||
      `${t(tipoDetectado.charAt(0).toUpperCase() + tipoDetectado.slice(1))} `
    );
    setNombre(
      buildToEdit[tipoDetectado] || `${t(tipoDetectado.charAt(0).toUpperCase() + tipoDetectado.slice(1))} `
    );
    setRel({
      zona_rel: buildToEdit.zona_rel || '',
      planta_rel: buildToEdit.planta_rel || '',
      habitacion_rel: buildToEdit.habitacion_rel || ''
    });
  }, [buildToEdit, t]);

  useEffect(() => {
    if (!nombreCentro) return;
    axios
      .get(`/api/builds/grouped/${encodeURIComponent(nombreCentro)}`)
      .then(res => setBuildData(res.data))
      .catch(err => console.error('Error al obtener estructuras:', err));
  }, [nombreCentro]);

  const handleActualizar = () => {
    const payload = {
      tipo_instalacion: tipo,
      nombre,
      ...rel
    };

    axios
      .put(`/api/builds/update/${buildToEdit.id}`, payload)
      .then(() => {
        toast({
          title: t('Instalación actualizada.'),
          status: 'success',
          duration: 3000,
          isClosable: true
        });
          if (typeof reloadBuilds === 'function') reloadBuilds();
        onClose();
      })
      .catch(err => {
        console.error(err);
        toast({
          title: t('Error al actualizar la instalación.'),
          status: 'error',
          duration: 3000,
          isClosable: true
        });
      });
  };

  const handleEliminar = () => {
  axios
    .delete(`/api/builds/delete/${buildToEdit.id}`)
    .then(() => {
      toast({
        title: t('Instalación eliminada.'),
        status: 'success',
        duration: 3000,
        isClosable: true
      });
      if (typeof reloadBuilds === 'function') reloadBuilds();
      onClose();
    })
    .catch(err => {
      console.error(err);
      toast({
        title: t('Error al eliminar la instalación.'),
        status: 'error',
        duration: 3000,
        isClosable: true
      });
    });
};

const isDisabled = (key) => {
  if (tipo === 'zone') return true;
  if (tipo === 'floor') return key !== 'zona_rel';
  if (tipo === 'room') return key === 'habitacion_rel';
  if (tipo === 'bed') return false;
  return true;
};

  return (
    <Modal isOpen={isOpen} onClose={onClose} isCentered>
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>
          {nombreCentro}
          <Text fontSize="sm" color="gray.500">
            {t('Update build')}
          </Text>
        </ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          <VStack spacing={4} align="stretch">
            <FormControl isRequired>
              <FormLabel>{t('Installation type')}</FormLabel>
              <Select
                value={tipo ?? ""}
                onChange={e => {
                  setTipo(e.target.value);
                  setRel({});
                }}
              >
                <option value="zone">{t('Zone')}</option>
                <option value="floor">{t('Floor')}</option>
                <option value="room">{t('Room')}</option>
                <option value="bed">{t('Bed')}</option>
              </Select>
            </FormControl>

            <FormControl isRequired>
              <FormLabel>{t('Installation name')}</FormLabel>
              <Input value={nombre ?? ""} onChange={e => setNombre(e.target.value)} />
            </FormControl>

            <Box p={4} border="1px solid #ccc" borderRadius={5}>
              <Text fontWeight="bold" mb={2}>
                {t('Relations')}
              </Text>

              <FormControl isDisabled={isDisabled('zona_rel')}>
                <FormLabel>{t('Zones')}</FormLabel>
                <Select
                  placeholder={t('Select a zone')}
                  value={rel.zona_rel || ''}
                  onChange={e => setRel(prev => ({ ...prev, zona_rel: e.target.value }))}
                >
                  {(buildData.zonas || []).map(z => (
                    <option key={z} value={z ?? ""}>
                      {z}
                    </option>
                  ))}
                </Select>
              </FormControl>

              <FormControl isDisabled={isDisabled('planta_rel')}>
                <FormLabel>{t('Floors')}</FormLabel>
                <Select
                  placeholder={t('Select a floor')}
                  value={rel.planta_rel || ''}
                  onChange={e => setRel(prev => ({ ...prev, planta_rel: e.target.value }))}
                >
                  {(buildData.plantas || []).map(p => (
                    <option key={p} value={p ?? ""}>
                      {p}
                    </option>
                  ))}
                </Select>
              </FormControl>

              <FormControl isDisabled={isDisabled('habitacion_rel')}>
                <FormLabel>{t('Rooms')}</FormLabel>
                <Select
                  placeholder={t('Select a room')}
                  value={rel.habitacion_rel || ''}
                  onChange={e => setRel(prev => ({ ...prev, habitacion_rel: e.target.value }))}
                >
                  {(buildData.habitaciones || []).map(h => (
                    <option key={h} value={h ?? ""}>
                      {h}
                    </option>
                  ))}
                </Select>
              </FormControl>
            </Box>
          </VStack>
        </ModalBody>

        <Box textAlign="center" py={4}>
  <Button
    onClick={handleEliminar}
    bg="pink.600"
    _hover={{ bg: "pink.700" }}
    color="white"
    fontWeight="bold"
    width="45%"
  >
    {t('Eliminar')}
  </Button>

  <Button
    onClick={handleActualizar}
    colorScheme="teal"
    fontWeight="bold"
    width="45%"
    ml={2}
  >
    {t('Update')}
  </Button>
</Box>

      </ModalContent>
    </Modal>
  );
};
