// List of cryptocurrencies to track (as specified by user)
export const TRACKED_CRYPTOCURRENCIES = [
  'BTC',    // Bitcoin
  'ETH',    // Ethereum
  'XRP',    // XRP
  'USDT',   // Tether
  'BNB',    // BNB
  'SOL',    // Solana
  'USDC',   // USDC
  'DOGE',   // Dogecoin
  'TRX',    // TRON
  'STETH',  // Lido Staked Ether
  'ADA',    // Cardano
  'HYPE',   // Hyperliquid
  'WBTC',   // Wrapped Bitcoin
  'SUI',    // Sui
  'XLM',    // Stellar
  'WSTETH', // Wrapped stETH
  'LINK',   // Chainlink
  'BCH',    // Bitcoin Cash
  'HBAR',   // Hedera
  'AVAX',   // Avalanche
  'WEETH',  // Wrapped eETH
  'LEO',    // LEO Token
  'SHIB',   // Shiba Inu
  'TON',    // Toncoin
  'WETH',   // WETH
  'LTC',    // Litecoin
  'USDS',   // USDS
  'WBT',    // WhiteBIT Coin
  'DOT',    // Polkadot
  'CBBTC',  // Coinbase Wrapped BTC
  'UNI',    // Uniswap
  'USDE',   // Ethena USDe
  'PEPE',   // Pepe
  'BGB',    // Bitget Token
  'AAVE',   // Aave
  'TAO',    // Bittensor
  'DAI',    // Dai
  'PI',     // Pi Network
  'CRO',    // Cronos
  'APT',    // Aptos
  'NEAR',   // NEAR Protocol
  'SUSDE',  // Ethena Staked USDe
  'ICP',    // Internet Computer
  'ONDO',   // Ondo
  'OKB',    // OKB
  'ETC',    // Ethereum Classic
  'BUIDL',  // BlackRock USD Institutional Digital Liquidity Fund
  'JITOSOL', // Jito Staked SOL
  'ALGO',   // Algorand
  'MNT',    // Mantle
  'PUMP',   // Pump.fun
  'KAS',    // Kaspa
  'BONK',   // Bonk
  'ENA',    // Ethena
  'USD1',   // USD1
  'SEI',    // Sei
  'VET',    // VeChain
  'ATOM',   // Cosmos Hub
  'ARB',    // Arbitrum
  'POL',    // POL (ex-MATIC)
  'PENGU',  // Pudgy Penguins
  'RENDER', // Render
  'FTN',    // Fasttoken
  'FET',    // Artificial Superintelligence Alliance
  'SUSDS',  // sUSDS
  'GT',     // Gate
  'TRUMP',  // Official Trump
  'WLD',    // Worldcoin
  'FIL',    // Filecoin
  'LBTC',   // Lombard Staked BTC
  'SKY',    // Sky
  'QNT',    // Quant
  'BNSOL',  // Binance Staked SOL
  'JLP',    // Jupiter Perpetuals Liquidity Provider Token
  'JUP',    // Jupiter
  'KCS',    // KuCoin
  'RSETH',  // Kelp DAO Restaked ETH
  'FDUSD',  // First Digital USD
  'USDTB',  // USDtb
  'RETH',   // Rocket Pool ETH
  'SPX',    // SPX6900
  'TIA',    // Celestia
  'USDT0',  // USDT0
  'NEXO',   // NEXO
  'IP',     // Story
  'INJ',    // Injective
  'STX',    // Stacks
  'XDC',    // XDC Network
  'FARTCOIN', // Fartcoin
  'FLR',    // Flare
  'OP',     // Optimism
  'METH',   // Mantle Staked Ether
  'OSETH',  // StakeWise Staked ETH
  'S',      // Sonic
  'SOLVBTC', // Solv Protocol BTC
  'VIRTUAL', // Virtuals Protocol
  'WIF',    // dogwifhat
  'EZETH',  // Renzo Restaked ETH
  'LSETH',  // Liquid Staked ETH
  'CRV',    // Curve DAO
  'IMX',    // Immutable
  'GRT',    // The Graph
  'FLOKI',  // FLOKI
  'PAXG',   // PAX Gold
  'SYRUPUSDC', // SyrupUSDC
  'CLBTC',  // clBTC
  'WBNB',   // Wrapped BNB
  'KAIA',   // Kaia
  'A',      // Vaulta
  'IOTA',   // IOTA
  'JUPSOL', // Jupiter Staked SOL
  'PYUSD',  // PayPal USD
  'CAKE',   // PancakeSwap
  'THETA',  // Theta Network
  'XAUT',   // Tether Gold
  'MSOL',   // Marinade Staked SOL
  'LDO',    // Lido DAO
  'GALA',   // GALA
  'ENS',    // Ethereum Name Service
  'JASMY',  // JasmyCoin
  'RAY',    // Raydium
  'SAND',   // The Sandbox
  'TKX',    // Tokenize Xchange
  'AERO',   // Aerodrome Finance
  'USTB',   // Superstate Short Duration U.S. Government Securities Fund
  'PYTH',   // Pyth Network
  'OUSG',   // OUSG
  'SAROS',  // Saros
  'M',      // MemeCore
  'XTZ',    // Tezos
  'CMETH',  // Mantle Restaked ETH
  'BTT',    // BitTorrent
  'SUPEROETH', // Super OETH
  'USDX',   // Stables Labs USDX
  'MORPHO', // Morpho
  'JTO',    // Jito
  'PENDLE', // Pendle
  'WAL',    // Walrus
  'USDF',   // Falcon USD
  'MOG',    // Mog Coin
  'XCN',    // Onyxcoin
  'FLOW',   // Flow
  'USDY',   // Ondo US Dollar Yield
  'TBTC',   // tBTC
  'MANA',   // Decentraland
  'TEL',    // Telcoin
  'AB',     // AB
  'USD0',   // Usual USD
  'XSOLVBTC', // Solv Protocol Staked BTC
  'HNT',    // Helium
  'BRETT',  // Brett
  'WHYPE',  // Wrapped HYPE
  'CORE',   // Core
  'RUNE',   // THORChain
  'STHYPE', // Staked HYPE
  'APE',    // ApeCoin
  'CFX',    // Conflux
  'STRK',   // Starknet
  'RLUSD',  // Ripple USD
  'USDD',   // USDD
  'B',      // BUILDon
  'TUSD',   // TrueUSD
  'AR',     // Arweave
  'BDX',    // Beldex
  'SYRUP',  // Maple Finance
  'ETHX',   // Stader ETHx
  'RSR',    // Reserve Rights
  'VENOM',  // Venom
  'DEEP',   // DeepBook
  'DYDX',   // dYdX
  '1INCH',  // 1inch
  'KAVA',   // Kava
  'ETHFI',  // Ether.fi
  'COMP',   // Compound
  'NEO',    // NEO
  'CBETH',  // Coinbase Wrapped Staked ETH
  'AIOZ',   // AIOZ Network
  'EIGEN',  // EigenCloud
  'EGLD',   // MultiversX
  'NFT',    // APENFT
  'ZK',     // ZKsync
  'TURBO',  // Turbo
  'AXS',    // Axie Infinity
  'XEC',    // eCash
  'DEXE'    // Dexe
];

// Export count for easy reference
export const TRACKED_CRYPTOCURRENCIES_COUNT = TRACKED_CRYPTOCURRENCIES.length; 