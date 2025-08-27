import {
  Stack,
  Text,
  Box,
  Heading,
  Divider,
  Tag,
  HStack,
  Icon,
  Button,
  useDisclosure,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalCloseButton,
  ModalBody,
  ModalFooter,
  FormControl,
  FormLabel,
  Input,
  Table, Thead, Tr, Th, Tbody, Td,
  Checkbox,
  useToast,
  Badge,
  Spacer,
} from '@chakra-ui/react';
import { useTranslation } from 'react-i18next';
import { useEffect, useMemo, useState, useCallback } from 'react';
import {
  FaCalendarAlt,
  FaUserNurse,
  FaMapMarkerAlt,
  FaStickyNote,
  FaSignInAlt,
  FaSignOutAlt,
  FaPlus,
  FaEdit,
  FaTrash,
  FaFilePdf,
} from 'react-icons/fa';
import axios from 'axios';
import { deleteSchedule } from '../../../../../services/ScheduleServices';
import FormScheduleData from '../../../formCreatePatient/subcomponents/FormScheduleData';
import { convertDateAndTimeNow } from '../../../../../utils/ConvertDateNow';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

/* ============================
   Utils de fecha y formato
============================ */
const pad2 = (n) => String(n).padStart(2, '0');
const ymd = (d) => {
  const x = d instanceof Date ? d : new Date(d);
  return `${x.getFullYear()}-${pad2(x.getMonth() + 1)}-${pad2(x.getDate())}`;
};
const dmyHm = (d) => {
  if (!d) return 'N/A';
  const x = new Date(d);
  return `${pad2(x.getDate())}/${pad2(x.getMonth() + 1)}/${x.getFullYear()} ${pad2(x.getHours())}:${pad2(x.getMinutes())}`;
};
const endOfDayISO = (dateStr) => {
  const d = new Date(dateStr);
  d.setHours(23, 59, 59, 999);
  return d.toISOString();
};
const startOfDayISO = (dateStr) => {
  const d = new Date(dateStr);
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
};
const hoursDiff = (a, b) => Math.max(0, (new Date(b) - new Date(a)) / 3600000);

/* ======================================================
   Modal de Factura (detecta turnos, precios y crea PDF)
====================================================== */
function InvoiceModal({ isOpen, onClose, patient, schedules }) {
  const toast = useToast();
  const today = ymd(new Date());
  const monthAgo = ymd(new Date(Date.now() - 30 * 864e5));

  const [from, setFrom] = useState(monthAgo);
  const [to, setTo] = useState(today);

  // Filtra eventos por rango
  const eventsInRange = useMemo(() => {
    if (!Array.isArray(schedules)) return [];
    const fromISO = startOfDayISO(from);
    const toISO = endOfDayISO(to);
    return schedules
      .filter((s) => {
        const ts = s?.scheduleTimestamp;
        return ts && ts >= fromISO && ts <= toISO;
      })
      .sort((a, b) => new Date(a.scheduleTimestamp) - new Date(b.scheduleTimestamp));
  }, [schedules, from, to]);

  // Emparejar entradas/salidas → sesiones
  const sessions = useMemo(() => {
    const out = [];
    let open = null;

    for (const ev of eventsInRange) {
      if (ev.scheduleType === 'entry') {
        // Si ya había una entrada sin salida, la cerramos en el momento de esta nueva entrada (turno anómalo)
        if (open) {
          out.push({
            id: `${open.scheduleId || 'e'}_${ev.scheduleId || 'n'}`,
            start: open.scheduleTimestamp,
            end: ev.scheduleTimestamp,
            caregiver: open.scheduleCaregiver || ev.scheduleCaregiver || '',
            notes: open.scheduleNotes || '',
            rawOpen: open, rawClose: ev,
          });
        }
        open = ev;
      } else if (ev.scheduleType === 'exit') {
        if (open) {
          out.push({
            id: `${open.scheduleId || 'e'}_${ev.scheduleId || 'x'}`,
            start: open.scheduleTimestamp,
            end: ev.scheduleTimestamp,
            caregiver: open.scheduleCaregiver || ev.scheduleCaregiver || '',
            notes: (open.scheduleNotes || ev.scheduleNotes || ''),
            rawOpen: open, rawClose: ev,
          });
          open = null;
        } else {
          // exit sin entrada previa → lo ignoramos
        }
      }
    }
    // Si queda una entrada abierta, cerramos al final del rango
    if (open) {
      out.push({
        id: `${open.scheduleId || 'e'}_${to}_open`,
        start: open.scheduleTimestamp,
        end: endOfDayISO(to),
        caregiver: open.scheduleCaregiver || '',
        notes: open.scheduleNotes || '',
        rawOpen: open, rawClose: null,
      });
    }
    // Calcula horas
    return out.map((s, idx) => ({
      ...s,
      idx,
      hours: Math.round(hoursDiff(s.start, s.end) * 100) / 100,
    }));
  }, [eventsInRange, to]);

  // Selección, precio por línea y precio general
  const [selected, setSelected] = useState([]);
  const [prices, setPrices] = useState({});
  const [generalPrice, setGeneralPrice] = useState('');

  // Resetea al abrir/cambiar rango o sesiones
  useEffect(() => {
    const ids = sessions.map((s) => s.id);
    setSelected(ids);                 // todo marcado por defecto
    // Mantener los precios ya puestos si coinciden ids; si no, limpiar
    setPrices((prev) => {
      const next = {};
      ids.forEach((id) => { if (prev[id] != null) next[id] = prev[id]; });
      return next;
    });
  }, [sessions.length]);

  const allSelected = selected.length === sessions.length && sessions.length > 0;

  const toggleAll = () => {
    setSelected(allSelected ? [] : sessions.map((s) => s.id));
  };

  const applyGeneral = () => {
    const val = Number(generalPrice);
    if (Number.isNaN(val) || val < 0) {
      toast({ status: 'warning', title: 'Precio general inválido' });
      return;
    }
    const next = { ...prices };
    sessions.forEach((s) => { next[s.id] = val; });
    setPrices(next);
    toast({ status: 'info', title: 'Precio aplicado a todos los turnos' });
  };

  const totals = useMemo(() => {
    let subtotal = 0;
    const lines = sessions.filter((s) => selected.includes(s.id)).map((s) => {
      const p = Number(prices[s.id] ?? 0);
      const amount = Math.round((s.hours * p) * 100) / 100;
      subtotal += amount;
      return { ...s, price: p, amount };
    });
    subtotal = Math.round(subtotal * 100) / 100;
    return { lines, subtotal, total: subtotal };
  }, [sessions, selected, prices]);

  // Generar PDF
  const generate = async () => {
    if (!patient?.dni) {
      toast({ status: 'error', title: 'Paciente no válido' }); return;
    }
    if (totals.lines.length === 0) {
      toast({ status: 'warning', title: 'Selecciona al menos un turno' }); return;
    }

    try {
      const doc = await PDFDocument.create();
      const helv = await doc.embedFont(StandardFonts.Helvetica);
      const helvB = await doc.embedFont(StandardFonts.HelveticaBold);

      const page = doc.addPage([595.28, 841.89]); // A4
      const { width, height } = page.getSize();

      // Cabecera
      page.drawRectangle({ x: 0, y: height - 90, width, height: 90, color: rgb(0.15, 0.55, 0.50) });
      page.drawText('Angels On Watch — Factura de horarios', { x: 32, y: height - 58, size: 18, font: helvB, color: rgb(1,1,1) });

      // Datos factura/paciente
      let y = height - 120;
      page.drawText('Paciente:', { x: 32, y, size: 12, font: helvB });
      page.drawText(`${patient?.name ?? ''} ${patient?.lastname ?? ''} ${patient?.dni ? `(${patient.dni})` : ''}`.trim(), { x: 110, y, size: 12, font: helv });
      y -= 18;
      page.drawText('Rango:', { x: 32, y, size: 12, font: helvB });
      page.drawText(`${from} a ${to}`, { x: 110, y, size: 12, font: helv });

      // Tabla
      y -= 28;
      const headers = ['Fecha', 'Entrada', 'Salida', 'Horas', '€/h', 'Importe'];
      const widths = [110, 90, 90, 50, 50, 80];
      const x0 = 32;
      const drawRow = (cells, bold = false) => {
        let x = x0;
        const font = bold ? helvB : helv;
        const size = 10;
        cells.forEach((c, i) => {
          page.drawText(String(c ?? ''), { x, y, size, font, color: rgb(0,0,0) });
          x += widths[i];
        });
        y -= 14;
      };

      drawRow(headers, true);
      y -= 4;

      for (const ln of totals.lines) {
        if (y < 80) {
          // nueva página
          y = height - 80;
          doc.addPage(page);
        }
        drawRow([
          dmyHm(ln.start).slice(0, 10),                 // fecha dd/mm/yyyy
          dmyHm(ln.start).slice(11),                    // entrada hh:mm
          dmyHm(ln.end).slice(11),                      // salida  hh:mm
          ln.hours.toFixed(2),
          (ln.price ?? 0).toFixed(2),
          `${ln.amount.toFixed(2)} €`,
        ]);
      }

      // Total
      y -= 10;
      page.drawText(`TOTAL: ${totals.total.toFixed(2)} €`, { x: width - 160, y, size: 12, font: helvB });

      const bytes = await doc.save();
      const blob = new Blob([bytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);

      const a = document.createElement('a');
      a.href = url;
      const fname = `Factura_${patient?.lastname ?? ''}_${patient?.name ?? ''}_${from}_a_${to}.pdf`.replace(/\s+/g, '_');
      a.download = fname;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);

      toast({ status: 'success', title: 'Factura generada' });
      onClose?.();
    } catch (e) {
      console.error(e);
      toast({ status: 'error', title: 'No se pudo generar el PDF', description: e.message });
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} isCentered size="4xl">
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>
          <HStack>
            <Text>Generar factura</Text>
            <Spacer />
            <Badge colorScheme={selected.length ? 'green' : 'gray'}>
              {selected.length} seleccionados
            </Badge>
          </HStack>
        </ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          <HStack spacing={4} mb={4}>
            <FormControl>
              <FormLabel>Desde</FormLabel>
              <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            </FormControl>
            <FormControl>
              <FormLabel>Hasta</FormLabel>
              <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
            </FormControl>
            <Spacer />
            <FormControl maxW="220px">
              <FormLabel>Precio general (€/h)</FormLabel>
              <HStack>
                <Input
                  type="number"
                  step="0.01"
                  value={generalPrice}
                  onChange={(e) => setGeneralPrice(e.target.value)}
                  placeholder="p.ej. 15.00"
                />
                <Button onClick={applyGeneral}>Aplicar</Button>
              </HStack>
            </FormControl>
          </HStack>

          <Table size="sm" variant="simple">
            <Thead>
              <Tr>
                <Th w="36px">
                  <Checkbox
                    isChecked={allSelected}
                    isIndeterminate={!allSelected && selected.length > 0}
                    onChange={toggleAll}
                  />
                </Th>
                <Th>Fecha</Th>
                <Th>Entrada</Th>
                <Th>Salida</Th>
                <Th isNumeric>Horas</Th>
                <Th isNumeric>€/h</Th>
                <Th isNumeric>Importe</Th>
                <Th>Cuidador</Th>
              </Tr>
            </Thead>
            <Tbody>
              {sessions.length === 0 && (
                <Tr><Td colSpan={8}><Text fontSize="sm">No hay turnos en el rango indicado.</Text></Td></Tr>
              )}
              {sessions.map((s) => {
                const checked = selected.includes(s.id);
                const price = prices[s.id] ?? '';
                const amount = Number(price || 0) * s.hours;
                return (
                  <Tr key={s.id}>
                    <Td>
                      <Checkbox
                        isChecked={checked}
                        onChange={(e) => {
                          const c = e.target.checked;
                          setSelected((prev) => c ? [...prev, s.id] : prev.filter(id => id !== s.id));
                        }}
                      />
                    </Td>
                    <Td>{dmyHm(s.start).slice(0, 10)}</Td>
                    <Td>{dmyHm(s.start).slice(11)}</Td>
                    <Td>{dmyHm(s.end).slice(11)}</Td>
                    <Td isNumeric>{s.hours.toFixed(2)}</Td>
                    <Td isNumeric>
                      <Input
                        w="100px"
                        type="number"
                        step="0.01"
                        value={price}
                        onChange={(e) => {
                          const val = e.target.value;
                          setPrices((p) => ({ ...p, [s.id]: val === '' ? '' : Number(val) }));
                        }}
                      />
                    </Td>
                    <Td isNumeric>{amount ? amount.toFixed(2) : '0.00'}</Td>
                    <Td>{s.caregiver || '—'}</Td>
                  </Tr>
                );
              })}
            </Tbody>
          </Table>

          <HStack justify="flex-end" mt={4}>
            <Text fontWeight="bold">Total:</Text>
            <Text fontWeight="bold">{totals.total.toFixed(2)} €</Text>
          </HStack>
        </ModalBody>
        <ModalFooter>
          <Button variant="ghost" mr={3} onClick={onClose}>Cancelar</Button>
          <Button leftIcon={<FaFilePdf />} colorScheme="teal" onClick={generate} isDisabled={!selected.length}>
            Generar PDF
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}

/* ======================================================
   Componente principal: lista y botón “Generar factura”
====================================================== */
export const DataSchedulePatientProfile = ({ patient = {}, onSchedulesChange }) => {
  const { t } = useTranslation();
  const toast = useToast();
  const [schedules, setSchedules] = useState([]);
  const [editingSchedule, setEditingSchedule] = useState(null);
  const { isOpen, onOpen, onClose } = useDisclosure();           // modal de crear/editar horario
  const invoiceDisc = useDisclosure();                            // modal de factura

  // helper de key único para cada horario
  const keyOfSchedule = (s, idx) =>
    [s?.scheduleId, s?.scheduleTimestamp, s?.scheduleType, idx].filter(Boolean).join('::');

  // Cargar horarios si cambian
  useEffect(() => {
    let active = true;
    const ctrl = new AbortController();

    (async () => {
      try {
        if (patient?.patientId) {
          const { data } = await axios.get(`/schedules/getAll/${patient.patientId}`, {
            signal: ctrl.signal,
          });
          if (active) setSchedules(data?.data || []);
        } else {
          if (active) setSchedules([]);
        }
      } catch (e) {
        if (active && e.name !== 'CanceledError' && e.name !== 'AbortError') {
          console.error('Schedules load error', e);
          toast({ status: 'error', title: 'Error cargando horarios' });
        }
      }
    })();

    return () => {
      active = false;
      ctrl.abort();
    };
  }, [patient?.patientId, toast]);

  const handleAdd = useCallback(() => {
    setEditingSchedule(null);
    onOpen();
  }, [onOpen]);

  const handleEdit = useCallback((schedule) => {
    setEditingSchedule(schedule);
    onOpen();
  }, [onOpen]);

  const handleSaved = useCallback(async () => {
    if (patient?.patientId) {
      try {
        const { data } = await axios.get(`/schedules/getAll/${patient.patientId}`);
        setSchedules(data?.data || []);
        onSchedulesChange?.(data?.data || []);
      } catch (e) {
        console.error('Schedules reload error', e);
      }
    }
    onClose();
  }, [onClose, onSchedulesChange, patient?.patientId]);

  const handleDelete = useCallback(async (scheduleId) => {
    if (window.confirm('¿Seguro que quieres eliminar este horario?')) {
      await deleteSchedule(scheduleId);
      // Recarga la lista tras borrar
      if (patient?.patientId) {
        const { data } = await axios.get(`/schedules/getAll/${patient.patientId}`);
        setSchedules(data?.data || []);
        onSchedulesChange?.(data?.data || []);
      }
    }
  }, [onSchedulesChange, patient?.patientId]);

  const sortedSchedules = useMemo(
    () =>
      [...schedules].sort(
        (a, b) => new Date(b?.scheduleTimestamp || 0) - new Date(a?.scheduleTimestamp || 0)
      ),
    [schedules]
  );

  return (
    <Stack spacing={2}>
      <Box>
        <HStack justifyContent="space-between" alignItems="center" mb={1}>
          <Heading fontWeight="normal" color="white" size="md">{t('Schedule Records')}</Heading>
          <HStack>
            <Button leftIcon={<FaFilePdf />} colorScheme="purple" size="sm" onClick={invoiceDisc.onOpen}>
              Generar factura PDF
            </Button>
            <Button leftIcon={<FaPlus />} colorScheme="teal" size="sm" onClick={handleAdd}>
              {t('Add')}
            </Button>
          </HStack>
        </HStack>
        <Divider />
      </Box>

      {(!sortedSchedules || sortedSchedules.length === 0) && (
        <Box p={6} textAlign="center">
          <Text fontSize="lg" color="white">
            {t('No schedule data available')}
          </Text>
        </Box>
      )}

      {sortedSchedules.map((schedule, index) => {
        const {
          scheduleId,
          scheduleTimestamp,
          scheduleType,
          scheduleCaregiver,
          scheduleNotes,
          scheduleAddressLine,
          schedulePostalCode,
          scheduleCity,
          scheduleProvince,
          scheduleCountry
        } = schedule || {};

        const addressParts = [];
        if (scheduleAddressLine) addressParts.push(scheduleAddressLine);

        const locationParts = [];
        if (scheduleCity) locationParts.push(scheduleCity);
        if (scheduleProvince) locationParts.push(scheduleProvince);
        if (scheduleCountry) locationParts.push(scheduleCountry);
        if (locationParts.length > 0) addressParts.push(locationParts.join(', '));
        if (schedulePostalCode) addressParts.push(`CP: ${schedulePostalCode}`);

        const fullAddress = addressParts.join(' - ');
        const isEntry = scheduleType === 'entry';
        const typeIcon = isEntry ? FaSignInAlt : FaSignOutAlt;
        const typeColor = isEntry ? 'green' : 'yellow';
        const typeLabel = isEntry ? t('Entry') : t('Exit');

        return (
          <Box
            key={keyOfSchedule(schedule, index)}
            bg="white"
            border="2px solid"
            borderColor="#81e6d9"
            borderRadius="xl"
            p={5}
            boxShadow="base"
            position="relative"
            mb={index === sortedSchedules.length - 1 ? 8 : 0}
          >
            <HStack w="100%" justify="space-between" align="start" mb={3} spacing={3}>
              <Tag
                size="lg"
                bg={`${typeColor}.100`}
                color={`${typeColor}.700`}
                borderRadius="md"
                px={3}
                py={1}
                fontWeight="bold"
                display="flex"
                alignItems="center"
                gap={2}
                boxShadow="sm"
              >
                <Icon as={typeIcon} />
                <Text display={{ base: "none", sm: "inline" }}>
                  {typeLabel}
                </Text>
              </Tag>

              <HStack spacing={2}>
                <Tag
                  as="button"
                  size="lg"
                  colorScheme="red"
                  px={3}
                  py={1}
                  fontWeight="normal"
                  borderRadius="md"
                  boxShadow="sm"
                  onClick={() => handleDelete(scheduleId)}
                  display="flex"
                  alignItems="center"
                  gap={0}
                  _hover={{ opacity: 0.85 }}
                  border="2px solid"
                  borderColor="gray.300"
                >
                  <Icon as={FaTrash} boxSize={4} mr={2} />
                  {t('Delete')}
                </Tag>

                <Tag
                  as="button"
                  size="lg"
                  colorScheme="blue"
                  px={3}
                  py={1}
                  fontWeight="normal"
                  borderRadius="md"
                  boxShadow="sm"
                  onClick={() => handleEdit(schedule)}
                  display="flex"
                  alignItems="center"
                  gap={0}
                  _hover={{ opacity: 0.85 }}
                >
                  <Icon as={FaEdit} boxSize={5} mr={2} />
                  {t('Edit')}
                </Tag>
              </HStack>
            </HStack>

            <HStack spacing={4} mb={2} flexWrap="wrap">
              {scheduleTimestamp && (
                <Tag colorScheme="blue" borderRadius="full" px={3} py={1}>
                  <HStack>
                    <Icon as={FaCalendarAlt} />
                    <Text>
                      {scheduleTimestamp ? convertDateAndTimeNow(scheduleTimestamp) : 'N/A'}
                    </Text>
                  </HStack>
                </Tag>
              )}
              {scheduleCaregiver && (
                <Tag colorScheme="purple" borderRadius="full" px={3} py={1}>
                  <HStack>
                    <Icon as={FaUserNurse} />
                    <Text>{scheduleCaregiver}</Text>
                  </HStack>
                </Tag>
              )}
            </HStack>

            {fullAddress && (
              <HStack align="start" mt={2}>
                <Icon as={FaMapMarkerAlt} color="teal.500" boxSize={5} />
                <Text><strong>{t('Patient address')}:</strong> {fullAddress}</Text>
              </HStack>
            )}

            {scheduleNotes && (
              <HStack align="start" mt={2}>
                <Icon as={FaStickyNote} color="yellow.500" boxSize={5} />
                <Text><strong>{t('Observations')}:</strong> {scheduleNotes}</Text>
              </HStack>
            )}
          </Box>
        );
      })}

      {/* Modal crear/editar horario */}
      <Modal isOpen={isOpen} onClose={onClose} size="lg" isCentered>
        <ModalOverlay />
        <ModalContent mx={{ base: 2, md: 0 }}>
          <ModalHeader>
            {editingSchedule ? t('Edit') : t('Add')}
          </ModalHeader>
          <ModalCloseButton />
          <ModalBody pb={6}>
            <FormScheduleData
              schedule={editingSchedule}
              patientId={patient.patientId}
              onSaved={handleSaved}
              onCancel={onClose}
            />
          </ModalBody>
        </ModalContent>
      </Modal>

      {/* Modal factura */}
      <InvoiceModal
        isOpen={invoiceDisc.isOpen}
        onClose={invoiceDisc.onClose}
        patient={patient}
        schedules={schedules}
      />
    </Stack>
  );
};
