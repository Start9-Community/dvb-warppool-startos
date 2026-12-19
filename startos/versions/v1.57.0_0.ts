import { VersionInfo } from '@start9labs/start-sdk'
import { configToml } from '../fileModels/config.toml'
import { ipcEnabled, storeJson } from '../fileModels/store.json'
import { templateSourceForIpc } from '../utils'

const upstreamReleaseNotes =
  '[1.56.0](https://git.warppool.org/dvb-projekt/dvb-WarpPool/releases/tag/v1.56.0) · [1.57.0](https://git.warppool.org/dvb-projekt/dvb-WarpPool/releases/tag/v1.57.0)'

export const v_1_57_0_0 = VersionInfo.of({
  version: '1.57.0:0',
  releaseNotes: {
    en_US: `Updated dvb-WarpPool to 1.57.0.

- A calibration button blocked by a missing control key now says where to set it: Admin → Profile → dvb-WarpTune coupling in the pool. The matching field under Add miners → Pool coupling requires dvb-WarpTune 1.57.0 or later.
- Admin → Update shows the installed version instead of an error. Uninstall through StartOS rather than the pool’s admin pages.
- The dashboard flags payout addresses that belong to a different network than the Bitcoin node.
- When the pool has a LAN Stratum address, miners configured for another LAN pool no longer count as mining here.
- Miner scans no longer log “arp scan failed” when the container has no arp command.

Upstream release notes: ${upstreamReleaseNotes}`,
    es_ES: `dvb-WarpPool se ha actualizado a la versión 1.57.0.

- Un botón de calibración bloqueado por falta de clave de control indica ahora dónde configurarla: Admin → Perfil → Acoplamiento con dvb-WarpTune en el pool. El campo correspondiente en «Añadir mineros» → «Acoplamiento al pool» requiere dvb-WarpTune 1.57.0 o posterior.
- Admin → Actualización muestra la versión instalada en lugar de un error. Desinstala el servicio desde StartOS, no desde las páginas de administración del pool.
- El panel avisa si la dirección de pago pertenece a una red distinta de la del nodo Bitcoin.
- Cuando el pool tiene una dirección Stratum en la red local, los mineros configurados para otro pool de esa red ya no se cuentan en este.
- La búsqueda de mineros ya no registra «arp scan failed» si el contenedor no dispone del comando arp.

Notas de la versión original: ${upstreamReleaseNotes}`,
    de_DE: `dvb-WarpPool wurde auf 1.57.0 aktualisiert.

- Ist ein Einmess-Knopf wegen eines fehlenden Steuerschlüssels gesperrt, zeigt er jetzt, wo der Schlüssel im Pool gesetzt wird: Admin → Profil → dvb-WarpTune-Kopplung. Das passende Feld unter „Miner hinzufügen“ → „Pool-Kopplung“ benötigt dvb-WarpTune 1.57.0 oder neuer.
- Admin → Update zeigt die installierte Version statt eines Fehlers. Deinstalliert wird über StartOS, nicht über die Admin-Seiten des Pools.
- Das Dashboard meldet Auszahlungsadressen, die zu einem anderen Netz gehören als der Bitcoin-Knoten.
- Hat der Pool eine Stratum-Adresse im LAN, zählen Miner, die auf einen anderen Pool im LAN eingestellt sind, nicht mehr zu diesem Pool.
- Die Minersuche protokolliert kein „arp scan failed“ mehr, wenn der Container kein arp-Kommando hat.

Upstream-Versionshinweise: ${upstreamReleaseNotes}`,
    pl_PL: `Zaktualizowano dvb-WarpPool do wersji 1.57.0.

- Przycisk kalibracji zablokowany przez brak klucza sterującego wskazuje teraz, gdzie go ustawić: Admin → Profile → dvb-WarpTune coupling w poolu. Odpowiednie pole w menu Add miners → Pool coupling wymaga dvb-WarpTune 1.57.0 lub nowszego.
- Admin → Update pokazuje zainstalowaną wersję zamiast błędu. Usługę odinstalowuje się w StartOS, a nie na stronach administracyjnych poola.
- Panel ostrzega, gdy adres wypłat należy do innej sieci niż węzeł Bitcoin.
- Gdy pool ma adres Stratum w sieci lokalnej, koparki ustawione na inny lokalny pool nie są już liczone jako kopiące w tym poolu.
- Wyszukiwanie koparek nie zapisuje już ostrzeżeń „arp scan failed”, gdy kontener nie ma polecenia arp.

Informacje o wydaniach projektu: ${upstreamReleaseNotes}`,
    fr_FR: `dvb-WarpPool a été mis à jour vers la version 1.57.0.

- Un bouton de calibrage bloqué faute de clé de contrôle indique désormais où la définir : Admin → Profil → Couplage dvb-WarpTune dans le pool. Le champ correspondant sous « Ajouter des mineurs » → « Couplage au pool » nécessite dvb-WarpTune 1.57.0 ou une version ultérieure.
- Admin → Mise à jour affiche la version installée au lieu d’une erreur. Désinstallez le service depuis StartOS, pas depuis les pages d’administration du pool.
- Le tableau de bord signale les adresses de paiement appartenant à un autre réseau que le nœud Bitcoin.
- Si le pool a une adresse Stratum sur le réseau local, les mineurs configurés pour un autre pool de ce réseau ne sont plus comptés dans ce pool.
- La recherche de mineurs ne journalise plus « arp scan failed » si le conteneur ne dispose pas de la commande arp.

Notes de publication du projet : ${upstreamReleaseNotes}`,
  },
  migrations: {
    up: async ({ effects }) => {
      const source = await configToml
        .read((c) => c.node?.template_source)
        .once()
      await storeJson.merge(effects, {
        useIpc: source === 'ipc' || source === 'auto',
      })
    },
    down: async ({ effects }) => {
      await configToml.merge(effects, {
        node: {
          template_source: templateSourceForIpc(await ipcEnabled.once()),
        },
      })
    },
  },
})
