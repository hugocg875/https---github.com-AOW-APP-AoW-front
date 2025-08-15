// src/components/patients/modal/viewPatients/subcomponents/CombinedReportModal.js
import React, { useMemo, useState } from 'react';
import {
  Button,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalCloseButton,
  ModalFooter,
  FormControl,
  FormLabel,
  Input,
  HStack,
  VStack,
  Text,
  useToast,
} from '@chakra-ui/react';
import html2pdf from 'html2pdf.js';

/* ===================== Utils ===================== */

const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
};

const escapeHtml = (s = '') =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');

const formatDateTimeES = (v) => {
  const d = parseTimestampSafe(v);
  if (!d) return 'N/A';
  return d
    .toLocaleString('es-ES', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
    .replace(',', '');
};

/** Parser robusto: maneja ISO, epoch, YYYY-MM-DD, y DD/MM/YYYY[, hh:mm] */
function parseTimestampSafe(v) {
  if (v === null || v === undefined) return null;

  // Date
  if (v instanceof Date) {
    return isNaN(v) ? null : v;
  }

  // Epoch (segundos o ms)
  if (typeof v === 'number') {
    const ms = v < 1e12 ? v * 1000 : v;
    const d = new Date(ms);
    return isNaN(d) ? null : d;
  }

  // Algunos backends devuelven objetos tipo Firebase/Mongo
  if (typeof v === 'object') {
    // Firebase Timestamp {seconds, nanoseconds}
    if ('seconds' in v && typeof v.seconds === 'number') {
      const d = new Date(v.seconds * 1000);
      return isNaN(d) ? null : d;
    }
    // Mongo {$date: "..."}
    if ('$date' in v) {
      const d = new Date(v.$date);
      return isNaN(d) ? null : d;
    }
  }

  if (typeof v === 'string') {
    const s = v.trim();

    // ISO u otros formatos parseables directamente
    const isoTry = new Date(s.includes('T') ? s : s.replace(' ', 'T'));
    if (!isNaN(isoTry)) return isoTry;

    // DD/MM/YYYY[, HH:MM[:SS]]
    const mDMY = s.match(
      /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})(?:[,\s]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/
    );
    if (mDMY) {
      const dd = parseInt(mDMY[1], 10);
      const mm = parseInt(mDMY[2], 10) - 1;
      const yyyy = parseInt(mDMY[3], 10);
      const hh = parseInt(mDMY[4] || '0', 10);
      const mi = parseInt(mDMY[5] || '0', 10);
      const ss = parseInt(mDMY[6] || '0', 10);
      const d = new Date(yyyy, mm, dd, hh, mi, ss);
      return isNaN(d) ? null : d;
    }

    // YYYY-MM-DD[ HH:MM[:SS]]
    const mYMD = s.match(
      /^(\d{4})[/-](\d{1,2})[/-](\d{1,2})(?:[T\s]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/
    );
    if (mYMD) {
      const yyyy = parseInt(mYMD[1], 10);
      const mm = parseInt(mYMD[2], 10) - 1;
      const dd = parseInt(mYMD[3], 10);
      const hh = parseInt(mYMD[4] || '0', 10);
      const mi = parseInt(mYMD[5] || '0', 10);
      const ss = parseInt(mYMD[6] || '0', 10);
      const d = new Date(yyyy, mm, dd, hh, mi, ss);
      return isNaN(d) ? null : d;
    }
  }

  return null;
}

/** Coge la “mejor” fecha de un informe (S3, propios, etc.) */
function pickReportDate(report) {
  const cands = [
    report?.timestamp,
    report?.lastModified,
    report?.LastModified,
    report?.createdAt,
    report?.updatedAt,
    report?.date,
  ];
  for (const v of cands) {
    const d = parseTimestampSafe(v);
    if (d) return d;
  }
  // como último recurso intenta leer de fileName (YYYY-MM-DD)
  const fn = report?.fileName || '';
  const m = fn.match(/(\d{4})[-_](\d{2})[-_](\d{2})/);
  if (m) {
    const d = new Date(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10));
    if (!isNaN(d)) return d;
  }
  return null;
}

/* ===================== Componente ===================== */

export default function CombinedReportModal({ isOpen, onClose, patient, reports = [] }) {
  const toast = useToast();
  const [from, setFrom] = useState(() => ymd(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)));
  const [to, setTo] = useState(() => ymd(new Date()));

  // Filtrado por rango (incluye el día "to")
  const filtered = useMemo(() => {
    try {
      const dFrom = parseTimestampSafe(from) || new Date(from);
      const dTo = parseTimestampSafe(to) || new Date(to);
      dTo.setDate(dTo.getDate() + 1); // incluir día final
      return (reports || [])
        .map((r) => ({ ...r, __date__: pickReportDate(r) }))
        .filter((r) => r.__date__ && r.__date__ >= dFrom && r.__date__ < dTo)
        .sort((a, b) => b.__date__ - a.__date__);
    } catch {
      return [];
    }
  }, [reports, from, to]);

  const buildFileName = () => {
    const id = patient?.dni || patient?.patientId || 'PACIENTE';
    return `Informe_${id}_${from}_a_${to}.pdf`;
  };

  const generate = async () => {
    try {
      const headerPaciente = escapeHtml(patient?.dni || patient?.patientId || '');
      const rows =
        filtered.length > 0
          ? filtered
              .map((r) => {
                const fecha = formatDateTimeES(r.timestamp || r.lastModified || r.LastModified || r.__date__);
                const tipo = escapeHtml(r.type || 'N/A');
                const titulo = escapeHtml(r.title || r.fileName || '');
                const autor = escapeHtml(r.author || 'Desconocido');
                const url = escapeHtml(r.url || '#');
                return `
                  <tr>
                    <td style="padding:8px 10px;border-bottom:1px solid #e6e6e6;">${fecha}</td>
                    <td style="padding:8px 10px;border-bottom:1px solid #e6e6e6;">${tipo}</td>
                    <td style="padding:8px 10px;border-bottom:1px solid #e6e6e6;">${titulo}</td>
                    <td style="padding:8px 10px;border-bottom:1px solid #e6e6e6;">${autor}</td>
                    <td style="padding:8px 10px;border-bottom:1px solid #e6e6e6;">
                      <a href="${url}" target="_blank" rel="noopener noreferrer" style="color:#1a73e8;text-decoration:underline;">Ver informe</a>
                    </td>
                  </tr>
                `;
              })
              .join('')
          : `
            <tr>
              <td colspan="5" style="padding:18px;text-align:center;color:#555;border-bottom:1px solid #e6e6e6;">
                No hay registros disponibles
              </td>
            </tr>
          `;

      const html = `
        <div style="font-family:Arial,Helvetica,sans-serif; font-size:12px; color:#111;">
          <div style="background:#2f887f;color:#fff;padding:16px 20px;border-radius:6px;margin-bottom:16px;">
            <div style="font-size:18px;font-weight:bold;">Angels On Watch — Informe de informes</div>
            <div style="margin-top:4px;">
              <span style="opacity:.95;">Paciente:</span>
              <strong style="margin-left:6px;">${headerPaciente}</strong>
              <span style="margin-left:12px;opacity:.95;">• Rango:</span>
              <strong style="margin-left:6px;">${from}</strong>
              <span style="margin:0 4px;">a</span>
              <strong>${to}</strong>
            </div>
          </div>

          <div style="margin:12px 0 8px 0;">
            A continuación se listan los informes realizados entre las fechas indicadas. Los enlaces abren el PDF original.
          </div>

          <table style="width:100%;border-collapse:collapse;">
            <thead>
              <tr style="background:#f3f7f9;">
                <th style="text-align:left;padding:10px;border-bottom:1px solid #dfe7ec;">Fecha</th>
                <th style="text-align:left;padding:10px;border-bottom:1px solid #dfe7ec;">Tipo</th>
                <th style="text-align:left;padding:10px;border-bottom:1px solid #dfe7ec;">Título</th>
                <th style="text-align:left;padding:10px;border-bottom:1px solid #dfe7ec;">Autor</th>
                <th style="text-align:left;padding:10px;border-bottom:1px solid #dfe7ec;">Enlace PDF</th>
              </tr>
            </thead>
            <tbody>
              ${rows}
            </tbody>
          </table>

          <div style="margin-top:24px;font-size:10px;color:#666;">Generado: ${ymd(new Date())}</div>
        </div>
      `;

      const opt = {
        margin: 10,
        filename: buildFileName(),
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
        enableLinks: true,
      };

      await html2pdf().from(html).set(opt).save();
      toast({ status: 'success', title: 'Informe generado', description: 'Descarga iniciada.' });
      onClose?.();
    } catch (e) {
      console.error(e);
      toast({ status: 'error', title: 'Error generando el informe', description: e.message || 'Error desconocido' });
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} isCentered>
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>Informe combinado</ModalHeader>
        <ModalCloseButton />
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

            <Text fontSize="sm" color="gray.600">
              {filtered.length === 1 ? '1 informe seleccionado' : `${filtered.length} informes seleccionados`}
            </Text>
          </VStack>
        </ModalBody>
        <ModalFooter>
          <Button variant="ghost" mr={3} onClick={onClose}>
            Cancelar
          </Button>
          <Button bg="#289285" color="white" _hover={{ bg: '#289285' }} onClick={generate}>
            Generar y descargar
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
