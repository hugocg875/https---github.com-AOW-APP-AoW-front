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
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import 'react-quill/dist/quill.snow.css'; // Importar estilos de react-quill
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
        /* 
        try {
            // Obtener la fecha actual en formato YYYY-MM-DD
            const today = new Date();
            const formattedDate = today.toISOString().replace(/[:.]/g, '-').slice(0, 19); // Ejemplo: 2025-04-10-15-30-45
            const fileName = `${formattedDate}.pdf`;

            // Crear un elemento temporal para renderizar el contenido
            const tempElement = document.createElement('div');
            tempElement.innerHTML = content;
            tempElement.style.width = '210mm';  // Ancho de página A4
            tempElement.style.padding = '20mm'; // Margen
            tempElement.style.boxSizing = 'border-box';
            document.body.appendChild(tempElement);

            const images = tempElement.getElementsByTagName('img');
            await Promise.all(Array.from(images).map(img => {
                return new Promise((resolve, reject) => {
                    img.onload = resolve;
                    img.onerror = reject;
                });
            }));

            // Usar html2canvas para capturar el contenido como imagen
            const canvas = await html2canvas(tempElement, {
                scale: 2,
                useCORS: true,
                logging: false,
            });

            document.body.removeChild(tempElement);

            // Crear un archivo PDF con jsPDF
            // eslint-disable-next-line new-cap
            const pdf = new jsPDF('p', 'mm', 'a4');
            const imgWidth = 210; // A4 width in mm
            const pageHeight = 295; // A4 height in mm
            const imgHeight = (canvas.height * imgWidth) / canvas.width;
            let heightLeft = imgHeight;
            let position = 0;

            // Añadir la imagen al PDF
            pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, position, imgWidth, imgHeight);
            heightLeft -= pageHeight;

            // Añadir páginas adicionales si es necesario
            while (heightLeft >= 0) {
                position = heightLeft - imgHeight;
                pdf.addPage();
                pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, position, imgWidth, imgHeight);
                heightLeft -= pageHeight;
            }

            // Convertir el PDF a un Blob
            const pdfBlob = pdf.output('blob');
            const file = new File([pdfBlob], fileName, { type: 'application/pdf' });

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
            */
        const tempElement = document.createElement('div');
        tempElement.innerHTML = content;
        tempElement.className = 'ql-editor'; // Clases necesarias para que los estilos de Quill se apliquen
        document.body.appendChild(tempElement);

        const today = new Date();
        const formattedDate = today.toISOString().replace(/[:.]/g, '-').slice(0, 19);
        const fileName = `${formattedDate}.pdf`;

        const opt = {
            margin: 1,
            filename: fileName,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2, useCORS: true },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
        };

        try {
            const pdfBlob = await html2pdf().set(opt).from(tempElement).outputPdf('blob');
            document.body.removeChild(tempElement);

            const file = new File([pdfBlob], fileName, { type: 'application/pdf' });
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
                    <ModalBody>
                        <ReactQuill
                            theme="snow"
                            value={content}
                            onChange={setContent}
                            placeholder="Escribe el contenido del informe aquí..."
                            style={{ height: '300px' }}
                        />
                    </ModalBody>
                    <ModalFooter>
                        <Button colorScheme="blue" mr={3} onClick={handleSaveReport}>
                            Guardar
                        </Button>
                        <Button colorScheme="red" variant="ghost" onClick={onClose}>
                            Cancelar
                        </Button>
                    </ModalFooter>
                </ModalContent>
            </Modal>
        </Box>
    );
};