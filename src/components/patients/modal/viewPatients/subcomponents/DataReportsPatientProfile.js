import { useState, useEffect } from 'react';
import { FaPlus } from 'react-icons/fa';
import {	
    Box,
    Text,
    Button,
    VStack,
    HStack,
    Input,
    Textarea,
    Modal,
    ModalOverlay,
    ModalContent,
    ModalHeader,
    ModalFooter,
    ModalBody,
    ModalCloseButton,
    useDisclosure,
    useToast,
    Select,
    Checkbox,
    CheckboxGroup,
    Heading,
    Divider,
    Stack,
    Table,
    Thead,
    Tbody,
    Tr,
    Th,
    Td,
    Flex,
} from '@chakra-ui/react';
import { uploadPatientReport, getReports, uploadCustomPatientFile } from '../../../../../services/PatientServices';
import { parseReminderSetting } from '../../../../../utils/ParseReminderSetting';
import html2pdf from 'html2pdf.js';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { convertDateAndTimeNow } from '../../../../../utils/ConvertDateNow';

// Funciones para los 30 días
function getDefaultStartDate() {
  const d = new Date();
  d.setDate(d.getDate() - 30);
  return d.toISOString().split('T')[0];
}

function getDefaultEndDate() {
  const d = new Date();
  return d.toISOString().split('T')[0];
}

/**
 * Devuelve la fecha + hora en formato ES-ES (24 h, sin segundos):
 *       31/07/2025 11:59
 */
const formatDateES = (iso) => {
  if (!iso) return 'N/A';
  return new Date(iso.replace(' ', 'T'))
    .toLocaleString('es-ES', {
      year:   'numeric',
      month:  '2-digit',
      day:    '2-digit',
      hour:   '2-digit',
      minute: '2-digit',
      hour12: false
    })
    .replace(',', ''); // quita la coma que añade toLocaleString
};

export const DataReportsPatientProfile = ({ patient, reminders, isReload, setIsReload }) => {
    const { isOpen, onOpen, onClose } = useDisclosure();
    const toast = useToast();
    const { user } = useSelector((state) => state.auth); // Obtener el usuario actual
    const [timestamp, setTimestamp] = useState('');
    const [workType, setWorkType] = useState('');
    const [taskName, setTaskName] = useState('');
    const [taskDescription, setTaskDescription] = useState('');
    const [medications, setMedications] = useState([]);
    const [medicationObservations, setMedicationObservations] = useState('');
    const [tensionHigh, setTensionHigh] = useState('');
    const [tensionLow, setTensionLow] = useState('');
    const [temperature, setTemperature] = useState('');
    const [oxygen, setOxygen] = useState('');
    const [sugar, setSugar] = useState('');
    const [deposition, setDeposition] = useState('');
    const [diuresis, setDiuresis] = useState('');
    const [vitalObservations, setVitalObservations] = useState('');
    const [reportList, setReportList] = useState([]);
    const { t } = useTranslation();
    const [isLoading, setIsLoading] = useState(false); // Estado para controlar el spinner
    const [filteredReports, setFilteredReports] = useState([]);
    const [uploadedFiles, setUploadedFiles] = useState([]);
    const [startDate, setStartDate] = useState(getDefaultStartDate());
    const [endDate, setEndDate] = useState(getDefaultEndDate());

    const getReportDate = (report) => {
    // 1) intento con timestamp (puede venir como ISO, con ' ' o incluso con /)
    if (report.timestamp) {
        const iso = report.timestamp.replace(' ', 'T');
        const d = new Date(iso);
        if (!isNaN(d)) return d;
    }

    // 2) intento extraer AAAA-MM-DD (o AAAA_MM_DD) de fileName
    const m = (report.fileName || '').match(/(\d{4})[-_](\d{2})[-_](\d{2})/);
    if (m) return new Date(`${m[1]}-${m[2]}-${m[3]}`);

    // 3) como último recurso devolvemos null
    return null;
    };

    useEffect(() => {
        if (!startDate || !endDate) {
            setFilteredReports(reportList);
            return;
        }

        const start = new Date(startDate);
        // Suma 1 día a endDate para incluir todo el día seleccionado
        const end = new Date(endDate);
        end.setDate(end.getDate() + 1);

        const filtered = reportList.filter(report => {
            const reportDate = getReportDate(report);
            if (!reportDate) return true;
            return reportDate >= start && reportDate < end;
        });

        setFilteredReports(filtered);
    }, [startDate, endDate, reportList]);


    // Generar marca temporal automáticamente
    useEffect(() => {
        const now = new Date();
        const pad = n => n.toString().padStart(2, '0');
        const formattedTimestamp = 
            now.getFullYear() + '-' +
            pad(now.getMonth() + 1) + '-' +
            pad(now.getDate()) + ' ' +
            pad(now.getHours()) + ':' +
            pad(now.getMinutes()) + ':' +
            pad(now.getSeconds());
        setTimestamp(formattedTimestamp);
    }, []);

    useEffect(() => {
        // Cargar informes tanto al montar como cuando isReload cambia a true
        const fetchReports = async () => {
            try {
                const reports = await getReports(patient.dni);
                console.table(reports);

                // Normalizar
                const normalized = reports.map(r => ({
                    fileName   : (r.fileName || r.name || r.Key || r.key || '').split('/').pop(),
                    url        : r.url || r.Location || `https://aow-bucket.s3.eu-west-3.amazonaws.com/${r.key || r.Key}`,
                    timestamp  : r.timestamp || r.lastModified || r.LastModified || null,
                    ...r
                }));

                const sorted = normalized.sort((a, b) => getReportDate(b) - getReportDate(a));

            setReportList(sorted);
            setFilteredReports(sorted);
            setIsReload(false); // Resetea el flag en el padre SOLO si estaba en true
        } catch (error) {
            console.error('Error al recargar los informes:', error);
        }
    };
    if (isReload || reportList.length === 0) {
        fetchReports();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
}, [isReload, patient.dni]);

    const handleSaveReport = async () => {
        setIsLoading(true); // Activa el spinner
        try {
            // Crear contenido del informe
            const reportContent = `
                <div style="padding: 32px; font-family: Arial, sans-serif; font-size: 13px; line-height: 1.5; word-wrap: break-word;">
                    <h1 style="text-align: center; font-size: 32px; font-weight: bold; margin-bottom: 32px;">Informe del Paciente</h1>
                    <p><strong>Fecha y hora:</strong> ${timestamp}</p>
                    <p><strong>Cuidador:</strong> ${user.name}</p>
                    <p><strong>Tipo de trabajo:</strong> ${workType}</p>
                    ${['Cuidados', 'Fisio', 'Subir archivo'].includes(workType) ? `
                        <p><strong>Tarea:</strong> ${taskName}</p>
                        <p><strong>Descripción:</strong> ${taskDescription.replace(/\n/g, '<br>')}</p>
                    ` : ''}
                    ${workType === 'Medicación' ? `
                        <p><strong>Medicamentos dosificados:</strong></p>
                        <ul>
                            ${medications.map((med) => `<li>${med}</li>`).join('')}
                        </ul>
                        <p><strong>Observaciones:</strong> ${medicationObservations.replace(/\n/g, '<br>')}</p>
                    ` : ''}
                    ${workType === 'Toma de Constantes' ? `
                        <p><strong>Tensión alta:</strong> ${tensionHigh}</p>
                        <p><strong>Tensión baja:</strong> ${tensionLow}</p>
                        <p><strong>Temperatura:</strong> ${temperature}</p>
                        <p><strong>Oxígeno en sangre:</strong> ${oxygen}</p>
                        <p><strong>Azúcar:</strong> ${sugar}</p>
                        <p><strong>Deposición:</strong> ${deposition}</p>
                        <p><strong>Diuresis:</strong> ${diuresis}</p>
                        <p><strong>Observaciones:</strong> ${vitalObservations.replace(/\n/g, '<br>')}</p>
                    ` : ''}
                </div>
            `;

            // Configuración para html2pdf
            const opt = {
                margin: 10,
                filename: `Nursing_Record_${new Date().toISOString().replace(/[:.]/g, '-').replace('Z', '').split('-').slice(0, -1).join('-')}.pdf`,
                image: { type: 'jpeg', quality: 0.98 },
                html2canvas: { scale: 2, useCORS: true },
                jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
            };

            // Generar el PDF
            const pdfBlob = await html2pdf().from(reportContent).set(opt).outputPdf('blob');

            // Crear el archivo
            const file = new File([pdfBlob], opt.filename, { type: 'application/pdf' });

            // Subir el informe al bucket de S3
            await uploadPatientReport(patient.dni, file, {
                type: workType,
                title: workType === 'Cuidados' ? taskName : `Informe de ${workType}`,
                timestamp,
            });


            // Ordenar los informes por la fecha en el nombre del archivo
            const updated = await getReports(patient.dni);
            const onlyReports = updated.filter(r => /^Nursing_Record_/i.test(r.fileName));
            const sortedReports = onlyReports.sort(
                (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
            );
            setReportList(sortedReports);
            setUploadedFiles([]);

            toast({
                title: 'Éxito',
                description: 'El informe se ha subido correctamente.',
                status: 'success',
                duration: 5000,
                isClosable: true,
            });

            const extractDateFromFilename = (fileName) => {
                const match = fileName.match(/(?:Nursing_Record_|informe_)(\d{4}-\d{2}-\d{2})/);
                return match ? match[1] : null;
            };

            const isDateInRange = (fileDateStr, startStr, endStr) => {
                const fileDate = new Date(fileDateStr);
                const start = new Date(startStr);
                const end = new Date(endStr);
                return fileDate >= start && fileDate <= end;
            };

            const newFilteredReports = sortedReports.filter(report => {
                const reportDateStr = extractDateFromFilename(report.fileName);
                if (!reportDateStr) return false;
                return isDateInRange(reportDateStr, startDate, endDate); // ✅ nuevo rango
            });

            setFilteredReports(newFilteredReports);

            // AVISA AL PADRE para recargar:
            if (typeof setIsReload === 'function') setIsReload(true);

            // Cerrar el modal
            onClose();
        } catch (error) {
            console.error('Error al guardar el informe:', error);
            toast({
                title: 'Error',
                description: 'No se pudo guardar el informe.',
                status: 'error',
                duration: 5000,
                isClosable: true,
            });
        } finally {
            setIsLoading(false); // Desactiva el spinner
        }
    };

    const handleSaveReportWithAttachments = async () => {
        setIsLoading(true);
        try {
            const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'];
            const getFileExtension = (fileName) => fileName?.split('.').pop().toLowerCase();

            const tempImages = [];
            const otherFiles = [];

            if (uploadedFiles && uploadedFiles.length > 0) {
                for (const file of uploadedFiles) {
                    const ext = getFileExtension(file.name);
                    if (imageExtensions.includes(ext)) {
                        tempImages.push(URL.createObjectURL(file));
                    } else {
                        // Subir a S3 y obtener URL
                        await uploadCustomPatientFile(patient.dni, file, {
                        type: workType,
                        title: file.name,
                        timestamp,
                        });

                        // ► Construimos la URL pública manualmente
                        const fileUrl = `https://aow-bucket.s3.eu-west-3.amazonaws.com/reports/${patient.dni}/${encodeURIComponent(file.name)}`;

                        otherFiles.push({ name: file.name, url: fileUrl });
                    }
                }
            }

            // Generar el HTML para el informe
            const reportContent = `
                <div style="padding: 24px; font-family: Arial; font-size: 13px; line-height: 1.5;">
                    <h1 style="text-align:center; font-size:26px; font-weight:bold; margin-bottom: 30px;">
                        Informe del Paciente
                    </h1>
                    <div style="text-align:right; font-size:13px; margin-bottom: 28px;">
                        ${formatDateES(timestamp)}
                    </div>
                    <p>
                        <strong>Cuidador:</strong><br>
                        <span style="padding-left: 24px;">${user.name}</span>
                    </p>
                    <p>
                        <strong>Tipo de trabajo:</strong><br>
                        <span style="padding-left: 24px;">${workType}</span>
                    </p>
                    ${taskName ? `
                        <p>
                            <strong>Tarea:</strong><br>
                            <span style="padding-left: 24px;">${taskName}</span>
                        </p>
                    ` : ''}
                    ${taskDescription ? `
                        <p>
                            <strong>Descripción:</strong><br>
                            <span style="padding-left: 24px;">${taskDescription.replace(/\n/g, '<br>')}</span>
                        </p>
                    ` : ''}

                    ${
                        // Solo mostrar para estos tipos de trabajo
                        ['Cuidados', 'Fisio', 'Subir archivo'].includes(workType)
                        ? `
                            <div style="margin-top:28px; margin-bottom:12px;">
                                <strong>Imágenes adjuntas:</strong>
                            </div>
                            <div>
                                ${tempImages.map((img) =>
                                    `<div style="break-inside: avoid; page-break-inside: avoid; display: block; text-align: center; margin-bottom: 18px;">
                                    <img src="${img}" style="max-width: 400px; max-height: 350px; display: block; margin: 0 auto;" />
                                    </div>`
                                ).join('')}
                                ${tempImages.length === 0 ? '<span style="color:#999;">Sin imágenes</span>' : ''}
                            </div>
                            <div style="margin-top:18px;">
                                <strong>Otros archivos adjuntos:</strong>
                                <ul>
                                    ${otherFiles.map(fileObj =>
                                        `<li>
                                            <a href="${fileObj.url}" target="_blank" rel="noopener noreferrer"
                                                style="color:#1976d2;text-decoration:underline;cursor:pointer;">
                                                ${fileObj.url}
                                            </a>
                                        </li>`
                                    ).join('')}
                                    ${otherFiles.length === 0 ? '<li style="color:#999;">Sin archivos</li>' : ''}
                                </ul>
                            </div>
                        `
                        : ''
                    }
                </div>
            `;

            // 3. Genera el PDF a partir del HTML (como antes)
            const opt = {
                margin: 10,
                filename: `Nursing_Record_${new Date().toISOString().replace(/[:.]/g, '-').split('.')[0]}.pdf`,
                image: { type: 'jpeg', quality: 0.98 },
                html2canvas: { scale: 2, useCORS: true },
                jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
                enableLinks: true // Permite enlaces en el PDF
            };
            const pdfBlob = await html2pdf().from(reportContent).set(opt).outputPdf('blob');
            const file = new File([pdfBlob], opt.filename, { type: 'application/pdf' });

            // 4. Sube SOLO el PDF
            await uploadPatientReport(patient.dni, file, {
                type: workType,
                title: workType === 'Cuidados' ? taskName : `Informe de ${workType}`,
                timestamp,
            });

            const updated = await getReports(patient.dni);
            const onlyReports = updated.filter(r => /^Nursing_Record_/i.test(r.fileName));
            const sortedReports = onlyReports.sort(
                (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
            );
            setReportList(sortedReports);
            setUploadedFiles([]);

            toast({
                title: 'Éxito',
                description: 'Informe subido correctamente.',
                status: 'success',
                duration: 5000,
                isClosable: true,
            });

            if (typeof setIsReload === 'function') setIsReload(true);
            onClose();
        } catch (error) {
            toast({
                title: 'Error',
                description: 'No se pudo guardar el informe.',
                status: 'error',
                duration: 5000,
                isClosable: true,
            });
        } finally {
            setIsLoading(false);
        }
    };

    const handleUploadCustomFiles = async () => {
    if (!patient?.dni || !workType || !timestamp || uploadedFiles.length === 0) {
        toast({
            title: 'Datos incompletos',
            description: 'Debe seleccionar paciente, tipo de trabajo y al menos un archivo.',
            status: 'error',
            duration: 5000,
            isClosable: true,
        });
        return;
    }

    if (workType === 'Fisio' || workType === 'Cuidados') {
        try {
            for (const file of uploadedFiles) {
                const formData = new FormData();
                formData.append('file', file);
                formData.append('dni', patient.dni);
                formData.append('type', workType);
                formData.append('title', file.name);
                formData.append('timestamp', timestamp);

                await uploadCustomPatientFile(patient.dni, file, {
                    type: workType,
                    title: file.name,
                    timestamp,
                });
            }

            toast({
                title: 'Éxito',
                description: 'Archivos subidos correctamente.',
                status: 'success',
                duration: 5000,
                isClosable: true,
            });

            setIsReload && setIsReload(true); // Si se pasa la función para refrescar, la llamamos

            onClose();
        } catch (error) {
            console.error('Error al subir archivos personalizados:', error);
            toast({
                title: 'Error',
                description: 'No se pudieron subir los archivos.',
                status: 'error',
                duration: 5000,
                isClosable: true,
            });
        }
    }
};

    const resetForm = () => {
        setWorkType('');
        setTaskName('');
        setTaskDescription('');
        setMedications([]);
        setMedicationObservations('');
        setTensionHigh('');
        setTensionLow('');
        setTemperature('');
        setOxygen('');
        setSugar('');
        setDeposition('');
        setDiuresis('');
        setVitalObservations('');
        setUploadedFiles([]);
    };

    return (
        <Box>
            {/* Filtros por fecha y botón añadir registro (igual que tu código) */}
            <Box>
                <HStack justifyContent="space-between" alignItems="center" mb={1}>
                    <Heading fontWeight="normal" color="white" size="md">{t('Patient records')}</Heading>
                    <Button
                        leftIcon={<FaPlus />}
                        colorScheme="teal"
                        size="sm"
                        onClick={() => {
                            resetForm();
                            onOpen();
                        }}
                    >
                        {t('Add')}
                    </Button>
                </HStack>
                <Divider mb={6} />
                <Flex
                    direction="row"
                    justify="flex-start"
                    align="center"
                    w="100%"
                    gap={4}
                    flexWrap="nowrap"
                    mt={6}
                    mb={2}
                >
                    <VStack align="flex-start" spacing={0} w="170px" minW="120px" maxW="200px">
                        <Text as='span' fontWeight='normal'color="white" fontSize={{ base: 'sm', md: 'md' }} mb={1}>
                            {t('Start date')}
                        </Text>
                        <Input
                            type="date"
                            id="startDate"
                            name="startDate"
                            max={endDate || undefined}
                            value={startDate ?? ''}
                            onChange={(e) => setStartDate(e.target.value)}
                            w="100%"
                            bg="white"
                            border="2px solid"
                            borderColor="#81e6d9"
                            borderRadius="xl"
                            boxShadow="base"
                            p={4}
                            _focus={{
                                borderColor: "#319795",
                                boxShadow: '0 0 0 2px #319795'
                            }}
                        />
                    </VStack>
                    <VStack align="flex-start" spacing={0} w="170px" minW="120px" maxW="200px">
                        <Text as='span' fontWeight='normal' color="white" fontSize={{ base: 'sm', md: 'md' }} mb={1}>
                            {t('End date')}
                        </Text>
                        <Input
                            type="date"
                            id="endDate"
                            name="endDate"
                            min={startDate || undefined}
                            max={new Date().toISOString().split('T')[0]}
                            value={endDate ?? ''}
                            onChange={(e) => setEndDate(e.target.value)}
                            w="100%"
                            bg="white"
                            border="2px solid"
                            borderColor="#81e6d9"
                            borderRadius="xl"
                            boxShadow="base"
                            p={4}
                            _focus={{
                                borderColor: "#319795",
                                boxShadow: '0 0 0 2px #319795'
                            }}
                        />
                    </VStack>
                </Flex>
            </Box>

            {/* --- TABLA DESKTOP (MD+) --- */}
            <Box display={{ base: 'none', md: 'block' }}>
                {filteredReports.length > 0 ? (
                    // FONDO SEMITRANSPARENTE solo para la tabla
                    <Box 
                        bg="rgba(255,255,255,0.7)" // Fondo blanco semitransparente
                        // borderRadius="xl"
                        p={3}
                        boxShadow="md"
                    >
                        <Table variant="simple" size="sm">
                            <Thead>
                                <Tr>
                                    <Th
                                    color="black"
                                    fontWeight="bold"
                                    fontSize="md"
                                    textTransform="none"
                                    bg="white"
                                    py={3}
                                    w="120px"
                                    >
                                    {t('Date')}
                                    </Th>
                                    <Th
                                    color="black"
                                    fontWeight="bold"
                                    fontSize="md"
                                    textTransform="none"
                                    bg="white"
                                    py={3}
                                    w="120px"
                                    >
                                    {t('Type')}
                                    </Th>
                                    <Th
                                    color="black"
                                    fontWeight="bold"
                                    fontSize="md"
                                    textTransform="none"
                                    bg="white"
                                    py={3}
                                    w="550px"
                                    >
                                    {t('Title')}
                                    </Th>
                                    <Th
                                    color="black"
                                    fontWeight="bold"
                                    fontSize="md"
                                    textTransform="none"
                                    bg="white"
                                    py={3}
                                    w="180px"
                                    >
                                    {t('Author')}
                                    </Th>
                                    <Th
                                    color="black"
                                    fontWeight="bold"
                                    fontSize="md"
                                    textTransform="none"
                                    bg="white"
                                    py={3}
                                    >
                                    {t('PDF Link')}
                                    </Th>
                                </Tr>
                            </Thead>
                            <Tbody>
                                {filteredReports.map((report, index) => (
                                    <Tr key={index}>
                                        <Td>{convertDateAndTimeNow(report.timestamp)}</Td>
                                        <Td>{report.type || 'N/A'}</Td>
                                        <Td>{report.title || report.fileName}</Td>
                                        <Td>{report.author || t('Unknown')}</Td>
                                        <Td>
                                            <a
                                                href={report.url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                style={{
                                                    color: '#1976d2', // azul estilo enlace
                                                    textDecoration: 'underline',
                                                    fontWeight: 'bold',
                                                    cursor: 'pointer'
                                                }}
                                            >
                                                {t('See report')}
                                            </a>
                                        </Td>
                                    </Tr>
                                ))}
                            </Tbody>
                        </Table>
                    </Box>
                ) : (
                    <Text fontSize="lg" color="white" textAlign="center">
                        {t('No available records')}
                    </Text>
                )}
            </Box>

            {/* --- CARDS RESPONSIVE PARA MÓVIL (BASE -> MD) --- */}
            <VStack spacing={1} display={{ base: 'flex', md: 'none' }}>
                {filteredReports.length > 0 ? (
                    filteredReports.map((report, idx) => (
                        <Box
                            key={idx}
                            p={4}
                            border="2px solid"
                            borderColor="#81e6d9"
                            borderRadius="xl"
                            boxShadow="base"
                            w="100%"
                            bg="white"
                            mb={idx === filteredReports.length - 1 ? 8 : 1} // último con mb=8, resto con mb=1
                        >
                            <Text fontSize="sm"><b>{t('Date')}:</b> {convertDateAndTimeNow(report.timestamp)}</Text>
                            <Text fontSize="sm"><b>{t('Type')}:</b> {report.type || 'N/A'}</Text>
                            <Text fontSize="sm"><b>{t('Title')}:</b> {report.title || report.fileName}</Text>
                            <Text fontSize="sm"><b>{t('Author')}:</b> {report.author || t('Unknown')}</Text>
                            <Text fontSize="sm">
                                <b>{t('PDF Link')}:</b>{' '}
                                <a href={report.url} target="_blank" rel="noopener noreferrer" style={{ color: '#3182ce' }}>
                                    {t('View PDF')}
                                </a>
                            </Text>
                        </Box>
                    ))
                ) : (
                    <Text fontSize="lg" color="white" textAlign="center">
                        {t('No available records')}
                    </Text>
                )}
            </VStack>

            {/* Modal para agregar informe */}
            <Modal isOpen={isOpen} onClose={onClose} size="xl">
                <ModalOverlay />
                <ModalContent mx={{ base: 2, md: 0 }}>
                    <ModalHeader>{t('Add')}</ModalHeader>
                    <ModalCloseButton />
                    <ModalBody>
                        <VStack spacing={4} align="stretch">
                            {/* Marca Temporal */}
                            <HStack>
                                <Text fontWeight="bold">{t('Timestamp')}</Text>
                                <Text>{timestamp}</Text>
                            </HStack>

                            {/* Nombre del Cuidador */}
                            <HStack>
                                <Text fontWeight="bold">{t('Nurse name')}</Text>
                                <Text>{user.name}</Text>
                            </HStack>

                            {/* Tipo de Trabajo */}
                            <VStack align="stretch">
                                <Text fontWeight="bold">{t('Type of task')}</Text>
                                <Select
                                    placeholder={t('Select type of task')}
                                    value={workType ?? ""}
                                    onChange={(e) => setWorkType(e.target.value)}
                                >
                                    <option value="Cuidados">{t('Task')}</option>
                                    <option value="Medicación">{t('Medicine')}</option>
                                    <option value="Toma de Constantes">{t('Taking constants')}</option>
                                    <option value="Fisio">{t('Physiotherapy')}</option>
                                    <option value="Subir archivo">{t('Upload File')}</option>

                                </Select>
                            </VStack>

                            {/* Campos dinámicos según el tipo de trabajo */}
                            {workType === 'Cuidados' && (
                                <VStack align="stretch">
                                    <Text fontWeight="bold">{t('Task name')}</Text>
                                    <Input
                                        placeholder={t('Enter task name')}
                                        value={taskName ?? ""}
                                        onChange={(e) => setTaskName(e.target.value)}
                                    />
                                    <Text fontWeight="bold">{t('Description')}</Text>
                                    <Textarea
                                        placeholder={t('Enter description')}
                                        value={taskDescription ?? ""}
                                        onChange={(e) => setTaskDescription(e.target.value)}
                                    />

                                    <Text fontWeight="bold">{t('Add images')}</Text>
                                    <Input
                                        type="file"
                                        multiple
                                        border="none" 
                                        onChange={(e) => setUploadedFiles(Array.from(e.target.files))}
                                    />
                                </VStack>
                            )}

                            {workType === 'Medicación' && (
                                <VStack align="stretch">
                                    <Text fontWeight="bold">{t('Task name')}</Text>
                                    <Input
                                        placeholder={t('Enter task name')}
                                        value={taskName ?? ""}
                                        onChange={(e) => setTaskName(e.target.value)}
                                    />
                                    <Text fontWeight="bold">{t('Dosed medication')}</Text>
                                    {reminders?.length > 0 ? (
                                        <CheckboxGroup
                                            value={medications ?? ""}
                                            onChange={(selectedValues) => setMedications(selectedValues)}
                                        >
                                            <VStack align="stretch">
                                                {reminders.map((reminder) => (
                                                    <Checkbox key={reminder.reminderId} value={reminder.reminderText ?? ""}>
                                                        {reminder.reminderText} - {parseReminderSetting(reminder.reminderSetting).time} ({parseReminderSetting(reminder.reminderSetting).days.join(', ')})
                                                    </Checkbox>
                                                ))}
                                            </VStack>
                                        </CheckboxGroup>
                                    ) : (
                                        <Text fontSize="lg" color="white" textAlign="center">
                                            {t('No available records')}
                                        </Text>
                                    )}
                                    <Text fontWeight="bold">{t('Remarks')}</Text>
                                    <Textarea
                                        placeholder={t('Enter remarks')}
                                        value={medicationObservations ?? ""}
                                        onChange={(e) => setMedicationObservations(e.target.value)}
                                    />
                                </VStack>
                            )}

                            {workType === 'Toma de Constantes' && (
                                <VStack align="stretch">
                                    <Text fontWeight="bold">{t('Task name')}</Text>
                                    <Input
                                        placeholder={t('Enter task name')}
                                        value={taskName ?? ""}
                                        onChange={(e) => setTaskName(e.target.value)}
                                    />
                                    <Text fontWeight="bold">{t('High tension')}</Text>
                                    <Input
                                        placeholder={t('Enter high tension')}
                                        value={tensionHigh ?? ""}
                                        onChange={(e) => setTensionHigh(e.target.value)}
                                    />
                                    <Text fontWeight="bold">{t('Low tension')}</Text>
                                    <Input
                                        placeholder={t('Enter low tension')}
                                        value={tensionLow ?? ""}
                                        onChange={(e) => setTensionLow(e.target.value)}
                                    />
                                    <Text fontWeight="bold">{t('Temperature')}</Text>
                                    <Input
                                        placeholder={t('Enter temperature')}
                                        value={temperature ?? ""}
                                        onChange={(e) => setTemperature(e.target.value)}
                                    />
                                    <Text fontWeight="bold">{t('Blood oxygen')}</Text>
                                    <Input
                                        placeholder={t('Enter blood oxygen')}
                                        value={oxygen ?? ""}
                                        onChange={(e) => setOxygen(e.target.value)}
                                    />
                                    <Text fontWeight="bold">{t('Sugar')}</Text>
                                    <Input
                                        placeholder={t('Enter sugar')}
                                        value={sugar ?? ""}
                                        onChange={(e) => setSugar(e.target.value)}
                                    />
                                    <Text fontWeight="bold">{t('Deposition')}</Text>
                                    <Input
                                        placeholder={t('Enter deposition')}
                                        value={deposition ?? ""}
                                        onChange={(e) => setDeposition(e.target.value)}
                                    />
                                    <Text fontWeight="bold">{t('Diuresis')}</Text>
                                    <Input
                                        placeholder={t('Enter diuresis')}
                                        value={diuresis ?? ""}
                                        onChange={(e) => setDiuresis(e.target.value)}
                                    />
                                    <Text fontWeight="bold">{t('Remarks')}</Text>
                                    <Textarea
                                        placeholder={t('Enter remarks')}
                                        value={vitalObservations ?? ""}
                                        onChange={(e) => setVitalObservations(e.target.value)}
                                    />
                                </VStack>
                                )}
                                 {workType === 'Fisio' && (
                                <VStack align="stretch">
                                    <Text fontWeight="bold">{t('Task name')}</Text>
                                    <Input
                                        placeholder={t('Enter task name')}
                                        value={taskName ?? ""}
                                        onChange={(e) => setTaskName(e.target.value)}
                                    />
                                    <Text fontWeight="bold">{t('Description')}</Text>
                                    <Textarea
                                        placeholder={t('Enter description')}
                                        value={taskDescription ?? ""}
                                        onChange={(e) => setTaskDescription(e.target.value)}
                                    />

                                    <Text fontWeight="bold">{t('Add images')}</Text>
                                    <Input
                                        type="file"
                                        multiple
                                        border="none" 
                                        onChange={(e) => setUploadedFiles(Array.from(e.target.files))}
                                    />
                                </VStack>
                            )}

                            {workType === 'Subir archivo' && (
                                <VStack align="stretch">
                                    <Text fontWeight="bold">{t('Task name')}</Text>
                                    <Input
                                        placeholder={t('Enter task name')}
                                        value={taskName ?? ""}
                                        onChange={(e) => setTaskName(e.target.value)}
                                    />
                                    <Text fontWeight="bold">{t('Description')}</Text>
                                    <Textarea
                                        placeholder={t('Enter description')}
                                        value={taskDescription ?? ""}
                                        onChange={(e) => setTaskDescription(e.target.value)}
                                    />

                                    <Text fontWeight="bold">{t('Add images')}</Text>
                                    <Input
                                        type="file"
                                        multiple
                                        border="none"  
                                        onChange={(e) => setUploadedFiles(Array.from(e.target.files))}
                                    />
                                </VStack>
                            )}

                        </VStack>
                    </ModalBody>
                    <ModalFooter mt={12}>
                        <Stack direction="row" justify="flex-end" w="100%">
                            <Button onClick={onClose} variant="ghost">
                                {t('Cancel')}
                            </Button>
                            <Button
                                colorScheme="teal"
                                type="submit"
                                onClick={handleSaveReportWithAttachments}
                                isLoading={isLoading}
                                loadingText={t('Saving')}
                            >
                                {t('Save')}
                            </Button>
                        </Stack>
                    </ModalFooter>
                </ModalContent>
            </Modal>
        </Box>
    );
};

