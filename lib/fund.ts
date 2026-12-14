/** The fund types the API accepts. */
export const FUND_TYPES = [
  { value: 'GENERAL', label: 'General' },
  { value: 'TITHE', label: 'Tithe' },
  { value: 'OFFERING', label: 'Offering' },
  { value: 'BUILDING', label: 'Building' },
  { value: 'MISSIONS', label: 'Missions' },
  { value: 'BENEVOLENCE', label: 'Benevolence' },
  { value: 'PROJECT', label: 'Project' },
  { value: 'SPECIAL', label: 'Special' },
  { value: 'OTHER', label: 'Other' },
] as const;

export const fundTypeLabel = (type: string | undefined) =>
  FUND_TYPES.find((item) => item.value === type)?.label ?? type;

const CODE = /^[A-Za-z0-9][A-Za-z0-9_-]{0,59}$/;

/** What stops a fund from being saved, by field. The API requires all three. */
export function fundProblems(fund: { name: string; code: string; fundType: string }) {
  return {
    ...(fund.name.trim() ? {} : { name: 'Enter the fund name.' }),
    ...(CODE.test(fund.code) ? {} : { code: 'Use letters, numbers, - or _ with no spaces.' }),
    ...(fund.fundType ? {} : { fundType: 'Choose a fund type.' }),
  };
}
