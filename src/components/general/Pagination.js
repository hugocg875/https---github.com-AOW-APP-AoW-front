import { Stack, Button, Input, Modal, ModalOverlay, ModalContent, ModalHeader, ModalFooter, ModalBody, ModalCloseButton } from '@chakra-ui/react';
import { useState, useEffect,  } from 'react';

export const Pagination = ({ totalItems, itemsPerPage, onPageChange, }) => {
    const totalPages = Math.ceil(totalItems / itemsPerPage);
    const [currentPage, setCurrentPage] = useState(1);
    const [isPageSelectorOpen, setIsPageSelectorOpen] = useState(false);
    const [selectedPage, setSelectedPage] = useState('');

    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;

    useEffect(() => {
        onPageChange(indexOfFirstItem, indexOfLastItem);
    }, [currentPage, indexOfFirstItem, indexOfLastItem, onPageChange]);


    const openPageSelector = () => setIsPageSelectorOpen(true);
    const closePageSelector = () => {
        setIsPageSelectorOpen(false);
        setSelectedPage('');
    };

    const goToPage = () => {
        const pageNumber = parseInt(selectedPage, 10);
        if (!isNaN(pageNumber) && pageNumber >= 1 && pageNumber <= totalPages) {
            setCurrentPage(pageNumber);
            closePageSelector();
        }
    };

    return (
        <Stack direction="row" justify="center" mt={4}>
            {/* Botón "Anterior" */}
            {currentPage > 1 && (
                <Button size="sm" onClick={() => setCurrentPage(currentPage - 1)}>
                    Anterior
                </Button>
            )}

            {/* Mostrar los tres primeros números de página */}
            {Array.from({ length: Math.min(3, totalPages) }, (_, i) => i + 1).map((page) => (
                <Button
                    key={page}
                    size="sm"
                    variant={currentPage === page ? 'solid' : 'outline'}
                    onClick={() => setCurrentPage(page)}
                >
                    {page}
                </Button>
            ))}

            {/* Puntos suspensivos antes de la página actual */}
            {totalPages > 4 && currentPage > 3 && (
                <Button size="sm" variant="outline" onClick={openPageSelector}>
                    ...
                </Button>
            )}

            {/* Página actual */}
            {currentPage > 3 && currentPage < totalPages && (
                <Button
                    key="current"
                    size="sm"
                    variant="solid"
                    onClick={() => setCurrentPage(currentPage)}
                >
                    {currentPage}
                </Button>
            )}

            {/* Puntos suspensivos después de la página actual */}
            {totalPages > 4 && currentPage < totalPages - 1 && (
                <Button size="sm" variant="outline" onClick={openPageSelector}>
                    ...
                </Button>
            )}

            {/* Última página */}
            {totalPages > 3 && (
                <Button
                    key={totalPages}
                    size="sm"
                    variant={currentPage === totalPages ? 'solid' : 'outline'}
                    onClick={() => setCurrentPage(totalPages)}
                >
                    {totalPages}
                </Button>
            )}

            {/* Botón "Siguiente" */}
            {currentPage < totalPages && (
                <Button size="sm" onClick={() => setCurrentPage(currentPage + 1)}>
                    Siguiente
                </Button>
            )}

            {/* Modal para seleccionar página */}
            <Modal isOpen={isPageSelectorOpen} onClose={closePageSelector}>
                <ModalOverlay />
                <ModalContent>
                    <ModalHeader>Ir a la página</ModalHeader>
                    <ModalCloseButton />
                    <ModalBody>
                        <Input
                            placeholder="Introduce el número de página"
                            value={selectedPage}
                            onChange={(e) => setSelectedPage(e.target.value)}
                            type="number"
                            min={1}
                            max={totalPages}
                        />
                    </ModalBody>
                    <ModalFooter>
                        <Button colorScheme="blue" mr={3} onClick={goToPage}>
                            Ir
                        </Button>
                        <Button variant="ghost" onClick={closePageSelector}>
                            Cancelar
                        </Button>
                    </ModalFooter>
                </ModalContent>
            </Modal>
        </Stack>
    );
};