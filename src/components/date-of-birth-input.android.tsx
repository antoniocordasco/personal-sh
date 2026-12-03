import { DatePickerDialog, Host } from '@expo/ui/jetpack-compose';
import { useState } from 'react';

import { DateFieldRow } from '@/components/date-field-row';
import type { DateOfBirthInputProps } from '@/components/date-of-birth-input';
import { toIsoDate } from '@/lib/profile';

// Material 3's date picker works in UTC midnight, so YYYY-MM-DD maps straight to it:
// `new Date('1990-05-17')` is midnight UTC, and the picked date is read back with UTC getters.
const fromUtcDate = (date: Date) =>
  toIsoDate(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());

/** Android: tapping the row opens the Material date picker dialog. */
export function DateOfBirthInput({ value, onChange, min, max }: DateOfBirthInputProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <DateFieldRow
        value={value}
        placeholder="Add date of birth"
        onPress={() => setOpen(true)}
        onClear={() => onChange(null)}
      />
      {open && (
        <Host>
          <DatePickerDialog
            initialDate={value}
            selectableDates={{ start: new Date(min), end: new Date(max) }}
            onDateSelected={(date) => {
              onChange(fromUtcDate(date));
              setOpen(false);
            }}
            onDismissRequest={() => setOpen(false)}
          />
        </Host>
      )}
    </>
  );
}
