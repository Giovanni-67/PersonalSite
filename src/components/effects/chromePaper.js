export const paper = { dark: [.052, .104], light: [.922, .968] }
export const paperMid = mode => Math.round(255 * (paper[mode][0] + paper[mode][1]) / 2)
