// The LH 의왕월암 A-3 동호배치도 lists 368 A1, 153 A2, 64 B1 and 57 B2 units.
// Ranges omit the pilotis. The published chart does not identify 55A-H assignments.
// https://blog.naver.com/hyper-kr/224508785488
export const units = {
  301: {
    1: [1, 16, '55A2'],
    2: [1, 16, '55A2'],
    3: [1, 18, '55B2'],
    4: [1, 18, '55A2'],
  },
  302: {
    1: [1, 16, '55A2'],
    2: [1, 16, '55A2'],
    3: [1, 19, '55B2'],
    4: [1, 19, '55A2'],
  },
  303: {
    1: [1, 16, '55A2'],
    2: [1, 16, '55A2'],
    3: [1, 20, '55B2'],
    4: [1, 20, '55A2'],
  },
  304: {
    1: [1, 18, '55A1'],
    2: [1, 18, '55B1'],
    3: [3, 26, '55A1'],
    4: [1, 26, '55A1'],
  },
  305: {
    1: [1, 23, '55A1'],
    2: [3, 23, '55A1'],
    3: [3, 29, '55A1'],
    4: [1, 29, '55A1'],
  },
  306: {
    1: [1, 29, '55A1'],
    2: [1, 29, '55B1'],
    3: [1, 29, '55A1'],
    4: [1, 29, '55A1'],
  },
  307: {
    1: [1, 27, '55A1'],
    2: [1, 27, '55A1'],
  },
  308: {
    1: [3, 19, '55A1'],
    2: [3, 19, '55B1'],
    3: [3, 23, '55A1'],
    4: [3, 23, '55A1'],
  },
};

export const areas = {
  '55A1': '55.57',
  '55A2': '55.56',
  '55B1': '55.97',
  '55B2': '55.76',
  '55A-H': '55.57',
};

export function unitType(dong, floor, line) {
  const range = units[Number(dong)]?.[Number(line)];
  const floorNumber = Number(floor);
  if (!range || !Number.isInteger(floorNumber)) return null;

  const [lowestFloor, highestFloor, type] = range;
  return floorNumber >= lowestFloor && floorNumber <= highestFloor ? type : null;
}

// The LH 행복주택 입주자모집공고 designates these two A2 units for home daycares.
export function isDaycare(dong, floor, line) {
  return [302, 303].includes(Number(dong)) && Number(floor) === 1 && Number(line) === 4;
}

// Structural plans 17, 52–53, 90–91, 121, 165, 206, 244 and 274.
// The B unit on the inner wing of 301–303 has the published (unreflected) layout.
export function isMirrored(dong,line) {
  return +line===1 || (+line===3 && +dong>=304);
}
