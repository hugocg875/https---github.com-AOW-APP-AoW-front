import { useState, useEffect } from 'react';
import {
    Button, FormControl, FormLabel, Input, Textarea, Select, Stack
} from '@chakra-ui/react';
import { createSchedule, updateSchedule } from '../../../../services/ScheduleServices';

export default function FormScheduleData({ schedule, patientId, caregiverName, onSaved, onCancel }) {
    const [form, setForm] = useState({
        scheduleType: '',
        scheduleCaregiver: caregiverName || '', // cuidador: el usuario actual
        scheduleTimestamp: '',
        scheduleNotes: '',
        scheduleAddressLine: '',
        schedulePostalCode: '',
        scheduleCity: '',
        scheduleProvince: '',
        scheduleCountry: '',
    });

    useEffect(() => {
        if (schedule) {
            setForm({
                ...schedule,
                scheduleTimestamp: schedule.scheduleTimestamp
                    ? new Date(schedule.scheduleTimestamp).toISOString().slice(0,16)
                    : '',
            });
        } else {
            setForm({
                scheduleType: '',
                scheduleCaregiver: caregiverName || '',
                scheduleTimestamp: '',
                scheduleNotes: '',
                scheduleAddressLine: '',
                schedulePostalCode: '',
                scheduleCity: '',
                scheduleProvince: '',
                scheduleCountry: '',
            });
        }
    }, [schedule, caregiverName]);

    const handleChange = e => {
        setForm(f => ({ ...f, [e.target.name]: e.target.value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!form.scheduleType || !form.scheduleTimestamp) {
            alert('Rellena los campos obligatorios');
            return;
        }
        // Añadir cuidador si no está (por si acaso)
        const dataToSend = { ...form };
        if (!dataToSend.scheduleCaregiver && caregiverName)
            dataToSend.scheduleCaregiver = caregiverName;

        if (schedule && schedule.scheduleId) {
            // Editar
            await updateSchedule(schedule.scheduleId, dataToSend);
        } else {
            // Crear
            await createSchedule({ ...dataToSend, patientId });
        }
        if (onSaved) onSaved();
    };

    return (
        <form onSubmit={handleSubmit}>
            <Stack spacing={3}>
                <FormControl isRequired>
                    <FormLabel>Tipo</FormLabel>
                    <Select
                        name="scheduleType"
                        value={form.scheduleType}
                        onChange={handleChange}
                    >
                        <option value="">Selecciona tipo</option>
                        <option value="entry">Entrada</option>
                        <option value="exit">Salida</option>
                    </Select>
                </FormControl>
                <FormControl isRequired>
                    <FormLabel>Fecha y hora</FormLabel>
                    <Input
                        name="scheduleTimestamp"
                        type="datetime-local"
                        value={form.scheduleTimestamp}
                        onChange={handleChange}
                    />
                </FormControl>
                <FormControl>
                    <FormLabel>Dirección</FormLabel>
                    <Input name="scheduleAddressLine" value={form.scheduleAddressLine} onChange={handleChange} />
                </FormControl>
                <FormControl>
                    <FormLabel>Código postal</FormLabel>
                    <Input name="schedulePostalCode" value={form.schedulePostalCode} onChange={handleChange} />
                </FormControl>
                <FormControl>
                    <FormLabel>Ciudad</FormLabel>
                    <Input name="scheduleCity" value={form.scheduleCity} onChange={handleChange} />
                </FormControl>
                <FormControl>
                    <FormLabel>Provincia</FormLabel>
                    <Input name="scheduleProvince" value={form.scheduleProvince} onChange={handleChange} />
                </FormControl>
                <FormControl>
                    <FormLabel>País</FormLabel>
                    <Input name="scheduleCountry" value={form.scheduleCountry} onChange={handleChange} />
                </FormControl>
                <FormControl>
                    <FormLabel>Observaciones</FormLabel>
                    <Textarea name="scheduleNotes" value={form.scheduleNotes} onChange={handleChange} />
                </FormControl>
                <Stack direction="row" justify="flex-end" pt={2}>
                    <Button onClick={onCancel} variant="ghost">Cancelar</Button>
                    <Button type="submit" colorScheme="green">
                        {schedule ? 'Guardar cambios' : 'Crear horario'}
                    </Button>
                </Stack>
            </Stack>
        </form>
    );
}
