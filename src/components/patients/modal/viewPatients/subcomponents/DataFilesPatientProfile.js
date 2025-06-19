import { useState } from 'react';
import {
    FormControl,
    FormLabel,
    Input,
    VStack,
    Tabs,
    TabList,
    TabPanels,
    Tab,
    TabPanel,
    Text,
    Box,
    Flex,
    useToast,
    Textarea,
    Button,
    Table,
    Tr,
    Th,
    Td,
    Tbody,
    Thead,
} from '@chakra-ui/react';
import { scrollbar } from '../../../../../data/CONSTANTS';
import { useTranslation } from 'react-i18next';
import { FiUpload, FiEdit3 } from 'react-icons/fi';

export const DataFilesPatientProfile = ({ patient }) => {
    const { t } = useTranslation();
    const toast = useToast();
    const [description, setDescription] = useState('');
    const [selectedFile, setSelectedFile] = useState(null);
    const [files, setFiles] = useState([]);

    const handleUpload = () => {
        if (!selectedFile) return;
        const timestamp = new Date().toISOString();
        const newEntry = {
          description,
          name: selectedFile.name,
          timestamp,
        };
    
        setFiles(prev => [...prev, newEntry]);
        setDescription('');
        setSelectedFile(null);
      };
    


    return (
        <VStack w='100%' spacing={4} px={{ base: 4, md: 6 }}>
            <Flex direction='column' gap={4} w='100%'>
  {/* Descripción del archivo */}
  <FormControl>
    <FormLabel fontWeight='bold'>{t('File Description')}</FormLabel>
    <Textarea
      placeholder={t('Write Description')}
      value={description ?? ""}
      onChange={e => setDescription(e.target.value)}
    />
  </FormControl>

  {/* Subida de archivo */}
  <FormControl>
    <FormLabel fontWeight='bold'>{t('Upload File')}</FormLabel>
    <Input
      type='file'
      accept=".pdf,.doc,.docx,.txt,image/*"
      onChange={e => setSelectedFile(e.target.files[0])}
    />
  </FormControl>

  <Button
    onClick={handleUpload}
    colorScheme='blue'
    isDisabled={!selectedFile}
  >
    {t('Upload')}
  </Button>
</Flex>


<Box overflowX="auto">
  <Table variant="simple">
    <Thead>
      <Tr>
        <Th>{t('Description')}</Th>
        <Th>{t('File Name')}</Th>
      </Tr>
    </Thead>
    <Tbody>
      {files.map((file, index) => (
        <Tr key={index}>
          <Td>{file.description}</Td>
          <Td>{file.name}</Td>
        </Tr>
      ))}
    </Tbody>
  </Table>
</Box>
        </VStack>
    );
};
