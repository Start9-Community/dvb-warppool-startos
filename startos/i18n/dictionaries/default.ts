export const DEFAULT_LANG = 'en_US'

const dict = {
  // actions/adminLogin.ts
  'Reset Admin Password': 0,
  'Create Admin Login': 1,
  'Create the login for the admin pages of the Web UI, or replace its password with a new random one. The dashboard itself needs no login.': 2,
  'The current admin password stops working. The pool restarts, and your miners reconnect within a few seconds.': 3,
  'Could not create the admin login': 4,
  'Admin Login': 5,
  'Sign in under Admin in the Web UI. Save the password now: it is not shown again, but you can run this action again to get a new one.': 6,
  Username: 7,
  Password: 8,

  // actions/bitcoinIpc.ts
  'Use Bitcoin IPC': 9,
  "Get block templates over Bitcoin's IPC socket instead of RPC and ZMQ. New work reaches your miners a little faster after each block. Whenever the socket is missing or does not answer, the pool uses RPC and ZMQ instead.": 10,
  'Bitcoin IPC (experimental)': 11,
  "Choose whether the pool uses Bitcoin's IPC mining interface for block templates.": 12,
  "This mounts the IPC directory of Bitcoin's data volume read-only into the pool and asks you to enable IPC in Bitcoin, which restarts Bitcoin. Until you have done that, the pool keeps mining over RPC and ZMQ. IPC is an experimental feature of Bitcoin Core. The pool restarts now and, if IPC still has to be enabled in Bitcoin, once more after Bitcoin has restarted.": 13,
  'Enable IPC in Bitcoin so that dvb-WarpPool can use its mining interface': 14,

  // actions/setup.ts
  'Payout Address': 15,
  'Your on-chain Bitcoin address. A block found by your miners pays its full reward to this address, directly in the coinbase transaction. Use an address of a wallet you control.': 16,
  'Must be a Bitcoin address': 17,
  'Set Payout Address': 18,
  'Set the Bitcoin address that receives the block reward. Required before the pool can start.': 19,
  'The pool restarts, and your miners reconnect within a few seconds.': 20,

  // dependencies.ts
  'dvb-WarpPool needs ZMQ in Bitcoin to learn about new blocks immediately': 21,

  // init/setupTasks.ts
  'Set the Bitcoin address that receives the block reward': 22,
  'Create the login for the admin pages': 23,

  // interfaces.ts
  'Web UI': 24,
  'Pool dashboard, miners, blocks and admin pages': 25,
  'Stratum V1': 26,
  'Where your miners connect, using stratum+tcp://': 27,
  'Stratum V1 (TLS)': 28,
  'Encrypted Stratum V1, using stratum+ssl://. The certificate is self-signed by the pool.': 29,
  'Stratum V2': 30,
  'For Stratum V2 miners, using stratum2+tcp://. The authority public key is shown in the Web UI under Connect.': 31,
  'Read-only API': 32,
  'Pool statistics as JSON, read-only and without login, for tools such as dvb-WarpTune': 33,

  // main.ts
  'Bitcoin has no IPC directory yet, so the pool uses RPC and ZMQ. Run the action "Enable IPC" in Bitcoin; once Bitcoin has restarted, the pool restarts and uses IPC from then on.': 42,
  'Could not create the keys for background push. Push stays off until the next start.': 43,
  'Starting dvb-WarpPool!': 34,
  'Bitcoin is not yet reachable on the internal network. Ensure it is installed and running.': 35,
  'No payout address yet. Run the action "Set Payout Address".': 36,
  'Stratum Server': 37,
  'Miners can connect': 38,
  'The Stratum server is not ready': 39,
  'The Web UI is ready': 40,
  'The Web UI is not ready': 41,

  // single port (interfaces.ts, actions/singlePort.ts)
  'Stratum (one port)': 44,
  'Takes Stratum V1, V1 over TLS and V2 on this one port. Use stratum+tcp://, stratum+ssl:// or stratum2+tcp:// with the same port number.': 45,
  'One port for all protocols': 46,
  'The plain Stratum port also takes Stratum V1 over TLS and Stratum V2, so a miner needs only one port number, whatever protocol it speaks. The TLS and V2 ports stay open as well.': 47,
  'One Stratum Port': 48,
  'Choose whether the plain Stratum port takes all three protocols. The same switch is in the Web UI under Admin → Profile → One port for all protocols.': 49,
} as const

/**
 * Plumbing. DO NOT EDIT.
 */
export type I18nKey = keyof typeof dict
export type LangDict = Record<(typeof dict)[I18nKey], string>
export default dict
