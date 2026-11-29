const WORD: Record<string, number> = {
  ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, panch: 5, chhe: 6, chhah: 6, saat: 7, aath: 8, nau: 9,
  das: 10, bees: 20, tees: 30, chalis: 40, pachas: 50, saath: 60, sattar: 70, assi: 80, nabbe: 90, sau: 100,
  ondu: 1, eradu: 2, mooru: 3, naalku: 4, aidu: 5, aru: 6, elu: 7, entu: 8, ombhattu: 9,
  hattu: 10, ippattu: 20, muvattu: 30, nalavattu: 40, aivattu: 50, aravattu: 60, eppattu: 70, embattu: 80, tombattu: 90, nooru: 100,
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100,
}

function readNumber(tokens: string[], start: number): { value: number; end: number } | null {
  let value = 0
  let seen = false
  let index = start
  while (index < tokens.length) {
    const number = WORD[tokens[index] ?? ""]
    if (number == null) break
    seen = true
    if (number === 100) value = (value === 0 ? 1 : value) * 100
    else if (value >= 100) value += number
    else if (value === 0) value = number
    else break
    index += 1
  }
  return seen ? { value, end: index } : null
}

/** Turns "ek sau chalis" and "nooru nalavattu" into digits before the visit regexes run. */
export function spellNumbers(text: string): string {
  const tokens = text.split(" ")
  const out: string[] = []
  let index = 0
  while (index < tokens.length) {
    const read = readNumber(tokens, index)
    if (read && read.end > index) {
      out.push(String(read.value))
      index = read.end
    } else {
      out.push(tokens[index] ?? "")
      index += 1
    }
  }
  return out.join(" ")
}
