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
    FormLabel,
    FormControl
} from '@chakra-ui/react';
import { uploadPatientReport, getReports, uploadCustomPatientFile } from '../../../../../services/PatientServices';
import { parseReminderSetting } from '../../../../../utils/ParseReminderSetting';
import html2pdf from 'html2pdf.js';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';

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
    const [images, setImages] = useState([]); // Estado para almacenar las imágenes
    const [isLoading, setIsLoading] = useState(false); // Estado para controlar el spinner
    const [filteredReports, setFilteredReports] = useState([]);
    const [uploadedFiles, setUploadedFiles] = useState([]);
    const [startDate, setStartDate] = useState(getDefaultStartDate());
    const [endDate, setEndDate] = useState(getDefaultEndDate());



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
            if (!report.timestamp) return false;
            const reportDate = new Date(report.timestamp);
            return reportDate >= start && reportDate < end;
        });

        setFilteredReports(filtered);
    }, [startDate, endDate, reportList]);


    // Generar marca temporal automáticamente
    useEffect(() => {
        const now = new Date();
        const formattedTimestamp = now.toISOString().replace('T', ' ').split('.')[0];
        setTimestamp(formattedTimestamp);
    }, []);

    useEffect(() => {
        // Cargar informes tanto al montar como cuando isReload cambia a true
        const fetchReports = async () => {
            try {
                const reports = await getReports(patient.dni);
                const sortedReports = reports.sort((a, b) => {
                    const dateA = new Date(a.timestamp);
                    const dateB = new Date(b.timestamp);
                    return dateB - dateA;
                });
                setReportList(sortedReports);
                setIsReload(false); // Resetea el flag en el padre SOLO si estaba en true
            } catch (error) {
                console.error('Error al recargar los informes:', error);
            }
        };
        // Si isReload está en true o es la primera vez (lista vacía)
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
                <div style="padding: 20px; font-family: Arial, sans-serif; font-size: 12px; line-height: 1.5; word-wrap: break-word;">
                    <h1 style="text-align: center;">Informe del Paciente</h1>
                    <p><strong>Fecha y hora:</strong> ${timestamp}</p>
                    <p><strong>Nombre del Cuidador:</strong> ${user.name}</p>
                    <p><strong>Tipo de Trabajo:</strong> ${workType}</p>
                    ${workType === 'Cuidados' || workType === 'Fisio' ||  workType === 'Subir archivo'? `
                        <p><strong>Nombre de la Tarea:</strong> ${taskName}</p>
                        <p><strong>Descripción:</strong> ${taskDescription.replace(/\n/g, '<br>')}</p>
                    ` : ''}
                    ${workType === 'Medicación' ? `
                        <p><strong>Medicamentos Dosificados:</strong></p>
                        <ul>
                            ${medications.map((med) => `<li>${med}</li>`).join('')}
                        </ul>
                        <p><strong>Observaciones:</strong> ${medicationObservations.replace(/\n/g, '<br>')}</p>
                    ` : ''}
                    ${workType === 'Toma de Constantes' ? `
                        <p><strong>Tensión Alta:</strong> ${tensionHigh}</p>
                        <p><strong>Tensión Baja:</strong> ${tensionLow}</p>
                        <p><strong>Temperatura:</strong> ${temperature}</p>
                        <p><strong>Oxígeno en Sangre:</strong> ${oxygen}</p>
                        <p><strong>Azúcar:</strong> ${sugar}</p>
                        <p><strong>Deposición:</strong> ${deposition}</p>
                        <p><strong>Diuresis:</strong> ${diuresis}</p>
                        <p><strong>Observaciones:</strong> ${vitalObservations.replace(/\n/g, '<br>')}</p>
                    ` : ''}
                    <p><strong>Imágenes:</strong></p>
                    <div style="margin-bottom: 20px;">
                        ${images.map((image) => `
                            <div style="page-break-inside: avoid; margin-bottom: 20px; text-align: center;">
                                <img src="${image}" style="max-width: 100%; max-height: 500px; display: block; margin: 0 auto;" />
                            </div>
                        `).join('')}
                    </div>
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

            toast({
                title: 'Éxito',
                description: 'El informe se ha subido correctamente.',
                status: 'success',
                duration: 5000,
                isClosable: true,
            });

            // Actualizar la lista de informes
            const updatedReports = await getReports(patient.dni); // ✅ ya es un array

            // Ordenar los informes por la fecha en el nombre del archivo
            const sortedReports = updatedReports.sort((a, b) => {
                const extractDate = (fileName) => {
                    const match = fileName.match(/Nursing_Record_(\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2})/);
                    return match ? new Date(match[1]) : new Date(0);
                };

                const dateA = extractDate(a.fileName);
                const dateB = extractDate(b.fileName);

                return dateB - dateA; // Orden descendente
            });

            setReportList(sortedReports); // Actualiza el estado con los informes ordenados
            console.log("📦 Informes ordenados:", sortedReports);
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
    const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'];
    
    const getFileExtension = (fileName) => {
        return fileName?.split('.').pop().toLowerCase();
    };

    try {
        const uploadedUrls = [];
        if ((workType === 'Subir archivo') && (!uploadedFiles || uploadedFiles.length === 0)) {
            toast({
                title: 'Error',
                description: 'No hay archivos adjuntos para subir.',
                status: 'error',
                duration: 5000,
                isClosable: true,
            });
           setIsLoading(false);
           return;
        }
        const tempImages = [];
        

        if (uploadedFiles && uploadedFiles.length > 0) {
        // 1. Subir todos los archivos adicionales (imágenes, videos, PDFs, etc.)
        for (const file of uploadedFiles) {
            const formData = new FormData();
            formData.append('file', file);
            formData.append('dni', patient.dni);
            formData.append('type', workType);
            formData.append('title', file.name);
            formData.append('timestamp', timestamp);

            const result = await uploadCustomPatientFile(patient.dni, file, {
                type: workType,
                title: file.name,
                timestamp,
            });

            // Guardar URLs de los archivos subidos
            if (imageExtensions.includes(getFileExtension(file.name))) {
                const tempUrl = URL.createObjectURL(file);
                tempImages.push(tempUrl); // ✅ se usará para insertar en el PDF
            }

            uploadedUrls.push({
                name: file.name,
                type: file.type,
                url: result.url, // asegúrate de que `uploadCustomPatientFile` devuelva esto
            });

            
        }
    }

        // 2. Generar contenido HTML del informe
        const reportContent = `
    <div style="padding: 20px; font-family: Arial, sans-serif; font-size: 12px; line-height: 1.5; word-wrap: break-word;">
        <h1 style="text-align: center;">Informe del Paciente</h1>
        <p><strong>Fecha y hora:</strong> ${timestamp}</p>
        <p><strong>Nombre del Cuidador:</strong> ${user.name}</p>
        <p><strong>Tipo de Trabajo:</strong> ${workType}</p>

        ${['Cuidados', 'Fisio', 'Subir archivo'].includes(workType) ? `
            <p><strong>Nombre de la Tarea:</strong> ${taskName}</p>
            <p><strong>Descripción:</strong> ${taskDescription?.replace(/\n/g, '<br>')}</p>
        ` : ''}

        ${workType === 'Medicación' ? `
            <p><strong>Medicamentos Dosificados:</strong></p>
            <ul>
                ${medications.map((med) => `<li>${med}</li>`).join('')}
            </ul>
            <p><strong>Observaciones:</strong> ${medicationObservations?.replace(/\n/g, '<br>')}</p>
        ` : ''}

        ${workType === 'Toma de Constantes' ? `
            <p><strong>Tensión Alta:</strong> ${tensionHigh}</p>
            <p><strong>Tensión Baja:</strong> ${tensionLow}</p>
            <p><strong>Temperatura:</strong> ${temperature}</p>
            <p><strong>Oxígeno en Sangre:</strong> ${oxygen}</p>
            <p><strong>Azúcar:</strong> ${sugar}</p>
            <p><strong>Deposición:</strong> ${deposition}</p>
            <p><strong>Diuresis:</strong> ${diuresis}</p>
            <p><strong>Observaciones:</strong> ${vitalObservations?.replace(/\n/g, '<br>')}</p>
        ` : ''}
        
        ${['Subir archivo', 'Cuidados', 'Fisio'].includes(workType) ? `
    <p><strong>Imágenes adjuntas:</strong></p>
    <div style="margin-bottom: 20px;">
        ${tempImages.map((image) => `
            <div style="page-break-inside: avoid; margin-bottom: 20px; text-align: center;">
                <img src="${image}" style="max-width: 100%; max-height: 500px; display: block; margin: 0 auto;" />
            </div>
        `).join('')}
    </div>

    <p><strong>Otros archivos adjuntos:</strong></p>
    <div style="margin-bottom: 20px;">
        ${uploadedUrls.map(file => {
            if (!imageExtensions.includes(getFileExtension(file.name))) {
                return `
                    <div style="margin-bottom: 10px;">
                        <p><a href="${file.url}" target="_blank">${file.name}</a></p>
                    </div>
                `;
            }
            return '';
        }).join('')}
    </div>
` : ''}

    </div>
`;
  
        // 3. Crear PDF
        const opt = {
            margin: 10,
            filename: `Nursing_Record_${new Date().toISOString().replace(/[:.]/g, '-').split('.')[0]}.pdf`,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2, useCORS: true },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
        };
        const pdfBlob = await html2pdf().from(reportContent).set(opt).outputPdf('blob');
        const file = new File([pdfBlob], opt.filename, { type: 'application/pdf' });

        // 4. Subir PDF
        await uploadPatientReport(patient.dni, file, {
            type: workType,
            title: workType === 'Cuidados' ? taskName : `Informe de ${workType}`,
            timestamp,
        });

        toast({
            title: 'Éxito',
            description: 'Informe y archivos subidos correctamente.',
            status: 'success',
            duration: 5000,
            isClosable: true,
        });

        // AVISA AL PADRE para recargar:
        if (typeof setIsReload === 'function') setIsReload(true);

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
        setImages([]); // Resetea las imágenes
    };

    const handleImageUpload = (event) => {
        const files = Array.from(event.target.files); // Convierte FileList a un array
        const imageUrls = files.map((file) => URL.createObjectURL(file)); // Genera URLs temporales
        setImages((prevImages) => [...prevImages, ...imageUrls]); // Agrega las nuevas imágenes al estado
    };

    // console.log("Reminders:", patient?.reminders);
    return (
        <Box>
            {/* Filtros por fecha y botón añadir registro (igual que tu código) */}
            <Box>
                <HStack justifyContent="space-between" alignItems="center" mb={1}>
                    <Heading size="md">{t('Patient records')}</Heading>
                    <Button
                        leftIcon={<FaPlus />}
                        colorScheme="green"
                        size="sm"
                        onClick={() => {
                            resetForm();
                            onOpen();
                        }}
                    >
                        {t('Add record')}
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
                    px={{ base: 4, md: 6 }}
                    mt={0}
                    mb={6}
                >
                    <FormControl w="170px" minW="120px" maxW="210px">
                        <FormLabel htmlFor="startDate" fontWeight="normal" mb={1}>
                            <Text as="span" fontWeight="bold" fontSize={{ base: 'sm', md: 'md' }}>
                                {t('Start date')}
                            </Text>
                        </FormLabel>
                        <Input
                            id="startDate"
                            name="startDate"
                            type="date"
                            value={startDate ?? ""}
                            max={endDate}
                            onChange={(e) => setStartDate(e.target.value)}
                        />
                    </FormControl>
                    <FormControl w="170px" minW="120px" maxW="210px">
                        <FormLabel htmlFor="endDate" fontWeight="normal" mb={1}>
                            <Text as="span" fontWeight="bold" fontSize={{ base: 'sm', md: 'md' }}>
                                {t('End date')}
                            </Text>
                        </FormLabel>
                        <Input
                            id="endDate"
                            name="endDate"
                            type="date"
                            value={endDate ?? ""}
                            min={startDate}
                            max={new Date().toISOString().split('T')[0]}
                            onChange={(e) => setEndDate(e.target.value)}
                        />
                    </FormControl>
                </Flex>
            </Box>

            {/* --- TABLA DESKTOP (MD+) --- */}
            <Box display={{ base: 'none', md: 'block' }}>
                {filteredReports.length > 0 ? (
                    <Table variant="simple" size="sm">
                        <Thead>
                            <Tr>
                                <Th>{t('Date')}</Th>
                                <Th>{t('Type')}</Th>
                                <Th>{t('Title')}</Th>
                                <Th>{t('PDF Link')}</Th>
                                <Th>{t('Author')}</Th>
                            </Tr>
                        </Thead>
                        <Tbody>
                            {filteredReports.map((report, index) => (
                                <Tr key={index}>
                                    <Td>{report.timestamp ? new Date(report.timestamp).toLocaleString() : 'N/A'}</Td>
                                    <Td>{report.type || 'N/A'}</Td>
                                    <Td>{report.title || report.fileName}</Td>
                                    <Td>
                                        <a href={report.url} target="_blank" rel="noopener noreferrer">
                                            {t('View PDF')}
                                        </a>
                                    </Td>
                                    <Td>{report.author || t('Unknown')}</Td>
                                </Tr>
                            ))}
                        </Tbody>
                    </Table>
                ) : (
                    <Text>{t('No available records')}</Text>
                )}
            </Box>

            {/* --- CARDS RESPONSIVE PARA MÓVIL (BASE -> MD) --- */}
            <VStack spacing={4} display={{ base: 'flex', md: 'none' }}>
                {filteredReports.length > 0 ? (
                    filteredReports.map((report, idx) => (
                        <Box
                            key={idx}
                            p={4}
                            borderWidth="1px"
                            borderRadius="lg"
                            boxShadow="md"
                            w="100%"
                            bg="white"
                            mb={idx === filteredReports.length - 1 ? 6 : 0}
                        >
                            <Text fontSize="sm"><b>{t('Date')}:</b> {report.timestamp ? new Date(report.timestamp).toLocaleString() : 'N/A'}</Text>
                            <Text fontSize="sm"><b>{t('Type')}:</b> {report.type || 'N/A'}</Text>
                            <Text fontSize="sm"><b>{t('Title')}:</b> {report.title || report.fileName}</Text>
                            <Text fontSize="sm">
                                <b>{t('PDF Link')}:</b>{' '}
                                <a href={report.url} target="_blank" rel="noopener noreferrer" style={{ color: '#3182ce' }}>
                                    {t('View PDF')}
                                </a>
                            </Text>
                            <Text fontSize="sm"><b>{t('Author')}:</b> {report.author || t('Unknown')}</Text>
                        </Box>
                    ))
                ) : (
                    <Text>{t('No available records')}</Text>
                )}
            </VStack>

            {/* Modal para agregar informe */}
            <Modal isOpen={isOpen} onClose={onClose} size="xl">
                <ModalOverlay />
                <ModalContent mx={{ base: 2, md: 0 }}>
                    <ModalHeader>{t('Add record')}</ModalHeader>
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
                                    {reminders.length > 0 ? (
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
                                        <Text>{t('No available reminders')}</Text>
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
                                        onChange={(e) => setUploadedFiles(Array.from(e.target.files))}
                                    />
                                </VStack>
                            )}

                            {/* Campo de carga de imágenes */}
                            { /* <VStack align="stretch">
                                <Text fontWeight="bold">{t('Add images')}</Text>
                                <Input
                                    type="file"
                                    accept="image/*"
                                    multiple
                                    onChange={handleImageUpload}
                                />
                                <VStack align="stretch">
                                    {images.map((image, index) => (
                                        <Box key={index} borderWidth="1px" borderRadius="md" p={2}>
                                            <img src={image} alt={`Imagen ${index + 1}`} style={{ maxWidth: '100%' }} />
                                        </Box>
                                    ))}
                                </VStack>
                            </VStack> */ }
                        </VStack>
                    </ModalBody>
                    <ModalFooter mt={12}>
                        <Stack direction="row" justify="flex-end" w="100%">
                            <Button onClick={onClose} variant="ghost">
                                {t('Cancel')}
                            </Button>
                            <Button
                                colorScheme="green"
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

