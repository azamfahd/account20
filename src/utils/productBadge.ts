export function getProductBadgeStyles(name: string) {
  const colors = [
    { bg: 'bg-indigo-50/70 text-indigo-700 border-indigo-100', dot: 'bg-indigo-500' },
    { bg: 'bg-emerald-50/70 text-emerald-700 border-emerald-100', dot: 'bg-emerald-500' },
    { bg: 'bg-blue-50/70 text-blue-700 border-blue-100', dot: 'bg-blue-500' },
    { bg: 'bg-amber-50/70 text-amber-700 border-amber-100', dot: 'bg-amber-500' },
    { bg: 'bg-rose-50/70 text-rose-700 border-rose-100', dot: 'bg-rose-500' },
    { bg: 'bg-purple-50/70 text-purple-700 border-purple-100', dot: 'bg-purple-500' },
    { bg: 'bg-teal-50/70 text-teal-700 border-teal-100', dot: 'bg-teal-500' },
    { bg: 'bg-cyan-50/70 text-cyan-700 border-cyan-100', dot: 'bg-cyan-500' },
    { bg: 'bg-orange-50/70 text-orange-700 border-orange-100', dot: 'bg-orange-500' },
    { bg: 'bg-violet-50/70 text-violet-700 border-violet-100', dot: 'bg-violet-500' },
    { bg: 'bg-pink-50/70 text-pink-700 border-pink-100', dot: 'bg-pink-500' },
  ];
  
  if (!name) return colors[0];
  
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % colors.length;
  return colors[index];
}
