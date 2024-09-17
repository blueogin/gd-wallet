import type { InterfaceAbi } from "ethers/abi"
import type { Contract } from "ethers/contract"
import type { Provider } from "ethers/providers"
import { memoize } from "lodash"

import { getProvider } from "./providers"

const contractsCache = new WeakMap<Provider, WeakMap<Contract, Contract>>()

export const getContract = memoize(
  async (address: string, abi: InterfaceAbi): Promise<Contract> => {
    const { Contract } = await import("ethers/contract")

    return new Contract(address, abi)
  },
)

export const getConnectedContract = async (
  chainId: number,
  address: string,
  abi: InterfaceAbi,
): Promise<Contract> => {
  const runner = await getProvider(chainId)
  const contract = await getContract(address, abi)

  if (!contractsCache.has(runner)) {
    contractsCache.set(runner, new WeakMap<Contract, Contract>())
  }

  const connected = contractsCache.get(runner) as WeakMap<Contract, Contract>

  if (!connected.has(contract)) {
    const connectedContract = contract.connect(runner) as Contract

    connected.set(contract, connectedContract)
  }

  return connected.get(contract) as Contract
}
