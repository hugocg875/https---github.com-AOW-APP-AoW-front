import { useState, useEffect } from 'react';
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
    List,
    ListItem,
    Checkbox,
    CheckboxGroup,
    Stack,
    Table,
    Thead,
    Tbody,
    Tr,
    Th,
    Td,
    Flex,
    FormControl,
    FormLabel
} from '@chakra-ui/react';
import { uploadPatientReport, getReports } from '../../../../../services/PatientServices';
import { parseReminderSetting } from '../../../../../utils/ParseReminderSetting';
import html2pdf from 'html2pdf.js';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';

export const DataReportsPatientProfile = ({ patient, reminders }) => {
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
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [filteredReports, setFilteredReports] = useState([]);



    useEffect(() => {
    if (!startDate && !endDate) {
        setFilteredReports(reportList);
        return;
    }

    const start = startDate ? new Date(startDate) : new Date('2000-01-01');
    const end = endDate ? new Date(endDate) : new Date();

    const filtered = reportList.filter(report => {
        if (!report.timestamp) return false;
        const reportDate = new Date(report.timestamp);
        return reportDate >= start && reportDate <= end;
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
        const fetchReports = async () => {
            try {
                const reports = await getReports(patient.dni); // ✅ FIX

                const sortedReports = reports.sort((a, b) => {
                    const dateA = new Date(a.timestamp);
                    const dateB = new Date(b.timestamp);
                    return dateB - dateA;
                });

                setReportList(sortedReports);
            } catch (error) {
                console.error('Error al cargar los informes:', error);
            }
        };

        fetchReports();
    }, [patient.dni]);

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
                    <p><strong>Nombre de la Tarea:</strong> ${taskName}</p>
                    ${workType === 'Tarea' ? `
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
                title: taskName || `Informe de ${workType}`,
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

            const isDateInRange = (fileDateStr) => {
            const fileDate = new Date(fileDateStr);
            const start = startDate ? new Date(startDate) : new Date('2000-01-01');
            const end = endDate ? new Date(endDate) : new Date();
            return fileDate >= start && fileDate <= end;
        };


            const newFilteredReports = sortedReports.filter(report => {
                const reportDateStr = extractDateFromFilename(report.fileName);
                if (!reportDateStr) return false;
                return isDateInRange(reportDateStr);
            });

            console.log("🧾 Informes filtrados por fecha:", newFilteredReports);

            setFilteredReports(newFilteredReports);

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
        <Box w='100%' spacing={4} px={{ base: 4, md: 6 }}>
            <Flex direction="column" align="center" w="100%">
                <FormControl textAlign="center" w={{ base: '100%', md: '50%' }}>
                    <FormLabel fontWeight="normal" w="100%" mb={1}>
                    <Text as="span" fontWeight="bold" fontSize={{ base: 'sm', md: 'md' }}>
                        {t('Select date range')}
                    </Text>{' '}
                    <Text as="span" fontSize={{ base: 'xs', md: 'md' }}>
                        {t('Reports data date')}
                    </Text>
                    </FormLabel>
                    <Flex gap={4} w="100%" justify="center" direction={{ base: 'column', md: 'row' }}>
                        <Input
                            type="date"
                            max={new Date().toISOString().split('T')[0]}
                            value={startDate}
                            onChange={(e) => setStartDate(e.target.value)}
                        />
                        <Input
                            type="date"
                            max={new Date().toISOString().split('T')[0]}
                            value={endDate}
                            onChange={(e) => setEndDate(e.target.value)}
                        />
                    </Flex>
                </FormControl>
            </Flex>




            <Text fontSize="lg" fontWeight="bold" mb={4}>
                {t('Patient records')}
            </Text>
            <Button
                colorScheme="green"
                onClick={() => {
                    resetForm(); // Resetea los campos del formulario
                    onOpen(); // Abre el modal
                }}
                mb={4}
            >
                {t('Add record')}
            </Button>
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
                            <Td>{report.author || t('Unknown')}</Td> {/* ✅ NUEVA COLUMNA */}
                        </Tr>
                    ))}
                </Tbody>
            </Table>

            ) : (
                <Text>{t('No available records')}</Text>
            )}

            {/* Modal para agregar informe */}
            <Modal isOpen={isOpen} onClose={onClose} size="xl">
                <ModalOverlay />
                <ModalContent>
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
                                    value={workType}
                                    onChange={(e) => setWorkType(e.target.value)}
                                >
                                    <option value="Tarea">{t('Task')}</option>
                                    <option value="Medicación">{t('Medicine')}</option>
                                    <option value="Toma de Constantes">{t('Taking constants')}</option>
                                    <option value="Fisio">{t('fisiotherapy')}</option>
                                </Select>
                            </VStack>

                            {/* Campos dinámicos según el tipo de trabajo */}
                            {workType === 'Tarea' && (
                                <VStack align="stretch">
                                    <Text fontWeight="bold">{t('Task name')}</Text>
                                    <Input
                                        placeholder={t('Enter task name')}
                                        value={taskName}
                                        onChange={(e) => setTaskName(e.target.value)}
                                    />
                                    <Text fontWeight="bold">{t('Description')}</Text>
                                    <Textarea
                                        placeholder={t('Enter description')}
                                        value={taskDescription}
                                        onChange={(e) => setTaskDescription(e.target.value)}
                                    />
                                </VStack>
                            )}

                            {workType === 'Medicación' && (
                                <VStack align="stretch">
                                    <Text fontWeight="bold">{t('Task name')}</Text>
                                    <Input
                                        placeholder={t('Enter task name')}
                                        value={taskName}
                                        onChange={(e) => setTaskName(e.target.value)}
                                    />
                                    <Text fontWeight="bold">{t('Dosed medication')}</Text>
                                    {reminders.length > 0 ? (
                                        <CheckboxGroup
                                            value={medications}
                                            onChange={(selectedValues) => setMedications(selectedValues)}
                                        >
                                            <VStack align="stretch">
                                                {reminders.map((reminder) => (
                                                    <Checkbox key={reminder.reminderId} value={reminder.reminderText}>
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
                                        value={medicationObservations}
                                        onChange={(e) => setMedicationObservations(e.target.value)}
                                    />
                                </VStack>
                            )}

                            {workType === 'Toma de Constantes' && (
                                <VStack align="stretch">
                                    <Text fontWeight="bold">{t('Task name')}</Text>
                                    <Input
                                        placeholder={t('Enter task name')}
                                        value={taskName}
                                        onChange={(e) => setTaskName(e.target.value)}
                                    />
                                    <Text fontWeight="bold">{t('High tension')}</Text>
                                    <Input
                                        placeholder={t('Enter high tension')}
                                        value={tensionHigh}
                                        onChange={(e) => setTensionHigh(e.target.value)}
                                    />
                                    <Text fontWeight="bold">{t('Low tension')}</Text>
                                    <Input
                                        placeholder={t('Enter low tension')}
                                        value={tensionLow}
                                        onChange={(e) => setTensionLow(e.target.value)}
                                    />
                                    <Text fontWeight="bold">{t('Temperature')}</Text>
                                    <Input
                                        placeholder={t('Enter temperature')}
                                        value={temperature}
                                        onChange={(e) => setTemperature(e.target.value)}
                                    />
                                    <Text fontWeight="bold">{t('Blood oxygen')}</Text>
                                    <Input
                                        placeholder={t('Enter blood oxygen')}
                                        value={oxygen}
                                        onChange={(e) => setOxygen(e.target.value)}
                                    />
                                    <Text fontWeight="bold">{t('Sugar')}</Text>
                                    <Input
                                        placeholder={t('Enter sugar')}
                                        value={sugar}
                                        onChange={(e) => setSugar(e.target.value)}
                                    />
                                    <Text fontWeight="bold">{t('Deposition')}</Text>
                                    <Input
                                        placeholder={t('Enter deposition')}
                                        value={deposition}
                                        onChange={(e) => setDeposition(e.target.value)}
                                    />
                                    <Text fontWeight="bold">{t('Diuresis')}</Text>
                                    <Input
                                        placeholder={t('Enter diuresis')}
                                        value={diuresis}
                                        onChange={(e) => setDiuresis(e.target.value)}
                                    />
                                    <Text fontWeight="bold">{t('Remarks')}</Text>
                                    <Textarea
                                        placeholder={t('Enter remarks')}
                                        value={vitalObservations}
                                        onChange={(e) => setVitalObservations(e.target.value)}
                                    />
                                </VStack>
                                )}
                                 {workType === 'Fisio' && (
                                <VStack align="stretch">
                                    <Text fontWeight="bold">{t('Task name')}</Text>
                                    <Input
                                        placeholder={t('Enter task name')}
                                        value={taskName}
                                        onChange={(e) => setTaskName(e.target.value)}
                                    />
                                    <Text fontWeight="bold">{t('Description')}</Text>
                                    <Textarea
                                        placeholder={t('Enter description')}
                                        value={taskDescription}
                                        onChange={(e) => setTaskDescription(e.target.value)}
                                    />
                                </VStack>
                            )}


                            {/* Campo de carga de imágenes */}
                            <VStack align="stretch">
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
                            </VStack>
                        </VStack>
                    </ModalBody>
                    <ModalFooter mt={12}>
                        <Button
                            colorScheme="green"
                            mr={3}
                            onClick={handleSaveReport}
                            isLoading={isLoading} // Muestra el spinner mientras se guarda
                            loadingText={t('Saving')}
                        >
                            {t('Save')}
                        </Button>
                        <Button
                            bg="red"
                            color="white"
                            _hover={{
                                bg: 'gray.600',
                                color: 'white',
                            }}
                            onClick={onClose}>
                            {t('Cancel')}
                        </Button>
                    </ModalFooter>
                </ModalContent>
            </Modal>
        </Box>
    );
};