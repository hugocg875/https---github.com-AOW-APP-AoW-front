import { useEffect, useMemo, useState } from 'react';
import {
  Button,
  Modal, ModalOverlay, ModalContent, ModalHeader, ModalBody, ModalFooter, ModalCloseButton,
  FormControl, FormLabel, Input,
  HStack, VStack, Text, Divider, Table, Thead, Tbody, Tr, Th, Td, Checkbox,
  Spacer, useToast, Badge, IconButton, Tooltip
} from '@chakra-ui/react';
import { RepeatIcon, CalendarIcon } from '@chakra-ui/icons';
import { getReportsRange } from '../../../../../services/PatientServices';
import { API_ROUTE } from '../../../../../data/CONSTANTS';

// Utils
const pad2 = (n) => String(n).padStart(2, '0');
const ymd = (d) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${pad2(x.getMonth() + 1)}-${pad2(x.getDate())}`;
};
const ymdHmEs = (iso) => {
  if (!iso) return 'N/A';
  const d = new Date(iso);
  const dd = pad2(d.getDate());
  const mm = pad2(d.getMonth() + 1);
  const yyyy = d.getFullYear();
  const hh = pad2(d.getHours());
  const mi = pad2(d.getMinutes());
  return `${dd}/${mm}/${yyyy}, ${hh}:${mi}`;
};
const buildFileName = (patient, from, to) => {
  const name = [patient?.lastname, patient?.name, patient?.dni ? `(${patient.dni})` : '']
    .filter(Boolean).join('_').replace(/\s+/g, '_');
  return `Informe_${name}_${from}_a_${to}.pdf`;
};

/**
 * Descarga bytes del PDF por el proxy del backend evitando 304 y validando que sea PDF.
 */
async function fetchPdfBytesThroughApi(dni, s3Url) {
  const qs = new URLSearchParams({ dni, url: s3Url, ts: Date.now().toString() });
  const res = await fetch(`/reports/download?${qs}`, { credentials: 'include' });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`HTTP ${res.status} – ${text || 'download failed'}`);
  }
  const ct = (res.headers.get('content-type') || '').toLowerCase();
  if (!ct.includes('application/pdf')) {
    const text = await res.text().catch(() => '');
    throw new Error(`Respuesta no PDF (${ct}). ${text.slice(0, 200)}`);
  }
  return await res.arrayBuffer();
}

export default function CombinedReportModal({ isOpen, onClose, patient }) {
  const toast = useToast();
  const today = useMemo(() => ymd(new Date()), []);
  const monthAgo = useMemo(() => ymd(new Date(Date.now() - 30 * 864e5)), []);
  const [from, setFrom] = useState(monthAgo);
  const [to, setTo] = useState(today);

  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);

  const [rows, setRows] = useState([]);
  const [selected, setSelected] = useState([]);

  const allSelected = rows.length > 0 && selected.length === rows.length;
  const noneSelected = selected.length === 0;

  // Carga informes al abrir modal o cambiar paciente/fechas
  useEffect(() => {
    if (!isOpen) return;
    const run = async () => {
      if (!patient?.dni || !from || !to) {
        setRows([]); setSelected([]);
        return;
      }
      setFetching(true);
      try {
        // getReportsRange debe devolver { data: [...] } o directamente la lista; ajusta según tu service
        const response = await getReportsRange(patient.dni, from, to, { silent: true });
        const list = Array.isArray(response?.data) ? response.data : response;
        const normalized = (list || []).map((r, i) => ({
          ...r,
          id: r.id ?? `${r.timestamp ?? ''}__${r.title ?? ''}__${i}`,
        }));
        setRows(normalized);
        setSelected(normalized.map(r => r.id)); // preselecciona todos
      } catch (e) {
        console.error(e);
        toast({ status: 'error', title: 'No se pudieron cargar los informes' });
      } finally {
        setFetching(false);
      }
    };
    run();
  }, [isOpen, patient?.dni, from, to, toast]);

  const toggleAll = () => setSelected(allSelected ? [] : rows.map(r => r.id));
  const clearAll = () => setSelected([]);

  // Generar combinado (con PDFs embebidos)
  const generate = async () => {
    if (!patient?.dni) return toast({ status: 'error', title: 'Paciente no válido' });
    if (noneSelected) return toast({ status: 'warning', title: 'Selecciona al menos un informe' });

    // Validación básica de fechas
    if (new Date(from) > new Date(to)) {
      return toast({ status: 'warning', title: 'Rango inválido', description: 'La fecha "Desde" no puede ser mayor que "Hasta".' });
    }

    setLoading(true);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 60_000); // 60s

    try {
      // NOTA: hoy el backend une TODO el rango, la selección de la UI no se respeta.
      // Si quieres respetar "selected", ver apartado 2 (POST con IDs).
      const qs = new URLSearchParams({ from, to }).toString();
      const res = await fetch(`${API_ROUTE}/reports/${patient.dni}/range/merge?` + qs, {
        credentials: 'include',
        headers: { Accept: 'application/pdf' },
        signal: controller.signal,
      });
      
      if (!res.ok) {
        if (res.status === 404) {
          throw new Error('No hay informes en el rango seleccionado.');
        }
        const text = await res.text().catch(() => '');
        throw new Error(`Error ${res.status}${text ? ` – ${text.substring(0, 200)}` : ''}`);
      }

      const mergedBlob = await res.blob();
      if (!mergedBlob || mergedBlob.size === 0) {
        throw new Error('El servidor devolvió un PDF vacío.');
      }

      const url = URL.createObjectURL(mergedBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = buildFileName(patient, from, to);
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);

      // Aviso si el usuario seleccionó algunos, pero el back no filtra por IDs
      if (selected.length && selected.length !== rows.length) {
        toast({
          status: 'info',
          title: 'Nota',
          description: 'De momento se descargan todos los informes del rango, no solo los seleccionados.',
          duration: 6000,
          isClosable: true,
        });
      }

      toast({ status: 'success', title: 'Informe generado', description: 'Descarga iniciada.' });
      onClose?.();
    } catch (e) {
      const isAbort = e?.name === 'AbortError';
      console.error(e);
      toast({
        status: 'error',
        title: isAbort ? 'Tiempo de espera agotado' : 'Error generando el informe',
        description: isAbort ? 'El servidor tardó demasiado en unir los PDFs.' : (e?.message || 'Fallo inesperado'),
      });
    } finally {
      clearTimeout(timer);
      setLoading(false);
    }
  };


  return (
    <Modal isOpen={isOpen} onClose={loading ? () => {} : onClose} isCentered size="xl">
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>
          <HStack>
            <Text>Informe combinado</Text>
            <Spacer />
            <Badge colorScheme={selected.length ? 'green' : 'gray'}>
              {selected.length} seleccionados
            </Badge>
          </HStack>
        </ModalHeader>
        <ModalCloseButton disabled={loading} />

        <ModalBody>
          <VStack align="stretch" spacing={4}>
            <HStack>
              <FormControl isRequired>
                <FormLabel>Desde</FormLabel>
                <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} icon={<CalendarIcon />} />
              </FormControl>
              <FormControl isRequired>
                <FormLabel>Hasta</FormLabel>
                <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} icon={<CalendarIcon />} />
              </FormControl>

              <Tooltip label="Recargar">
                <IconButton
                  aria-label="Reload"
                  icon={<RepeatIcon />}
                  onClick={() => { /* forzamos el efecto simplemente cambiando el estado a sí mismo */ setFrom(f => f); }}
                  isDisabled={fetching}
                />
              </Tooltip>
            </HStack>

            <Divider />

            <HStack justify="space-between" align="center">
              <Text fontWeight="semibold">Informes en el rango</Text>
              <HStack>
                <Button size="sm" variant="link" onClick={toggleAll}>
                  {allSelected ? 'Quitar selección' : 'Seleccionar todo'}
                </Button>
                <Button size="sm" variant="link" onClick={clearAll}>Vaciar</Button>
              </HStack>
            </HStack>

            <Table size="sm" variant="simple">
              <Thead>
                <Tr>
                  <Th w="40px" />
                  <Th>Fecha</Th>
                  <Th>Tipo</Th>
                  <Th>Título</Th>
                  <Th>Autor</Th>
                </Tr>
              </Thead>
              <Tbody>
                {fetching && (
                  <Tr><Td colSpan={5}><Text fontSize="sm">Cargando…</Text></Td></Tr>
                )}
                {!fetching && rows.length === 0 && (
                  <Tr><Td colSpan={5}><Text fontSize="sm">No hay informes en el rango seleccionado.</Text></Td></Tr>
                )}
                {!fetching && rows.map((r) => (
                  <Tr key={r.id}>
                    <Td>
                      <Checkbox
                        isChecked={selected.includes(r.id)}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setSelected((prev) => checked ? [...prev, r.id] : prev.filter(x => x !== r.id));
                        }}
                      />
                    </Td>
                    <Td>{ymdHmEs(r.timestamp)}</Td>
                    <Td>{r.type || '—'}</Td>
                    <Td>{r.title || r.fileName || '—'}</Td>
                    <Td>{r.author || 'Desconocido'}</Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          </VStack>
        </ModalBody>

        <ModalFooter>
          <Button variant="ghost" mr={3} onClick={onClose} disabled={loading}>Cancelar</Button>
          <Button
            onClick={generate}
            bg="#289285"
            color="white"
            _hover={{ bg: '#289285' }}
            isDisabled={loading || noneSelected}
          >
            Generar y descargar
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
