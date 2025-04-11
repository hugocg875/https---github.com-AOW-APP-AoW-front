import React, { useState, useEffect } from 'react';
import {
    Box,
    Text,
    Button,
    Modal,
    ModalOverlay,
    ModalContent,
    ModalHeader,
    ModalFooter,
    ModalBody,
    ModalCloseButton,
    useDisclosure,
    useToast,
} from '@chakra-ui/react';
import { uploadPatientReport, getReports } from '../../../../../services/PatientServices';
import 'react-quill/dist/quill.snow.css'; // Importar estilos de react-quill
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import ReactQuill from 'react-quill';
import html2pdf from 'html2pdf.js';

export const DataReportsPatientProfile = ({ patient }) => {
    const { isOpen, onOpen, onClose } = useDisclosure();
    const [content, setContent] = useState(''); // Contenido del editor
    const [reportList, setReportList] = useState([]);
    const toast = useToast();

    useEffect(() => {
        const fetchReports = async () => {
            try {
                const response = await getReports(patient.dni);
                setReportList(response); // Lista de informes con fileName y URL
            } catch (error) {
                console.error("Error al obtener los informes:", error);
            }
        };

        fetchReports();
    }, [patient.dni]);

    const handleSaveReport = async () => {
        if (!content || content.trim() === '') {
            toast({
                title: 'Error',
                description: 'El contenido del informe no puede estar vacío.',
                status: 'error',
                duration: 5000,
                isClosable: true,
            });
            return;
        }

        try {
            // Crear un elemento temporal para renderizar el contenido
            const tempElement = document.createElement('div');
            tempElement.innerHTML = content;
            tempElement.className = 'ql-editor';

            const quillStyles = document.createElement('style');
            quillStyles.textContent = `
    .ql-editor h1 { font-size: 2em; }
    .ql-editor h2 { font-size: 1.5em; }
    .ql-editor h3 { font-size: 1.17em; }
    .ql-editor h4 { font-size: 1em; }
    .ql-editor h5 { font-size: 0.83em; }
    .ql-editor h6 { font-size: 0.67em; }
    .ql-editor p { margin-bottom: 1em; }
    .ql-editor ul, .ql-editor ol { padding-left: 2em; margin-bottom: 1em; }
    .ql-editor img { max-width: 100%; height: auto; }
`;
            tempElement.appendChild(quillStyles);

            document.body.appendChild(tempElement);

            // Configuración para html2pdf
            const opt = {
                margin: 10,
                filename: `informe_${new Date().toISOString().replace(/[:.]/g, '-')}.pdf`,
                image: { type: 'jpeg', quality: 0.98 },
                html2canvas: { scale: 2, useCORS: true },
                jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
            };

            // Generar el PDF
            const pdfBlob = await html2pdf().from(tempElement).set(opt).outputPdf('blob');

            // Eliminar el elemento temporal
            document.body.removeChild(tempElement);

            // Crear el archivo
            const file = new File([pdfBlob], opt.filename, { type: 'application/pdf' });

            // Subir el informe
            await uploadPatientReport(patient.dni, file);
            toast({
                title: 'Éxito',
                description: 'El informe se ha subido correctamente.',
                status: 'success',
                duration: 5000,
                isClosable: true,
            });
            setContent('');
            onClose();

            // Actualizar la lista de informes
            const updatedReports = await getReports(patient.dni);
            setReportList(updatedReports);
        } catch (error) {
            console.error('Error al guardar el informe:', error);
            toast({
                title: 'Error',
                description: 'No se pudo guardar el informe.',
                status: 'error',
                duration: 5000,
                isClosable: true,
            });
        }
    };

    return (
        <Box>
            <Text fontSize="lg" fontWeight="bold" mb={4}>
                Informes del Paciente
            </Text>
            <Button colorScheme="green" onClick={onOpen} mb={4}>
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
                    <ModalBody
                    >
                        <ReactQuill
                            theme="snow"
                            value={content}
                            onChange={setContent}
                            placeholder="Escribe el contenido del informe aquí..."
                            style={{ height: '300px' }}
                            modules={{
                                toolbar: [
                                    [{ 'header': [1, 2, 3, 4, 5, 6, false] }],
                                    ['bold', 'italic', 'underline', 'strike'],
                                    [{ 'list': 'ordered' }, { 'list': 'bullet' }],
                                    ['link', 'image'],
                                    ['clean']
                                ],
                            }}
                        />
                    </ModalBody>
                    <ModalFooter mt={10}>
                        <Button colorScheme="green" mr={3} onClick={handleSaveReport}>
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