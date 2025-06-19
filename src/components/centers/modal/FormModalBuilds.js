import {
	Modal,
	ModalOverlay,
	ModalContent,
	ModalHeader,
	ModalBody,
	ModalCloseButton,
	Button,
	FormControl,
	FormLabel,
	Select,
	Input,
	VStack,
	Box,
	Text,
	useToast
} from '@chakra-ui/react';
import { useEffect, useState } from 'react';
import axios from 'axios';
import { useTranslation } from 'react-i18next';

export const FormModalBuild = ({ isOpen, onClose, nombreCentro }) => {
	const toast = useToast();
	const { t, i18n } = useTranslation();

	const [tipo, setTipo] = useState("zona");
	const [nombre, setNombre] = useState("");
	const [rel, setRel] = useState({ zona_rel: "", planta_rel: "", habitacion_rel: "" });
	const [buildData, setBuildData] = useState({ zonas: [], plantas: [], habitaciones: [] });

	useEffect(() => {
		if (!nombreCentro) return;
axios.get(`/api/builds/grouped/${encodeURIComponent(nombreCentro)}`)
			.then(res => setBuildData(res.data))
			.catch(err => console.error("Error al obtener estructuras:", err));
	}, [nombreCentro]);

	useEffect(() => {
		if (tipo !== "zona") {
			const key = tipo === "habitacion" ? "Room" : tipo === "planta" ? "Floor" : "Bed";
			setNombre(`${t(key)} `);
		} else {
			setNombre("");
		}
	}, [tipo, t, i18n.language]);

	const handleGuardar = () => {
	const payload = {
		nombre_centro: nombreCentro,
		tipo_instalacion: tipo,
		nombre,
		...rel
	};
	axios.post("/api/builds/create", payload)
		.then(() => {
			toast({
				title: t("Instalación guardada."),
				status: "success",
				duration: 3000,
				isClosable: true,
			});
			// 🔄 Recargar los datos actualizados del centro
axios.get(`/api/builds/grouped/${encodeURIComponent(nombreCentro)}`)
				.then(res => setBuildData(res.data))
				.catch(err => console.error("Error al refrescar estructuras:", err));

			setNombre(""); // limpiar input si quieres
			onClose();     // opcional, si quieres cerrarlo igual
		})
		.catch(err => {
			console.error(err);
			toast({
				title: t("Error al guardar la instalación."),
				status: "error",
				duration: 3000,
				isClosable: true,
			});
		});
};


	const isDisabled = (key) => {
		if (tipo === "zona") return true;
		if (tipo === "planta") return key !== "zona_rel";
		if (tipo === "habitacion") return key === "habitacion_rel";
		if (tipo === "cama") return false;
		return true;
	};

	return (
		<Modal isOpen={isOpen} onClose={onClose} isCentered>
			<ModalOverlay />
			<ModalContent>
				<ModalHeader>
					{nombreCentro}
					<Text fontSize="sm" color="gray.500">{t("Build")}</Text>
				</ModalHeader>
				<ModalCloseButton />
				<ModalBody>
					<VStack spacing={4} align="stretch">
						<FormControl isRequired>
							<FormLabel>{t("Installation type")}</FormLabel>
							<Select value={tipo ?? ""} onChange={e => { setTipo(e.target.value); setRel({}); }}>
								<option value="zona">{t("Zone")}</option>
								<option value="planta">{t("Floor")}</option>
								<option value="habitacion">{t("Room")}</option>
								<option value="cama">{t("Bed")}</option>
							</Select>
						</FormControl>

						<FormControl isRequired>
							<FormLabel>{t("Installation name")}</FormLabel>
							<Input value={nombre ?? ""} onChange={e => setNombre(e.target.value)} />
						</FormControl>

						<Box p={4} border="1px solid #ccc" borderRadius={5}>
							<Text fontWeight="bold" mb={2}>{t("Relations")}</Text>

							<FormControl isDisabled={isDisabled("zona_rel")}> 
								<FormLabel>{t("Zones")}</FormLabel>
								<Select placeholder={t("Select a zone")} value={rel.zona_rel || ""} onChange={e => setRel(prev => ({ ...prev, zona_rel: e.target.value }))}>
									{(buildData.zonas || []).map(z => (
  									<option key={z} value={z ?? ""}>{z}</option>))}
								</Select>
							</FormControl>

							<FormControl isDisabled={isDisabled("planta_rel")}>
								<FormLabel>{t("Floors")}</FormLabel>
								<Select placeholder={t("Select a floor")} value={rel.planta_rel || ""} onChange={e => setRel(prev => ({ ...prev, planta_rel: e.target.value }))}>
									{(buildData.plantas || []).map(p => (
  									<option key={p} value={p ?? ""}>{p}</option>))}
								</Select>
							</FormControl>

							<FormControl isDisabled={isDisabled("habitacion_rel")}>
								<FormLabel>{t("Rooms")}</FormLabel>
								<Select placeholder={t("Select a room")} value={rel.habitacion_rel || ""} onChange={e => setRel(prev => ({ ...prev, habitacion_rel: e.target.value }))}>
									{(buildData.habitaciones || []).map(h => (
  									<option key={h} value={h ?? ""}>{h}</option>))}
								</Select>
							</FormControl>
						</Box>
					</VStack>
				</ModalBody>

				<Box textAlign="center" py={4}>
					<Button colorScheme="teal" onClick={handleGuardar}>{t("Save")}</Button>
				</Box>
			</ModalContent>
		</Modal>
	);
};