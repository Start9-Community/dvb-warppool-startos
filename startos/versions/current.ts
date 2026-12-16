import { VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '1.57.0:0',
  releaseNotes: {
    en_US:
      'Runs dvb-WarpPool 1.57.0. A calibration button on the Devices page that is blocked by a missing control key now says where to set the key: in dvb-WarpTune under Add miners → Pool coupling, and in the pool under Admin → Profile → dvb-WarpTune coupling. Also new since 1.56.0: the admin pages now detect that they run on StartOS: Admin → Update shows the installed version instead of an error, and uninstalling from the admin pages is refused (uninstall through StartOS instead). The dashboard now points out a payout address that belongs to a different network than the node. A miner pointed at another pool on your local network no longer counts as mining on this pool. The log no longer fills up with “arp scan failed” warnings.',
    es_ES:
      'Incluye dvb-WarpPool 1.57.0. Un botón de calibración de la página Dispositivos bloqueado por falta de clave de control indica ahora dónde configurarla: en dvb-WarpTune, en «Añadir mineros» → «Acoplamiento al pool», y en el pool, en Admin → Perfil → Acoplamiento con dvb-WarpTune. Desde la 1.56.0: las páginas de administración ahora detectan que se ejecutan en StartOS: Admin → Update muestra la versión instalada en lugar de un error, y se rechaza la desinstalación desde las páginas de administración (la desinstalación se hace desde StartOS). El panel avisa ahora cuando la dirección de pago pertenece a una red distinta de la del nodo. Un minero configurado para otro pool de la red local ya no cuenta como minero de este pool. El registro ya no se llena de avisos «arp scan failed».',
    de_DE:
      'Läuft mit dvb-WarpPool 1.57.0. Ein Einmess-Knopf auf der Seite „Geräte“, den ein fehlender Steuer-Schlüssel sperrt, sagt jetzt, wo du den Schlüssel einträgst: in dvb-WarpTune unter „Miner hinzufügen“ → „Pool-Kopplung“ und im Pool unter Admin → Profil → dvb-WarpTune-Kopplung. Seit 1.56.0: Die Admin-Seiten erkennen jetzt, dass sie unter StartOS laufen: Admin → Update zeigt die installierte Version statt eines Fehlers, und das Deinstallieren über die Admin-Seiten wird abgelehnt (deinstalliert wird über StartOS). Das Dashboard weist jetzt auf eine Auszahlungsadresse hin, die zu einem anderen Netz gehört als der Knoten. Ein Miner, der auf einen anderen Pool im lokalen Netz eingestellt ist, zählt nicht mehr als Miner dieses Pools. Das Log füllt sich nicht mehr mit Warnungen „arp scan failed“.',
    pl_PL:
      'Zawiera dvb-WarpPool 1.57.0. Przycisk kalibracji na stronie Devices, zablokowany przez brak klucza sterującego, wskazuje teraz, gdzie ten klucz ustawić: w dvb-WarpTune (Add miners → Pool coupling) oraz w poolu (Admin → Profile → dvb-WarpTune coupling). Od wersji 1.56.0: strony administracyjne rozpoznają teraz, że działają w StartOS: Admin → Update pokazuje zainstalowaną wersję zamiast błędu, a odinstalowanie ze stron administracyjnych jest blokowane (odinstalowuje się przez StartOS). Panel informuje teraz, gdy adres wypłat należy do innej sieci niż sieć węzła. Koparka ustawiona na inny pool w sieci lokalnej nie jest już liczona jako kopiąca w tym poolu. Dziennik nie zapełnia się już ostrzeżeniami „arp scan failed”.',
    fr_FR:
      'Intègre dvb-WarpPool 1.57.0. Un bouton de calibrage de la page Appareils bloqué faute de clé de contrôle indique désormais où la définir : dans dvb-WarpTune sous « Ajouter des mineurs » → « Couplage au pool », et dans le pool sous Admin → Profil → Couplage dvb-WarpTune. Depuis la 1.56.0 : les pages d’administration détectent désormais qu’elles tournent sous StartOS : Admin → Update affiche la version installée au lieu d’une erreur, et la désinstallation depuis les pages d’administration est refusée (elle se fait depuis StartOS). Le tableau de bord signale désormais une adresse de paiement appartenant à un autre réseau que celui du nœud. Un mineur configuré sur un autre pool du réseau local n’est plus compté comme minant sur ce pool. Le journal ne se remplit plus d’avertissements « arp scan failed ».',
  },
  migrations: {
    // 1.56.0 and 1.57.0 change neither the database nor config.toml.
    up: async () => {},
    down: async () => {},
  },
})
