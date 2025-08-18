import React, { useEffect, useMemo, useState } from 'react';
import {
  Button,
  useDisclosure, // (no lo usamos aquí pero lo mantenemos por consistencia si lo tenías)
  Modal, ModalOverlay, ModalContent, ModalHeader, ModalBody, ModalFooter, ModalCloseButton,
  FormControl, FormLabel, Input,
  HStack, VStack, Text, Divider, Table, Thead, Tbody, Tr, Th, Td, Checkbox,
  Spacer, useToast, Box, Flex, Badge, IconButton, Spinner
} from '@chakra-ui/react';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { ChevronDownIcon, ChevronUpIcon } from '@chakra-ui/icons';
import { getReports } from '../../../../../services/PatientServices';

// ---------- Utils ----------
const pad2 = (n) => String(n).padStart(2, '0');
const formatYMD = (d) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${pad2(x.getMonth() + 1)}-${pad2(x.getDate())}`;
};
const formatDateTimeES = (isoOrDate) => {
  const d = typeof isoOrDate === 'string' ? new Date(isoOrDate.replace(' ', 'T')) : new Date(isoOrDate);
  if (Number.isNaN(+d)) return '—';
  return d.toLocaleString('es-ES', {
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false,
  }).replace(',', '');
};

// Intenta obtener la fecha de un registro (timestamp preferente)
const getReportDate = (r) => {
  if (r?.timestamp) {
    const d = new Date(String(r.timestamp).replace(' ', 'T'));
    if (!Number.isNaN(+d)) return d;
  }
  // fallback por nombre de archivo YYYY-MM-DD
  const m = String(r?.fileName || '').match(/(\d{4})[-_](\d{2})[-_](\d{2})/);
  if (m) {
    const d = new Date(`${m[1]}-${m[2]}-${m[3]}T00:00:00`);
    if (!Number.isNaN(+d)) return d;
  }
  return null;
};

const buildFileName = (patient, from, to) => {
  const a = (patient?.lastName || '') + '_' + (patient?.firstName || '');
  const id = patient?.dni || patient?.patientId || '';
  const name = [a.trim(), id ? `(${id})` : ''].filter(Boolean).join('_').replace(/\s+/g, '_');
  return `Informe_${name || 'paciente'}_${from}_a_${to}.pdf`;
};

// Normaliza respuesta del backend (igual que en DataReportsPatientProfile)
const normalizeReports = (arr = []) =>
  arr.map((r) => ({
    fileName: (r.fileName || r.name || r.Key || r.key || '').split('/').pop(),
    url: r.url || r.Location || (r.key || r.Key ? `https://aow-bucket.s3.eu-west-3.amazonaws.com/${r.key || r.Key}` : undefined),
    timestamp: r.timestamp || r.lastModified || r.LastModified || null,
    type: r.type,
    title: r.title,
    author: r.author,
    ...r,
  }));

// ---------- Modal ----------
export default function CombinedReportModal({ isOpen, onClose, patient }) {
  const toast = useToast();

  const [from, setFrom] = useState(() => formatYMD(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)));
  const [to, setTo] = useState(() => formatYMD(new Date()));

  const [allDbReports, setAllDbReports] = useState([]);   // informes traídos del backend
  const [listLoading, setListLoading] = useState(false);  // cargando lista
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [collapsed, setCollapsed] = useState(false);
  const [generating, setGenerating] = useState(false);

  // --- Cargar informes de la BD al abrir el modal ---
  useEffect(() => {
    const load = async () => {
      if (!isOpen) return;
      const pid = patient?.dni || patient?.patientId;
      if (!pid) {
        toast({ status: 'error', title: 'Paciente no válido' });
        return;
      }
      setListLoading(true);
      try {
        const data = await getReports(pid); // trae TODO lo del paciente
        setAllDbReports(normalizeReports(data));
      } catch (e) {
        console.error(e);
        toast({ status: 'error', title: 'No se pudieron cargar los informes', description: e.message });
      } finally {
        setListLoading(false);
      }
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, patient?.dni, patient?.patientId]);

  // --- Filtrado por rango (incluye el último día) ---
  const inRange = useMemo(() => {
    const start = new Date(from + 'T00:00:00');
    const end = new Date(to + 'T23:59:59');
    return (allDbReports || [])
      .map((r) => ({ ...r, __date: getReportDate(r) }))
      .filter((r) => !r.__date || (r.__date >= start && r.__date <= end))
      .sort((a, b) => (b.__date?.getTime() || 0) - (a.__date?.getTime() || 0));
  }, [allDbReports, from, to]);

  // --- Preseleccionar todo cuando cambie el rango o la lista ---
  useEffect(() => {
    if (!isOpen) return;
    const next = new Set(inRange.map((r) => r.fileName || r.key || r.url));
    setSelectedIds(next);
  }, [inRange, isOpen]);

  const toggleOne = (id) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const selectAll = () => setSelectedIds(new Set(inRange.map((r) => r.fileName || r.key || r.url)));
  const clearAll = () => setSelectedIds(new Set());

  const selectedList = useMemo(
    () => inRange.filter((r) => selectedIds.has(r.fileName || r.key || r.url)),
    [inRange, selectedIds]
  );

  // --- Generador: portada + índice + PDFs embebidos ---
  const generate = async () => {
    if (!patient) {
      toast({ status: 'error', title: 'Paciente no válido' });
      return;
    }
    if (selectedList.length === 0) {
      toast({ status: 'warning', title: 'Selecciona al menos un informe' });
      return;
    }

    setGenerating(true);
    try {
      const doc = await PDFDocument.create();
      const font = await doc.embedFont(StandardFonts.Helvetica);
      const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);

      // A4
      const A4 = [595.28, 841.89];

      // 1) Portada
      const cover = doc.addPage(A4);
      const { width: W, height: H } = cover.getSize();

      cover.drawRectangle({ x: 0, y: H - 92, width: W, height: 92, color: rgb(0.16, 0.53, 0.50) });
      cover.drawText('Angels On Watch — Informe combinado', { x: 32, y: H - 60, size: 18, font: fontBold, color: rgb(1, 1, 1) });

      const pName = [
        patient?.firstName || '',
        patient?.lastName || '',
        patient?.dni || patient?.patientId ? `(${patient?.dni || patient?.patientId})` : '',
      ]
        .filter(Boolean)
        .join(' ')
        .trim();

      cover.drawText('Paciente:', { x: 32, y: H - 128, size: 12, font: fontBold });
      cover.drawText(pName || '—', { x: 110, y: H - 128, size: 12, font });

      cover.drawText('Rango:', { x: 32, y: H - 148, size: 12, font: fontBold });
      cover.drawText(`${from} a ${to}`, { x: 110, y: H - 148, size: 12, font });

      cover.drawText(`Generado: ${formatYMD(new Date())}`, { x: 32, y: 30, size: 10, font, color: rgb(0.35, 0.35, 0.35) });

      // 2) Página(s) de índice (las dibujamos al final, pero reservamos referencia)
      const indexPages = [doc.addPage(A4)];

      // 3) Copiar PDFs y construir mapa de páginas
      const indexItems = []; // { title, dateStr, type, author, startPage }
      const skipped = [];

      for (const r of selectedList) {
        const srcUrl = r.url || r.Location;
        if (!srcUrl || !/\.pdf(\?|$)/i.test(String(srcUrl))) {
          skipped.push(r);
          continue;
        }

        const startPage = doc.getPageCount() + 1; // 1-based

        const res = await fetch(srcUrl, { credentials: 'include' });
        if (!res.ok) throw new Error(`Error al descargar: ${srcUrl}`);
        const bytes = await res.arrayBuffer();

        const src = await PDFDocument.load(bytes);
        const pages = await doc.copyPages(src, src.getPageIndices());
        pages.forEach((p) => doc.addPage(p));

        indexItems.push({
          title: r.title || r.fileName || 'Informe',
          dateStr: formatDateTimeES(r.timestamp || r.__date || ''),
          type: r.type || '—',
          author: r.author || '—',
          startPage,
        });
      }

      // 4) Dibujar el/los índices (con links internos si es posible)
      const drawIndexPage = (page, slice) => {
        const P = page.getSize();
        const left = 32;
        const top = P.height - 60;
        const lineH = 18;
        const colDate = left;
        const colType = left + 150;
        const colTitle = left + 245;
        const colAuthor = left + 460;
        const colPage = left + 520;

        page.drawText('Indice', { x: left, y: top + 16, size: 16, font: fontBold });

        const headerY = top - 8;
        page.drawRectangle({ x: left - 2, y: headerY - 4, width: P.width - 64, height: 24, color: rgb(0.92, 0.96, 0.98) });
        page.drawText('Fecha', { x: colDate, y: headerY, size: 11, font: fontBold });
        page.drawText('Tipo', { x: colType, y: headerY, size: 11, font: fontBold });
        page.drawText('Titulo', { x: colTitle, y: headerY, size: 11, font: fontBold });
        page.drawText('Autor', { x: colAuthor, y: headerY, size: 11, font: fontBold });
        page.drawText('Pag.', { x: colPage, y: headerY, size: 11, font: fontBold });

        let y = headerY - 22;
        for (const it of slice) {
          page.drawText(it.dateStr || '-', { x: colDate, y, size: 11, font });
          page.drawText(it.type || '-', { x: colType, y, size: 11, font });
          page.drawText(String(it.title || '-').slice(0, 45), { x: colTitle, y, size: 11, font });
          page.drawText(it.author || '-', { x: colAuthor, y, size: 11, font });
          page.drawText(String(it.startPage), { x: colPage, y, size: 11, font });
          y -= lineH;
        }
      };

      const PAGE_ROWS = 32;
      if (indexItems.length === 0) {
        drawIndexPage(indexPages[0], []);
      } else {
        let ptr = 0;
        let pageIdx = 0;
        while (ptr < indexItems.length) {
          const slice = indexItems.slice(ptr, ptr + PAGE_ROWS);
          if (pageIdx >= indexPages.length) indexPages.push(doc.addPage(A4));
          drawIndexPage(indexPages[pageIdx], slice);
          ptr += PAGE_ROWS;
          pageIdx += 1;
        }
      }

      const finalBytes = await doc.save();
      const blob = new Blob([finalBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = buildFileName(patient, from, to);
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);

      if (skipped.length) {
        toast({
          status: 'info',
          title: 'Algunos elementos no eran PDF',
          description: `${skipped.length} informe(s) se omitieron por no ser PDF o no tener URL.`,
          duration: 6000,
          isClosable: true,
        });
      }

      toast({ status: 'success', title: 'Informe combinado generado', description: 'Descarga iniciada.' });
      onClose?.();
    } catch (e) {
      console.error(e);
      toast({ status: 'error', title: 'Error generando el combinado', description: e.message });
    } finally {
      setGenerating(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={generating ? () => {} : onClose} isCentered size="xl">
      <ModalOverlay />
      <ModalContent>
        <ModalHeader display="flex" alignItems="center" gap={2}>
          Informe combinado
          <Badge colorScheme="teal" fontSize="0.8em">
            {selectedList.length} seleccionados
          </Badge>
          <Spacer />
          <IconButton
            aria-label="Mostrar/ocultar lista"
            size="sm"
            onClick={() => setCollapsed((v) => !v)}
            icon={collapsed ? <ChevronDownIcon /> : <ChevronUpIcon />}
            variant="ghost"
          />
        </ModalHeader>
        <ModalCloseButton disabled={generating} />
        <ModalBody>
          <VStack align="stretch" spacing={4}>
            <HStack>
              <FormControl isRequired>
                <FormLabel>Desde</FormLabel>
                <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
              </FormControl>
              <FormControl isRequired>
                <FormLabel>Hasta</FormLabel>
                <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
              </FormControl>
            </HStack>

            {!collapsed && (
              <Box border="1px solid" borderColor="gray.200" borderRadius="md" overflow="hidden">
                <Flex p={2} bg="gray.50" align="center" gap={2}>
                  <Text fontWeight="semibold">Informes en el rango</Text>
                  <Spacer />
                  <Button size="xs" onClick={selectAll}>Seleccionar todo</Button>
                  <Button size="xs" variant="ghost" onClick={clearAll}>Vaciar</Button>
                </Flex>

                {listLoading ? (
                  <Flex align="center" justify="center" p={6}>
                    <Spinner mr={2} /> <Text>Cargando informes…</Text>
                  </Flex>
                ) : (
                  <Table size="sm">
                    <Thead>
                      <Tr>
                        <Th w="40px"></Th>
                        <Th>Fecha</Th>
                        <Th>Tipo</Th>
                        <Th>Título</Th>
                        <Th>Autor</Th>
                      </Tr>
                    </Thead>
                    <Tbody>
                      {inRange.length === 0 ? (
                        <Tr>
                          <Td colSpan={5}>
                            <Text fontSize="sm" color="gray.600">No hay informes en el rango seleccionado.</Text>
                          </Td>
                        </Tr>
                      ) : (
                        inRange.map((r, idx) => {
                          const id = r.fileName || r.key || r.url || String(idx);
                          const checked = selectedIds.has(id);
                          return (
                            <Tr key={id}>
                              <Td>
                                <Checkbox isChecked={checked} onChange={() => toggleOne(id)} />
                              </Td>
                              <Td>{formatDateTimeES(r.timestamp || r.__date || '')}</Td>
                              <Td>{r.type || '—'}</Td>
                              <Td>{r.title || r.fileName || '—'}</Td>
                              <Td>{r.author || '—'}</Td>
                            </Tr>
                          );
                        })
                      )}
                    </Tbody>
                  </Table>
                )}
              </Box>
            )}
          </VStack>
        </ModalBody>
        <ModalFooter>
          <Button variant="ghost" mr={3} onClick={onClose} disabled={generating}>
            Cancelar
          </Button>
          <Button
            onClick={generate}
            bg="#289285"
            color="white"
            _hover={{ bg: '#289285' }}
            isDisabled={generating || selectedList.length === 0}
          >
            {generating ? 'Generando…' : 'Generar y descargar'}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
