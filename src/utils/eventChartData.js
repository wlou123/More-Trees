export const wrapChartLabel = (label, maxLength = 22) => {
  const words = String(label || '').split(' ')
  const lines = []
  let currentLine = ''

  words.forEach((word) => {
    const nextLine = currentLine ? `${currentLine} ${word}` : word
    if (currentLine && nextLine.length > maxLength) {
      lines.push(currentLine)
      currentLine = word
    } else {
      currentLine = nextLine
    }
  })

  if (currentLine) lines.push(currentLine)
  return lines
}

export const buildEventCapacityChartData = (events) => {
  return {
    labels: events.map((event) => wrapChartLabel(event.name)),
    eventNames: events.map((event) => event.name),
    confirmed: events.map((event) => Math.max(0, Number(event.confirmedCount) || 0)),
    remaining: events.map((event) => Math.max(0, Number(event.spotsLeft) || 0)),
  }
}
