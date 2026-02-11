export const generateUserColor = () => {
  const colors = [
    '#EF4444', // Red
    '#F59E0B', // Orange
    '#10B981', // Green
    '#3B82F6', // Blue
    '#8B5CF6', // Purple
    '#EC4899', // Pink
    '#14B8A6', // Teal
    '#F97316', // Orange
  ];
  return colors[Math.floor(Math.random() * colors.length)];
};

export const generateRandomName = () => {
  const adjectives = ['Happy', 'Clever', 'Swift', 'Bright', 'Cool', 'Smart', 'Quick', 'Bold'];
  const nouns = ['Panda', 'Fox', 'Eagle', 'Wolf', 'Tiger', 'Bear', 'Lion', 'Hawk'];
  return `${adjectives[Math.floor(Math.random() * adjectives.length)]} ${nouns[Math.floor(Math.random() * nouns.length)]}`;
};

export const copyToClipboard = (text) => {
  if (navigator.clipboard) {
    navigator.clipboard.writeText(text);
    return true;
  }
  return false;
};