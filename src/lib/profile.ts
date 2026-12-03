// Profile fields shared by the Profile page and onboarding, so both always ask the same things.

// Must match the API's ClothingStyle and Sex enums.
export const STYLES = [
  ['CASUAL', 'Casual'],
  ['SMART_CASUAL', 'Smart casual'],
  ['FORMAL', 'Formal'],
  ['STREETWEAR', 'Streetwear'],
  ['SPORTY', 'Sporty'],
  ['MINIMALIST', 'Minimalist'],
  ['CLASSIC', 'Classic'],
  ['BOHEMIAN', 'Bohemian'],
  ['VINTAGE', 'Vintage'],
] as const;

export const SEXES = [
  ['FEMALE', 'Female'],
  ['MALE', 'Male'],
  ['OTHER', 'Other'],
] as const;

export const OCCASIONS = [
  ['WORK', 'Work'],
  ['LEISURE', 'Leisure'],
] as const;

/** Days of the week, Monday first, with their short labels. */
export const WEEKDAYS = [
  ['monday', 'Mon'],
  ['tuesday', 'Tue'],
  ['wednesday', 'Wed'],
  ['thursday', 'Thu'],
  ['friday', 'Fri'],
  ['saturday', 'Sat'],
  ['sunday', 'Sun'],
] as const;

export type ClothingStyle = (typeof STYLES)[number][0];
export type Sex = (typeof SEXES)[number][0];
export type Occasion = (typeof OCCASIONS)[number][0];
export type Weekday = (typeof WEEKDAYS)[number][0];
/** The occasion for each day; null = day off (no suggestions). */
export type Schedule = Record<Weekday, Occasion | null>;

/** What new users start with (the API's default too): weekdays = work, weekend = leisure. */
export const DEFAULT_SCHEDULE: Schedule = {
  monday: 'WORK',
  tuesday: 'WORK',
  wednesday: 'WORK',
  thursday: 'WORK',
  friday: 'WORK',
  saturday: 'LEISURE',
  sunday: 'LEISURE',
};

export type Profile = {
  styles: ClothingStyle[];
  sex: Sex | null;
  heightCm: number | null;
  weightKg: number | null;
  /** YYYY-MM-DD */
  dateOfBirth: string | null;
  schedule: Schedule;
};

/** The GraphQL selection for a Profile. */
export const PROFILE_FIELDS = `styles sex heightCm weightKg dateOfBirth
  schedule { ${WEEKDAYS.map(([day]) => day).join(' ')} }`;

// Same ranges the API enforces — checked here too so mistakes show up before saving.
export const NUMBER_FIELDS = {
  heightCm: { label: 'Height', unit: 'cm', min: 50, max: 250, integer: true },
  weightKg: { label: 'Weight', unit: 'kg', min: 20, max: 300, integer: false },
} as const;
export type NumberField = keyof typeof NUMBER_FIELDS;
export const NUMBER_FIELD_KEYS = Object.keys(NUMBER_FIELDS) as NumberField[];

/** What the user is editing: numbers are kept as typed text until saved. */
export type ProfileForm = {
  styles: ClothingStyle[];
  sex: Sex | null;
  /** YYYY-MM-DD, or null if not set */
  dateOfBirth: string | null;
  schedule: Schedule;
  numbers: Record<NumberField, string>;
};

export const EMPTY_FORM: ProfileForm = {
  styles: [],
  sex: null,
  dateOfBirth: null,
  schedule: DEFAULT_SCHEDULE,
  numbers: { heightCm: '', weightKg: '' },
};

const toText = (n: number | null) => (n == null ? '' : String(n));

export function formFromProfile(p: Profile): ProfileForm {
  return {
    styles: p.styles,
    sex: p.sex,
    dateOfBirth: p.dateOfBirth,
    schedule: p.schedule,
    numbers: { heightCm: toText(p.heightCm), weightKg: toText(p.weightKg) },
  };
}

/** Turns the form into the API's ProfileInput (empty number → null), or returns an error message. */
export function formToInput(form: ProfileForm): Profile | string {
  const numbers = {} as Pick<Profile, NumberField>;
  for (const field of NUMBER_FIELD_KEYS) {
    const { label, min, max, integer } = NUMBER_FIELDS[field];
    const raw = form.numbers[field].trim().replace(',', '.');
    if (raw === '') {
      numbers[field] = null;
      continue;
    }
    const value = Number(raw);
    if (!Number.isFinite(value) || (integer && !Number.isInteger(value))) {
      return `${label} must be a ${integer ? 'whole ' : ''}number`;
    }
    if (value < min || value > max) return `${label} must be between ${min} and ${max}`;
    numbers[field] = value;
  }
  if (form.dateOfBirth) {
    const { min, max } = dateOfBirthLimits();
    if (form.dateOfBirth < min || form.dateOfBirth > max) {
      return `You must be between ${MIN_AGE} and ${MAX_AGE} years old`;
    }
  }
  return {
    styles: form.styles,
    sex: form.sex,
    dateOfBirth: form.dateOfBirth,
    schedule: form.schedule,
    ...numbers,
  };
}

// Date of birth: same age range the API enforces.
export const MIN_AGE = 13;
export const MAX_AGE = 120;

const pad = (n: number) => String(n).padStart(2, '0');

/** A calendar date as YYYY-MM-DD. */
export const toIsoDate = (year: number, month: number, day: number) =>
  `${year}-${pad(month)}-${pad(day)}`;

/** Splits YYYY-MM-DD into numbers (month is 1–12). */
export function isoDateParts(iso: string): { year: number; month: number; day: number } {
  const [year, month, day] = iso.split('-').map(Number);
  return { year, month, day };
}

/** The earliest and latest allowed dates of birth (YYYY-MM-DD), based on today's date. */
export function dateOfBirthLimits(today = new Date()): { min: string; max: string } {
  const [y, m, d] = [today.getFullYear(), today.getMonth() + 1, today.getDate()];
  // 120 years old today means born after this date a year earlier, so min is one day later
  const oldest = new Date(y - MAX_AGE - 1, m - 1, d + 1);
  return {
    min: toIsoDate(oldest.getFullYear(), oldest.getMonth() + 1, oldest.getDate()),
    max: toIsoDate(y - MIN_AGE, m, d),
  };
}

/** A date of birth for display, e.g. "17 May 1990" (in the device's language). */
export function formatDateOfBirth(iso: string): string {
  const { year, month, day } = isoDateParts(iso);
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}
