// data/exams/ccar-p/bank.mjs — the CCAR-P bank: every paper in order.
// Papers are added one at a time: drop data/exams/ccar-p/papers/p<N>.mjs in place, import it
// here and add it to BANK, then run node data/exams/validate.mjs ccar-p and node data/exams/export.mjs.
import p1 from './papers/p1.mjs'
import p2 from './papers/p2.mjs'
import p3 from './papers/p3.mjs'
import p4 from './papers/p4.mjs'
import p5 from './papers/p5.mjs'

export const BANK = [p1, p2, p3, p4, p5]
export default BANK
