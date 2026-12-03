import { DatePicker, Host } from '@expo/ui/swift-ui';
import { datePickerStyle } from '@expo/ui/swift-ui/modifiers';
import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { DateFieldRow } from '@/components/date-field-row';
import type { DateOfBirthInputProps } from '@/components/date-of-birth-input';
import { isoDateParts, toIsoDate } from '@/lib/profile';

// SwiftUI works with local dates, so convert YYYY-MM-DD to and from local midnight.
const toLocalDate = (iso: string) => {
  const { year, month, day } = isoDateParts(iso);
  return new Date(year, month - 1, day);
};
const fromLocalDate = (date: Date) =>
  toIsoDate(date.getFullYear(), date.getMonth() + 1, date.getDate());

/**
 * iOS: tapping the row shows a SwiftUI wheel picker below it (quick to scroll to a birth year).
 * Nothing is saved until the user actually moves the wheel.
 */
export function DateOfBirthInput({ value, onChange, min, max }: DateOfBirthInputProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <DateFieldRow
        value={value}
        placeholder={open ? 'Scroll to choose' : 'Add date of birth'}
        onPress={() => setOpen(!open)}
        onClear={() => {
          onChange(null);
          setOpen(false);
        }}
      />
      {open && (
        <Host style={styles.wheel}>
          <DatePicker
            modifiers={[datePickerStyle('wheel')]}
            selection={toLocalDate(value ?? max)}
            range={{ start: toLocalDate(min), end: toLocalDate(max) }}
            displayedComponents={['date']}
            onDateChange={(date) => onChange(fromLocalDate(date))}
          />
        </Host>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  wheel: {
    width: '100%',
    height: 216,
  },
});
