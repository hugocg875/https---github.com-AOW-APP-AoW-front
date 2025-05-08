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

    // Generar marca temporal automáticamente
    useEffect(() => {
        const now = new Date();
        const formattedTimestamp = now.toISOString().replace('T', ' ').split('.')[0];
        setTimestamp(formattedTimestamp);
    }, []);

    useEffect(() => {
        const fetchReports = async () => {
            try {
                const response = await getReports(patient.dni);

                // Ordenar los informes por la fecha en el nombre del archivo
                const sortedReports = response.sort((a, b) => {
                    const extractDate = (fileName) => {
                        // Extraer la fecha del nombre del archivo después de "Nursing_Record_"
                        const match = fileName.match(/Nursing_Record_(\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2})/);
                        if (match) {
                            // Ajustar el formato de la fecha para que sea compatible con el constructor de Date
                            const dateStr = match[1].replace(/-/g, ':').replace('T', ' ').replace(/:(\d{2}):/, '-$1-');
                            // console.log(`Extracted date from ${fileName}:`, dateStr); // Depuración
                            return new Date(dateStr);
                        }
                        return new Date(0); // Fecha predeterminada si no se encuentra una fecha válida
                    };

                    const dateA = extractDate(a.fileName);
                    const dateB = extractDate(b.fileName);

                   // console.log(`Comparing dates:`, { dateA, dateB }); // Depuración

                    return dateB - dateA; // Orden descendente
                });

                // console.log('Sorted reports:', sortedReports); // Depuración

                setReportList(sortedReports); // Actualiza el estado con los informes ordenados
            } catch (error) {
                // console.error("Error al obtener los informes:", error);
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
                    ${workType === 'Tarea' ? `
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
            await uploadPatientReport(patient.dni, file);

            toast({
                title: 'Éxito',
                description: 'El informe se ha subido correctamente.',
                status: 'success',
                duration: 5000,
                isClosable: true,
            });

            // Actualizar la lista de informes
            const updatedReports = await getReports(patient.dni);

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

    return (
        <Box>
            <Text fontSize="lg" fontWeight="bold" mb={4}>
                Informes del Paciente
            </Text>
            <Button
                colorScheme="green"
                onClick={() => {
                    resetForm(); // Resetea los campos del formulario
                    onOpen(); // Abre el modal
                }}
                mb={4}
            >
                Agregar Informe
            </Button>
            {reportList && reportList.length > 0 ? (
                reportList.map((report, index) => (
                    <Box key={index} p={4} borderWidth="1px" borderRadius="md" mb={4}>
                        <Text fontWeight="bold">
                            <a
                                href={report.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{ color: 'blue', textDecoration: 'underline' }}
                            >
                                {report.fileName}
                            </a>
                        </Text>
                    </Box>
                ))
            ) : (
                <Text>No hay informes disponibles.</Text>
            )}

            {/* Modal para agregar informe */}
            <Modal isOpen={isOpen} onClose={onClose} size="xl">
                <ModalOverlay />
                <ModalContent>
                    <ModalHeader>Agregar Nuevo Informe</ModalHeader>
                    <ModalCloseButton />
                    <ModalBody>
                        <VStack spacing={4} align="stretch">
                            {/* Marca Temporal */}
                            <HStack>
                                <Text fontWeight="bold">Marca Temporal:</Text>
                                <Text>{timestamp}</Text>
                            </HStack>

                            {/* Nombre del Cuidador */}
                            <HStack>
                                <Text fontWeight="bold">Nombre del Cuidador:</Text>
                                <Text>{user.name}</Text>
                            </HStack>

                            {/* Tipo de Trabajo */}
                            <VStack align="stretch">
                                <Text fontWeight="bold">Tipo de Trabajo:</Text>
                                <Select
                                    placeholder="Selecciona el tipo de trabajo"
                                    value={workType}
                                    onChange={(e) => setWorkType(e.target.value)}
                                >
                                    <option value="Tarea">Tarea</option>
                                    <option value="Medicación">Medicación</option>
                                    <option value="Toma de Constantes">Toma de Constantes</option>
                                </Select>
                            </VStack>

                            {/* Campos dinámicos según el tipo de trabajo */}
                            {workType === 'Tarea' && (
                                <VStack align="stretch">
                                    <Text fontWeight="bold">Nombre de la Tarea:</Text>
                                    <Input
                                        placeholder="Introduce el nombre de la tarea"
                                        value={taskName}
                                        onChange={(e) => setTaskName(e.target.value)}
                                    />
                                    <Text fontWeight="bold">Descripción:</Text>
                                    <Textarea
                                        placeholder="Introduce la descripción"
                                        value={taskDescription}
                                        onChange={(e) => setTaskDescription(e.target.value)}
                                    />
                                </VStack>
                            )}

                            {workType === 'Medicación' && (
                                <VStack align="stretch">
                                    <Text fontWeight="bold">Medicamentos Dosificados:</Text>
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
                                        <Text>No hay recordatorios disponibles.</Text>
                                    )}
                                    <Text fontWeight="bold">Observaciones:</Text>
                                    <Textarea
                                        placeholder="Introduce observaciones"
                                        value={medicationObservations}
                                        onChange={(e) => setMedicationObservations(e.target.value)}
                                    />
                                </VStack>
                            )}

                            {workType === 'Toma de Constantes' && (
                                <VStack align="stretch">
                                    <Text fontWeight="bold">Tensión Alta:</Text>
                                    <Input
                                        placeholder="Introduce la tensión alta"
                                        value={tensionHigh}
                                        onChange={(e) => setTensionHigh(e.target.value)}
                                    />
                                    <Text fontWeight="bold">Tensión Baja:</Text>
                                    <Input
                                        placeholder="Introduce la tensión baja"
                                        value={tensionLow}
                                        onChange={(e) => setTensionLow(e.target.value)}
                                    />
                                    <Text fontWeight="bold">Temperatura:</Text>
                                    <Input
                                        placeholder="Introduce la temperatura"
                                        value={temperature}
                                        onChange={(e) => setTemperature(e.target.value)}
                                    />
                                    <Text fontWeight="bold">Oxígeno en Sangre:</Text>
                                    <Input
                                        placeholder="Introduce el oxígeno en sangre"
                                        value={oxygen}
                                        onChange={(e) => setOxygen(e.target.value)}
                                    />
                                    <Text fontWeight="bold">Azúcar:</Text>
                                    <Input
                                        placeholder="Introduce el nivel de azúcar"
                                        value={sugar}
                                        onChange={(e) => setSugar(e.target.value)}
                                    />
                                    <Text fontWeight="bold">Deposición:</Text>
                                    <Input
                                        placeholder="Introduce la deposición"
                                        value={deposition}
                                        onChange={(e) => setDeposition(e.target.value)}
                                    />
                                    <Text fontWeight="bold">Diuresis:</Text>
                                    <Input
                                        placeholder="Introduce la diuresis"
                                        value={diuresis}
                                        onChange={(e) => setDiuresis(e.target.value)}
                                    />
                                    <Text fontWeight="bold">Observaciones:</Text>
                                    <Textarea
                                        placeholder="Introduce observaciones"
                                        value={vitalObservations}
                                        onChange={(e) => setVitalObservations(e.target.value)}
                                    />
                                </VStack>
                            )}

                            {/* Campo de carga de imágenes */}
                            <VStack align="stretch">
                                <Text fontWeight="bold">Agregar Imágenes:</Text>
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
                            loadingText="Guardando"
                        >
                            Guardar
                        </Button>
                        <Button
                            bg="red"
                            color="white"
                            _hover={{
                                bg: 'gray.600',
                                color: 'white',
                            }}
                            onClick={onClose}>
                            Cancelar
                        </Button>
                    </ModalFooter>
                </ModalContent>
            </Modal>
        </Box>
    );
};