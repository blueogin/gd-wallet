import {
  CELO,
  ETHEREUM,
  FUSE,
  GasFeeOverrides,
  HOLESKY,
  SEPOLIA,
} from "ethers-utils"
import { RpcUrls } from "ethers-utils"
import { setCustomRpcUrls, setGasFeeOverrides } from "ethers-utils/config"
import { ClaimConfig } from "gooddollar"
import { IPFSConfig } from "ipfs-utils"
import logger, { es6Name } from "logger"

import type { PostHogConfig } from "@/analytics/types"
import type { NewsStreamConfig } from "@/hooks/useNewsStream"
import type { TorusConfig } from "@/login/torus"

const log = logger.child({ from: es6Name(import.meta.url) })

const env = process.env.NODE_ENV

const sentryConfig = {
  // Omitting NEXT_PUBLIC_SENTRY_DSN will disable Sentry silently
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  replaysOnErrorSampleRate: Number(
    process.env.NEXT_PUBLIC_SENTRY_REPLAY_ON_ERROR_SAMPLE_RATE ?? 1.0,
  ),
  replaysSessionSampleRate: Number(
    process.env.NEXT_PUBLIC_SENTRY_REPLAY_SESSION_SAMPLE_RATE ?? 0.1,
  ),
  tracesSampleRate: Number(
    process.env.NEXT_PUBLIC_SENTRY_TRACES_SAMPLE_RATE ?? 1,
  ),
  environment: env,
  // Setting this option to true will print useful information to the console while you're setting up Sentry.
  debug: process.env.NEXT_PUBLIC_SENTRY_DEBUG === "true",
}

type EnabledLoginOptions = {
  etoro: boolean
  google: boolean
  facebook: boolean
  pwless: boolean
  privateKey: {
    enabled: boolean
    privateKey: string
    userName: string
    profileImage: string
  }
}

const enabledLoginOptions: EnabledLoginOptions = {
  etoro: process.env.NEXT_PUBLIC_LOGIN_ETORO_ENABLED === "true",
  google: process.env.NEXT_PUBLIC_LOGIN_GOOGLE_ENABLED === "true",
  facebook: process.env.NEXT_PUBLIC_LOGIN_FACEBOOK_ENABLED === "true",
  pwless: process.env.NEXT_PUBLIC_LOGIN_PWLESS_ENABLED === "true",
  privateKey: {
    privateKey: process.env.NEXT_PUBLIC_TEST_LOGIN_PRIVATE_KEY as string,
    userName: process.env.NEXT_PUBLIC_TEST_LOGIN_USER_NAME as string,
    profileImage: process.env.NEXT_PUBLIC_TEST_LOGIN_PROFILE_IMAGE as string,
    enabled: process.env.NEXT_PUBLIC_LOGIN_PRIVATEKEY_ENABLED === "true",
  },
}

const includeTestnetTokens =
  process.env.NEXT_PUBLIC_INCLUDE_TESTNET_TOKENS === "true"

const lifiConfig = {
  apiUrl: includeTestnetTokens
    ? "https://staging.li.quest/v1"
    : "https://li.quest/v1",
  chainIds: [ETHEREUM, FUSE],
}

const alchemyConfig = {
  // This is the chainIds that use Alchemy as RPC
  chainIds: [ETHEREUM],
}

const rpcUrls: RpcUrls = {
  [String(ETHEREUM)]: process.env.NEXT_PUBLIC_ETHEREUM_RPC_URL as string,
  [String(FUSE)]: process.env.NEXT_PUBLIC_FUSE_RPC_URL as string,
  [String(CELO)]: process.env.NEXT_PUBLIC_CELO_RPC_URL as string,
  [String(HOLESKY)]: process.env.NEXT_PUBLIC_HOLESKY_RPC_URL as string,
  [String(SEPOLIA)]: process.env.NEXT_PUBLIC_SEPOLIA_RPC_URL as string,
}

const gasFeeOverrides: GasFeeOverrides = {
  [CELO]: {
    type: 0,
    gasPrice: BigInt(
      process.env.NEXT_PUBLIC_CELO_GAS_PRICE_WEI ?? "5000000000",
    ),
  },
}

const torus: TorusConfig = {
  network:
    (process.env.NEXT_PUBLIC_WEB3AUTH_NETWORK as "mainnet" | "testnet") ??
    "mainnet",
  web3AuthClientId: process.env.NEXT_PUBLIC_WEB3AUTH_CLIENTID as string,
  useCoreKitKey: process.env.NEXT_PUBLIC_WEB3AUTH_COREKIT_ENABLED === "true",
  captchaKey: process.env.NEXT_PUBLIC_WEB3AUTH_AUTH0_CAPTCHA_KEY as string,
  providers: {
    google: {
      aggregateVerifierType: "single_id_verifier" as const,
      verifierIdentifier: process.env
        .NEXT_PUBLIC_WEB3AUTH_GOOGLE_VERIFIER as string,
      subVerifierDetailsArray: [
        {
          clientId: process.env.NEXT_PUBLIC_WEB3AUTH_GOOGLE_CLIENTID as string,
          typeOfLogin: "google" as const,
          verifier: process.env
            .NEXT_PUBLIC_WEB3AUTH_GOOGLE_SUBVERIFIER as string,
        },
      ],
    },
    facebook: {
      clientId: process.env.NEXT_PUBLIC_WEB3AUTH_FACEBOOK_CLIENTID as string,
      verifier: process.env.NEXT_PUBLIC_WEB3AUTH_FACEBOOK_VERIFIER as string,
      typeOfLogin: "facebook" as const,
    },
    pwdless: {
      verifier: process.env.NEXT_PUBLIC_WEB3AUTH_AUTH0_VERIFIER as string,
      clientId: process.env.NEXT_PUBLIC_WEB3AUTH_AUTH0_CLIENTID as string,
      typeOfLogin: "jwt" as const,
      jwtParams: {
        connection: "",
        domain: process.env.NEXT_PUBLIC_WEB3AUTH_AUTH0_DOMAIN as string,
        verifierIdField: "name",
      },
    },
  },
}

const g$claim: ClaimConfig = {
  contracts: process.env
    .NEXT_PUBLIC_GOODDOLLAR_CONTRACTS as ClaimConfig["contracts"],
}

const newsStream: NewsStreamConfig = {
  pageSize: Number(process.env.NEXT_PUBLIC_NEWS_PAGE_SIZE ?? 3),
  initialPages: Number(process.env.NEXT_PUBLIC_NEWS_INITIAL_PAGES ?? 2),
  topNewsCount: Number(process.env.NEXT_PUBLIC_NEWS_TOP_COUNT ?? 3),
  origin: process.env.NEXT_PUBLIC_GOODDOLLAR_FEED_ORIGIN ?? "GoodDollar",
  context: process.env.NEXT_PUBLIC_GOODDOLLAR_FEED_CTX as string,
  tag: process.env.NEXT_PUBLIC_GOODDOLLAR_FEED_TAG,
}

const ipfs: IPFSConfig = {
  ipfsGateways: process.env.NEXT_PUBLIC_GOODDOLLAR_FEED_IPFS_GATEWAYS,
}

const posthog: PostHogConfig = {
  apiKey: process.env.NEXT_PUBLIC_POSTHOG_KEY as string,
}

export const config = Object.freeze({
  env,
  includeTestnetTokens,
  enabledLoginOptions,
  lifiConfig,
  alchemyConfig,
  rpcUrls,
  gasFeeOverrides,
  torus,
  g$claim,
  newsStream,
  sentryConfig,
  ipfs,
  posthog,
})

type Config = typeof config

setCustomRpcUrls(config.rpcUrls)
setGasFeeOverrides(config.gasFeeOverrides)

log.info("App config:")
log.info(config)
