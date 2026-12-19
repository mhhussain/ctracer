// data/exams/ccdv-f/bank.mjs — the CCDV-F bank: every paper in order.
// Papers are added one at a time: drop data/exams/ccdv-f/papers/p<N>.mjs in place, import it
// here and add it to BANK, then run node data/exams/validate.mjs ccdv-f and node data/exams/export.mjs.
import p1 from './papers/p1.mjs'

export const BANK = [p1]
export default BANK
