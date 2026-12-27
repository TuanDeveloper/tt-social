export const isUSCitizen = () => {
  // 24-hour times and day-first dates, unless the settings say otherwise
  return localStorage.getItem('isUS') === 'US';
};
