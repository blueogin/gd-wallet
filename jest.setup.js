// jest.setup.js
import { TextDecoder, TextEncoder } from "util"

Object.assign(global, { TextEncoder, TextDecoder })
