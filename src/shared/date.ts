export function formatChineseDate(date: Date): string {
  const numerals = [
    '零',
    '一',
    '二',
    '三',
    '四',
    '五',
    '六',
    '七',
    '八',
    '九',
    '十',
  ];
  const toChineseNumber = (number: number) => {
    if (number <= 10) return numerals[number];
    if (number < 20) return `十${numerals[number - 10]}`;
    const ones = number % 10;
    return `${numerals[Math.floor(number / 10)]}十${ones ? numerals[ones] : ''}`;
  };

  return `${toChineseNumber(date.getMonth() + 1)}月${toChineseNumber(date.getDate())}日`;
}

export function formatIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatTime(date: Date): string {
  return date.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}
