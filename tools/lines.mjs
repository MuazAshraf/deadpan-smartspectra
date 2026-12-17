// Print the lines that have no voice clip yet, for tools/voice.py.
import { existsSync } from 'node:fs'
import { lines } from '../src/material.js'
console.log(JSON.stringify(Object.fromEntries(Object.entries(lines).filter(([name]) => !existsSync('voice/' + name + '.ogg')))))
