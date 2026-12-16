const DAYS_OF_WEEK_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

/**
 * Rounds a price to the configured rounding factor, or to 2 decimals when no factor is set.
 */
export function applyPriceRounding(price: number, roundingFactor?: number | null): number {
  if (roundingFactor && roundingFactor > 0) {
    return Math.round(price / roundingFactor) * roundingFactor;
  }
  return Number(price.toFixed(2));
}

/**
 * Formats a price for display: rounded, en-US grouping, followed by the currency code.
 */
export function formatPriceWithCurrency(price: number, currency: string, roundingFactor?: number | null): string {
  const val = typeof price === 'number' && !isNaN(price) ? price : 0;
  const roundedPrice = applyPriceRounding(val, roundingFactor);
  return `${roundedPrice.toLocaleString('en-US')} ${currency}`;
}

export function formatDateTimeWithDay(dateInput: string | Date | number | undefined | null): string {
  if (!dateInput) return '';
  const dateObj = new Date(dateInput);
  if (isNaN(dateObj.getTime())) return '';
  
  const dayName = DAYS_OF_WEEK_AR[dateObj.getDay()];
  
  const day = String(dateObj.getDate()).padStart(2, '0');
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const year = dateObj.getFullYear();
  
  let hours = dateObj.getHours();
  const minutes = String(dateObj.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'م' : 'ص';
  hours = hours % 12;
  hours = hours ? hours : 12;
  const formattedTime = `${String(hours).padStart(2, '0')}:${minutes} ${ampm}`;
  
  return `${dayName}، ${year}/${month}/${day} - ${formattedTime}`;
}

export function formatDateWithDay(dateInput: string | Date | number | undefined | null): string {
  if (!dateInput) return '';
  const dateObj = new Date(dateInput);
  if (isNaN(dateObj.getTime())) return '';
  
  const dayName = DAYS_OF_WEEK_AR[dateObj.getDay()];
  
  const day = String(dateObj.getDate()).padStart(2, '0');
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const year = dateObj.getFullYear();
  
  return `${dayName}، ${year}/${month}/${day}`;
}
