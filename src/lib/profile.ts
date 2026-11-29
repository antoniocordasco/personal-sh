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

export type ClothingStyle = (typeof STYLES)[number][0];
export type Sex = (typeof SEXES)[number][0];

export type Profile = {
  styles: ClothingStyle[];
  sex: Sex | null;
  heightCm: number | null;
  weightKg: number | null;
  age: number | null;
};

/** The GraphQL selection for a Profile. */
export const PROFILE_FIELDS = 'styles sex heightCm weightKg age';

// Same ranges the API enforces — checked here too so mistakes show up before saving.
export const NUMBER_FIELDS = {
  age: { label: 'Age', unit: 'years', min: 13, max: 120, integer: true },
  heightCm: { label: 'Height', unit: 'cm', min: 50, max: 250, integer: true },
  weightKg: { label: 'Weight', unit: 'kg', min: 20, max: 300, integer: false },
} as const;
export type NumberField = keyof typeof NUMBER_FIELDS;
export const NUMBER_FIELD_KEYS = Object.keys(NUMBER_FIELDS) as NumberField[];

/** What the user is editing: numbers are kept as typed text until saved. */
export type ProfileForm = {
  styles: ClothingStyle[];
  sex: Sex | null;
  numbers: Record<NumberField, string>;
};

export const EMPTY_FORM: ProfileForm = {
  styles: [],
  sex: null,
  numbers: { age: '', heightCm: '', weightKg: '' },
};

const toText = (n: number | null) => (n == null ? '' : String(n));

export function formFromProfile(p: Profile): ProfileForm {
  return {
    styles: p.styles,
    sex: p.sex,
    numbers: { age: toText(p.age), heightCm: toText(p.heightCm), weightKg: toText(p.weightKg) },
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
  return { styles: form.styles, sex: form.sex, ...numbers };
}
