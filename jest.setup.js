// jest.setup.js
import { TextDecoder, TextEncoder } from "util"
import '@testing-library/jest-dom'

Object.assign(global, { TextEncoder, TextDecoder })
