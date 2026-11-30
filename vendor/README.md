# vendor/

Third-party code served from this repo instead of a CDN, so the game never runs code it didn't ship (v27 security fix).

| Package | Version | Files | npm integrity (checked against the registry) |
|---|---|---|---|
| three | 0.169.0 | `build/three.module.min.js`, the addons the game imports (GTAOPass, GLTFLoader, DRACOLoader and their deps), Draco decoder | sha512-Ed906MA3dR4TS5riErd4QBsRGPcx+HBDX2O5yYE5GqJeFQTPU+M56Va/f/Oph9X7uZo3W3o4l2ZhBZ6f6qUv0w== |
| 3d-tiles-renderer | 0.4.28 | `build/index.three.js`, `build/index.plugins.js` and their chunks | sha512-eDFg3fTgnFeoa6kU9oyAQIci/N/CJq6JUi/ZUrmDyqLzEDH9mWd9FBs+NqS+0eO8b7y4HjIWfUVnf8o03AFtSA== |

To update: `npm pack <pkg>@<version>`, compare `npm view <pkg>@<version> dist.integrity` with the tarball's sha512, then copy the same files.
