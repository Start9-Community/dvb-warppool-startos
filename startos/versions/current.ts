import { VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '1.56.0:0',
  releaseNotes: {
    en_US:
      'Runs dvb-WarpPool 1.56.0. The admin pages now detect that they run on StartOS: Admin → Update shows the installed version instead of an error, and uninstalling from the admin pages is refused (uninstall through StartOS instead). The dashboard now points out a payout address that belongs to a different network than the node. A miner pointed at another pool on your local network no longer counts as mining on this pool. The log no longer fills up with “arp scan failed” warnings.',
    es_ES:
      'Incluye dvb-WarpPool 1.56.0. Las páginas de administración ahora detectan que se ejecutan en StartOS: Admin → Update muestra la versión instalada en lugar de un error, y se rechaza la desinstalación desde las páginas de administración (la desinstalación se hace desde StartOS). El panel avisa ahora cuando la dirección de pago pertenece a una red distinta de la del nodo. Un minero configurado para otro pool de la red local ya no cuenta como minero de este pool. El registro ya no se llena de avisos «arp scan failed».',
    de_DE:
      'Läuft mit dvb-WarpPool 1.56.0. Die Admin-Seiten erkennen jetzt, dass sie unter StartOS laufen: Admin → Update zeigt die installierte Version statt eines Fehlers, und das Deinstallieren über die Admin-Seiten wird abgelehnt (deinstalliert wird über StartOS). Das Dashboard weist jetzt auf eine Auszahlungsadresse hin, die zu einem anderen Netz gehört als der Knoten. Ein Miner, der auf einen anderen Pool im lokalen Netz eingestellt ist, zählt nicht mehr als Miner dieses Pools. Das Log füllt sich nicht mehr mit Warnungen „arp scan failed“.',
    pl_PL:
      'Zawiera dvb-WarpPool 1.56.0. Strony administracyjne rozpoznają teraz, że działają w StartOS: Admin → Update pokazuje zainstalowaną wersję zamiast błędu, a odinstalowanie ze stron administracyjnych jest blokowane (odinstalowuje się przez StartOS). Panel informuje teraz, gdy adres wypłat należy do innej sieci niż sieć węzła. Koparka ustawiona na inny pool w sieci lokalnej nie jest już liczona jako kopiąca w tym poolu. Dziennik nie zapełnia się już ostrzeżeniami „arp scan failed”.',
    fr_FR:
      'Intègre dvb-WarpPool 1.56.0. Les pages d’administration détectent désormais qu’elles tournent sous StartOS : Admin → Update affiche la version installée au lieu d’une erreur, et la désinstallation depuis les pages d’administration est refusée (elle se fait depuis StartOS). Le tableau de bord signale désormais une adresse de paiement appartenant à un autre réseau que celui du nœud. Un mineur configuré sur un autre pool du réseau local n’est plus compté comme minant sur ce pool. Le journal ne se remplit plus d’avertissements « arp scan failed ».',
  },
  migrations: {
    // 1.56.0 changes neither the database nor config.toml.
    up: async () => {},
    down: async () => {},
  },
})
