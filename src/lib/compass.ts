const DIRECTIONS = ['utara', 'timur laut', 'timur', 'tenggara', 'selatan', 'barat daya', 'barat', 'barat laut']

/** Nama arah dari derajat, 0 = utara, searah jarum jam. */
export const compassName = (deg: number) => DIRECTIONS[Math.round(deg / 45) % 8]
