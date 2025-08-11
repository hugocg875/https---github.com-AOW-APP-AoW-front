import { useState, useEffect, useCallback } from 'react';
import {
  Button,
  FormControl,
  FormLabel,
  Input,
  Textarea,
  Select,
  Stack,
  useToast
} from '@chakra-ui/react';
import { useTranslation } from 'react-i18next';
import { createSchedule, updateSchedule } from '../../../../services/ScheduleServices';

export default function FormScheduleData({ schedule, patientId, caregiverName, onSaved, onCancel }) {
  const { t } = useTranslation();
  const toast = useToast();

  const [form, setForm] = useState({
    scheduleType: '',
    scheduleCaregiver: caregiverName || '',
    scheduleTimestamp: '',
    scheduleNotes: ''
  });
  const [isSaving, setIsSaving] = useState(false);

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

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  }, []);

  const handleSubmit = useCallback(async (e) => {
    e.preventDefault();
    if (isSaving) return;

    if (!form.scheduleType || !form.scheduleTimestamp) {
      toast({
        status: 'warning',
        title: t('Please fill in the required fields'),
        duration: 2000,
        isClosable: true,
      });
      return;
    }

    setIsSaving(true);
    const dataToSend = {
      scheduleType: form.scheduleType,
      scheduleTimestamp: form.scheduleTimestamp,
      scheduleNotes: form.scheduleNotes
    };

    try {
      if (schedule && schedule.scheduleId) {
        await updateSchedule(schedule.scheduleId, dataToSend);
      } else {
        await createSchedule({ ...dataToSend, patientId });
      }
      if (onSaved) onSaved();
    } catch (err) {
      toast({
        status: 'error',
        title: t('Error saving schedule'),
        description: err?.message || t('Unknown error'),
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setIsSaving(false);
    }
  }, [form, isSaving, schedule, patientId, onSaved, t, toast]);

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
          <Button type="submit" colorScheme="teal" isLoading={isSaving}>
            {t('Save')}
          </Button>
        </Stack>
      </Stack>
    </form>
  );
}
