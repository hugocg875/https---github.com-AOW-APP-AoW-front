import { useState, useEffect } from 'react';
import {
    Button, FormControl, FormLabel, Input, Textarea, Select, Stack
} from '@chakra-ui/react';
import { useTranslation } from 'react-i18next';
import { createSchedule, updateSchedule } from '../../../../services/ScheduleServices';

export default function FormScheduleData({ schedule, patientId, caregiverName, onSaved, onCancel }) {
    const { t } = useTranslation();

    const [form, setForm] = useState({
        scheduleType: '',
        scheduleCaregiver: caregiverName || '',
        scheduleTimestamp: '',
        scheduleNotes: ''
    });

    useEffect(() => {
        if (schedule) {
            setForm({
                ...schedule,
                scheduleTimestamp: schedule.scheduleTimestamp
                    ? new Date(schedule.scheduleTimestamp).toISOString().slice(0, 16)
                    : '',
            });
        } else {
            setForm({
                scheduleType: '',
                scheduleCaregiver: caregiverName || '',
                scheduleTimestamp: '',
                scheduleNotes: ''
            });
        }
    }, [schedule, caregiverName]);

    const handleChange = e => {
        setForm(f => ({ ...f, [e.target.name]: e.target.value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!form.scheduleType || !form.scheduleTimestamp) {
            alert(t('Please fill in the required fields'));
            return;
        }
        const dataToSend = {
            scheduleType: form.scheduleType,
            scheduleTimestamp: form.scheduleTimestamp,
            scheduleNotes: form.scheduleNotes
        };

        if (schedule && schedule.scheduleId) {
            await updateSchedule(schedule.scheduleId, dataToSend);
        } else {
            await createSchedule({ ...dataToSend, patientId });
        }
        if (onSaved) onSaved();
    };

    return (
        <form onSubmit={handleSubmit}>
            <Stack spacing={3}>
                <FormControl isRequired>
                    <FormLabel>{t('Type')}</FormLabel>
                    <Select
                        name="scheduleType"
                        value={form.scheduleType}
                        onChange={handleChange}
                    >
                        <option value="">{t('Select type')}</option>
                        <option value="entry">{t('Entry')}</option>
                        <option value="exit">{t('Exit')}</option>
                    </Select>
                </FormControl>
                <FormControl isRequired>
                    <FormLabel>{t('Date and time')}</FormLabel>
                    <Input
                        name="scheduleTimestamp"
                        type="datetime-local"
                        value={form.scheduleTimestamp}
                        onChange={handleChange}
                    />
                </FormControl>
                <FormControl>
                    <FormLabel>{t('Observations')}</FormLabel>
                    <Textarea
                        name="scheduleNotes"
                        value={form.scheduleNotes}
                        onChange={handleChange}
                        placeholder={t('Enter Observations')}
                    />
                </FormControl>
                <Stack direction="row" justify="flex-end" pt={2}>
                    <Button onClick={onCancel} variant="ghost">{t('Cancel')}</Button>
                    <Button type="submit" colorScheme="green">
                        {schedule ? t('Save changes') : t('Create schedule')}
                    </Button>
                </Stack>
            </Stack>
        </form>
    );
}
