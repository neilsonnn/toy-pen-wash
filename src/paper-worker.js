import {makeSheets} from './paper.js'

const {wash,paper}=makeSheets()
self.postMessage({wash,paper},[wash.buffer,paper.buffer])
