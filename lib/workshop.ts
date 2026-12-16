export const WORKSHOP_PLACES = 20;
export const WORKSHOP_DATE = 'Monday, 15 March 2027';
export const EARLIEST_PHD_AWARD = '2022-03-15';

export const WORKSHOP_STATUS = {
  pending: 'Under review',
  selected: 'Selected',
  not_selected: 'Not selected'
} as const;

export function todayInLagos() {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Lagos', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts();
  return ['year', 'month', 'day'].map(type => parts.find(part => part.type === type)?.value).join('-');
}
