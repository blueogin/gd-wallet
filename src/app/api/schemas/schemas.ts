import { z } from "zod"

export const BalanceSchema = z.object({
  incoming: z.string().transform(parseFloat),
  outgoing: z.string().transform(parseFloat),
})
