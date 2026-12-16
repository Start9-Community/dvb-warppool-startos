# Updating the upstream version

dvb-WarpPool's upstream is its own release image, `git.warppool.org/dvb-projekt/dvb-warppool`, published to the Forgejo container registry of the main repository for every release. The package runs it unmodified, pinned by tag and manifest-list digest in `images.warppool.source.dockerTag` in `startos/manifest/index.ts`.

## Determining the upstream version

The latest release (pre-releases excluded) on the main repository:

```sh
curl -s 'https://git.warppool.org/api/v1/repos/dvb-projekt/dvb-WarpPool/releases/latest' | jq -r '.tag_name'
```

The tag carries a leading `v` (`v1.56.0`); the image tag does not (`1.56.0`).

## Applying the bump

1. Get the manifest-list digest of the new tag and confirm it lists both `linux/amd64` and `linux/arm64`:

   ```sh
   docker buildx imagetools inspect git.warppool.org/dvb-projekt/dvb-warppool:<version>
   ```

2. Set `dockerTag` to `git.warppool.org/dvb-projekt/dvb-warppool:<version>@sha256:<digest>`, using the `Digest:` line of that output (the index), not a per-platform manifest.
3. Set the upstream part of `version` in `startos/versions/current.ts` to `<version>`.
