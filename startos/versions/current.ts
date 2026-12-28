import { VersionInfo } from '@start9labs/start-sdk'

const upstreamReleaseNotes =
  '[1.60.0](https://git.warppool.org/dvb-projekt/dvb-WarpPool/releases/tag/v1.60.0)'

export const current = VersionInfo.of({
  version: '1.60.0:0',
  releaseNotes: {
    en_US: `Updated dvb-WarpPool to 1.60.0. Updating is recommended, and soon if strangers mine on your pool.

- Security hardening: stricter limits per client, for Stratum V2 as well as V1.
- A restart or an update disconnects the miners first, so their last shares are counted, and a block found at the last moment still reaches your node.
- Shares are written to the database in batches, which is easier on the disk.
- A new Stratum V2 worker from a public IP address appears on the Workers page with its first accepted share.
- Only if you have set max_connections_per_ip in config.toml: it now holds for Stratum V2 too, counted apart from V1. Raise it if more V2 connections than that come from one address.

Upstream release notes: ${upstreamReleaseNotes}`,
    es_ES: `dvb-WarpPool se ha actualizado a la versión 1.60.0. Se recomienda actualizar, y cuanto antes si en tu pool minan desconocidos.

- Refuerzo de la seguridad: límites más estrictos por cliente, tanto en Stratum V2 como en V1.
- Al reiniciar o actualizar, el pool desconecta primero los mineros: sus últimos shares se cuentan y un bloque encontrado en el último momento llega igualmente a tu nodo.
- Los shares se escriben en la base de datos por lotes, lo que reduce la carga del disco.
- Un worker nuevo de Stratum V2 con dirección IP pública aparece en la página «Workers» con su primer share aceptado.
- Solo si has definido max_connections_per_ip en config.toml: ahora se aplica también a Stratum V2, y se cuenta aparte de V1. Auméntalo si desde una misma dirección llegan más conexiones V2 que ese valor.

Notas de la versión original: ${upstreamReleaseNotes}`,
    de_DE: `dvb-WarpPool wurde auf 1.60.0 aktualisiert. Das Update wird empfohlen, und zwar bald, wenn Fremde an deinem Pool minen.

- Mehr Sicherheit: strengere Grenzen je Client, für Stratum V2 ebenso wie für V1.
- Bei einem Neustart oder Update trennt der Pool zuerst die Miner. So zählen ihre letzten Shares, und ein im letzten Moment gefundener Block erreicht deinen Node trotzdem.
- Shares werden gebündelt in die Datenbank geschrieben, das schont die Festplatte.
- Ein neuer Stratum-V2-Worker mit öffentlicher IP-Adresse erscheint auf der Seite „Workers“ mit seinem ersten angenommenen Share.
- Nur wenn du max_connections_per_ip in config.toml gesetzt hast: Der Wert gilt jetzt auch für Stratum V2, getrennt von V1 gezählt. Erhöhe ihn, wenn von einer Adresse mehr V2-Verbindungen kommen, als er erlaubt.

Upstream-Versionshinweise: ${upstreamReleaseNotes}`,
    pl_PL: `Zaktualizowano dvb-WarpPool do wersji 1.60.0. Aktualizacja jest zalecana, a jeśli w Twojej puli kopią obce osoby, warto ją zainstalować jak najszybciej.

- Wzmocnione zabezpieczenia: surowsze limity na klienta, zarówno dla Stratum V2, jak i V1.
- Przy ponownym uruchomieniu lub aktualizacji pula najpierw rozłącza koparki, więc ich ostatnie udziały zostają zaliczone, a blok znaleziony w ostatniej chwili i tak trafia do Twojego węzła.
- Udziały są zapisywane w bazie danych partiami, co mniej obciąża dysk.
- Nowy worker Stratum V2 z publicznego adresu IP pojawia się na stronie Workers wraz z pierwszym przyjętym udziałem.
- Tylko jeśli w config.toml ustawiono max_connections_per_ip: limit obowiązuje teraz także dla Stratum V2 i jest liczony osobno od V1. Zwiększ go, jeśli z jednego adresu przychodzi więcej połączeń V2, niż pozwala ten limit.

Informacje o wydaniach projektu: ${upstreamReleaseNotes}`,
    fr_FR: `dvb-WarpPool a été mis à jour vers la version 1.60.0. La mise à jour est recommandée, et sans tarder si des inconnus minent sur votre pool.

- Sécurité renforcée : des limites plus strictes par client, pour Stratum V2 comme pour V1.
- Lors d'un redémarrage ou d'une mise à jour, le pool déconnecte d'abord les mineurs : leurs dernières shares sont comptées, et un bloc trouvé au dernier moment atteint quand même votre nœud.
- Les shares sont écrites par lots dans la base de données, ce qui ménage le disque.
- Un nouveau worker Stratum V2 venant d'une adresse IP publique apparaît sur la page « Workers » avec sa première share acceptée.
- Seulement si vous avez défini max_connections_per_ip dans config.toml : la limite vaut désormais aussi pour Stratum V2, comptée à part de V1. Augmentez-la si une même adresse ouvre plus de connexions V2 que cette limite.

Notes de publication du projet : ${upstreamReleaseNotes}`,
  },
  migrations: {
    // 1.60.0 changes neither the database schema nor existing keys in config.toml.
    up: async () => {},
    down: async () => {},
  },
})
